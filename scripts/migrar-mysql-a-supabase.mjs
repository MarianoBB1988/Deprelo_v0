#!/usr/bin/env node
// ============================================
// Migración de datos: MySQL (Deprelo anterior) -> Supabase
//
// 1. Crea cada usuario en Supabase Auth conservando su contraseña (hash bcrypt)
//    y completa su perfil (rol, activo).
// 2. Copia categorías, clientes, activos, parámetros anuales y amortizaciones
//    conservando los ids, en una sola transacción.
//
// Uso:
//   node --env-file=.env.migracion scripts/migrar-mysql-a-supabase.mjs --dry-run
//   node --env-file=.env.migracion scripts/migrar-mysql-a-supabase.mjs
//
// Variables (ver .env.migracion.example):
//   MYSQL_HOST, MYSQL_PORT, MYSQL_USER, MYSQL_PASSWORD, MYSQL_DATABASE
//   SUPABASE_URL, SUPABASE_SECRET_KEY (service_role: solo para este script, nunca en la app)
//   DATABASE_URL (conexión directa a Postgres de Supabase)
//
// --dry-run solo lee MySQL y muestra qué se migraría; no escribe nada.
// El script se niega a correr si las tablas de destino ya tienen datos.
// ============================================

import mysql from 'mysql2/promise'
import postgres from 'postgres'
import { createClient } from '@supabase/supabase-js'

const DRY_RUN = process.argv.includes('--dry-run')

// Orden de copia (respeta las claves foráneas)
const TABLAS = ['categorias', 'clientes', 'activos', 'categoria_parametros_anuales', 'amortizaciones']
const ESTADOS_VALIDOS = new Set([
  'en_uso', 'mantenimiento', 'fuera_servicio', 'vendido', 'dado_baja', 'depreciado', 'desechado',
])
const METODOS_VALIDOS = new Set(['lineal', 'decreciente', 'acelerada'])

function requireEnv(name) {
  const value = process.env[name]
  if (!value) {
    console.error(`Falta la variable ${name}`)
    process.exit(1)
  }
  return value
}

// Supabase acepta hashes bcrypt $2a$; $2b$ y $2y$ (PHP) son el mismo algoritmo
function normalizarHash(hash) {
  if (typeof hash !== 'string') return undefined
  const h = hash.trim()
  if (!/^\$2[aby]\$\d{2}\$.{53}$/.test(h)) return undefined
  return '$2a$' + h.slice(4)
}

const log = (...args) => console.log(...args)
const avisos = []
const avisar = (msg) => {
  avisos.push(msg)
  console.warn('  ⚠ ' + msg)
}

async function main() {
  const my = await mysql.createConnection({
    host: requireEnv('MYSQL_HOST'),
    port: Number(process.env.MYSQL_PORT || 3306),
    user: requireEnv('MYSQL_USER'),
    password: process.env.MYSQL_PASSWORD || '',
    database: requireEnv('MYSQL_DATABASE'),
    dateStrings: true, // fechas como texto: evita corrimientos por zona horaria
    charset: 'utf8mb4',
  })

  const leer = async (tabla) => {
    try {
      const [rows] = await my.query(`SELECT * FROM \`${tabla}\``)
      return rows
    } catch (e) {
      if (e.code === 'ER_NO_SUCH_TABLE') {
        avisar(`La tabla ${tabla} no existe en MySQL; se omite`)
        return []
      }
      throw e
    }
  }

  const usuarios = await leer('usuarios')
  const datos = {}
  for (const t of TABLAS) datos[t] = await leer(t)

  log(`MySQL: ${usuarios.length} usuarios`)
  for (const t of TABLAS) log(`MySQL: ${datos[t].length} filas en ${t}`)

  if (DRY_RUN) {
    log('\n--dry-run: no se escribe nada.')
    const sinHash = usuarios.filter((u) => !normalizarHash(u.password)).map((u) => u.email)
    if (sinHash.length) {
      log(`Usuarios sin contraseña bcrypt válida (podrán entrar con Google o recuperar contraseña): ${sinHash.join(', ')}`)
    }
    await my.end()
    return
  }

  const supabase = createClient(requireEnv('SUPABASE_URL'), requireEnv('SUPABASE_SECRET_KEY'), {
    auth: { persistSession: false, autoRefreshToken: false },
  })
  const sql = postgres(requireEnv('DATABASE_URL'), { max: 1, prepare: false })

  try {
    for (const t of TABLAS) {
      const [{ count }] = await sql`select count(*)::int as count from ${sql('public.' + t)}`
      if (count > 0) {
        throw new Error(`La tabla ${t} en Supabase ya tiene ${count} filas. Este script es para una base vacía.`)
      }
    }

    // ---------- 1. Usuarios ----------
    log('\nUsuarios:')
    const uuidPorLegacy = new Map()
    for (const u of usuarios) {
      const email = String(u.email || '').trim().toLowerCase()
      if (!email) {
        avisar(`Usuario ${u.id} sin email; se omite`)
        continue
      }

      // Re-ejecución: si ya existe el perfil, reutilizarlo
      const [existente] = await sql`select id from public.perfiles where legacy_id = ${u.id} or lower(email) = ${email} limit 1`
      let id = existente?.id

      if (!id) {
        const passwordHash = normalizarHash(u.password)
        const { data, error } = await supabase.auth.admin.createUser({
          email,
          email_confirm: true,
          ...(passwordHash ? { password_hash: passwordHash } : {}),
          user_metadata: { nombre: u.nombre || '', apellido: u.apellido || '' },
        })
        if (error) throw new Error(`No se pudo crear ${email}: ${error.message}`)
        id = data.user.id
        if (!passwordHash) avisar(`${email} quedó sin contraseña (entra con Google o recuperando la contraseña)`)
      }

      await sql`
        update public.perfiles set
          nombre = ${u.nombre || ''},
          apellido = ${u.apellido || ''},
          rol = ${u.rol === 'admin' ? 'admin' : 'contador'},
          activo = ${u.activo === null || u.activo === undefined ? true : Boolean(Number(u.activo))},
          avatar_url = ${u.avatar_url || null},
          legacy_id = ${u.id},
          fecha_creacion = coalesce(${u.fecha_creacion || null}::timestamptz, fecha_creacion)
        where id = ${id}`
      uuidPorLegacy.set(Number(u.id), id)
      log(`  ${email} -> ${id}`)
    }

    // ---------- 2. Datos (una transacción) ----------
    log('\nDatos:')
    await sql.begin(async (tx) => {
      const copiados = {}
      for (const tabla of TABLAS) {
        const columnasPg = new Set(
          (await tx`select column_name from information_schema.columns
                    where table_schema = 'public' and table_name = ${tabla}`).map((r) => r.column_name)
        )
        const filas = []
        const omitidas = []
        const columnasDescartadas = new Set()

        for (const original of datos[tabla]) {
          const fila = {}
          for (const [col, val] of Object.entries(original)) {
            if (columnasPg.has(col)) fila[col] = val
            else columnasDescartadas.add(col)
          }

          // usuario_id: de int (MySQL) a uuid (Supabase). En amortizaciones lo pone un trigger.
          if (tabla === 'amortizaciones') {
            delete fila.usuario_id
            if (!copiados.activos?.has(Number(fila.activo_id))) {
              omitidas.push(`${original.id} (activo ${fila.activo_id} no migrado)`)
              continue
            }
          } else {
            const uuid = uuidPorLegacy.get(Number(original.usuario_id))
            if (!uuid) {
              omitidas.push(`${original.id} (usuario_id ${original.usuario_id} sin usuario)`)
              continue
            }
            fila.usuario_id = uuid
          }

          // Booleanos de MySQL (0/1) a boolean
          for (const col of ['activo', 'calculado_automaticamente']) {
            if (col in fila && fila[col] !== null) fila[col] = Boolean(Number(fila[col]))
          }

          if (tabla === 'activos') {
            if (!copiados.categorias?.has(Number(fila.categoria_id)) || !copiados.clientes?.has(Number(fila.cliente_id))) {
              omitidas.push(`${original.id} (categoría o cliente no migrado)`)
              continue
            }
            if (!fila.fecha_alta) fila.fecha_alta = fila.fecha_adquisicion
            if (!ESTADOS_VALIDOS.has(fila.estado)) {
              avisar(`activo ${original.id}: estado "${fila.estado}" no válido, se usa "en_uso"`)
              fila.estado = 'en_uso'
            }
          }
          if (tabla === 'categoria_parametros_anuales') {
            if (!copiados.categorias?.has(Number(fila.categoria_id))) {
              omitidas.push(`${original.id} (categoría ${fila.categoria_id} no migrada)`)
              continue
            }
          }
          for (const col of ['metodo_amortizacion', 'metodo_aplicado']) {
            if (col in fila && !METODOS_VALIDOS.has(fila[col])) {
              avisar(`${tabla} ${original.id}: ${col} "${fila[col]}" no válido, se usa "lineal"`)
              fila[col] = 'lineal'
            }
          }
          filas.push(fila)
        }

        if (columnasDescartadas.size) {
          avisar(`${tabla}: columnas de MySQL sin equivalente, no se copian: ${[...columnasDescartadas].join(', ')}`)
        }
        if (omitidas.length) {
          avisar(`${tabla}: ${omitidas.length} filas omitidas: ${omitidas.slice(0, 10).join('; ')}${omitidas.length > 10 ? '…' : ''}`)
        }

        if (filas.length) {
          const columnas = [...new Set(filas.flatMap((f) => Object.keys(f)))]
          for (let i = 0; i < filas.length; i += 500) {
            const lote = filas.slice(i, i + 500).map((f) => Object.fromEntries(columnas.map((c) => [c, f[c] ?? null])))
            await tx`insert into ${tx('public.' + tabla)} ${tx(lote, columnas)}`
          }
          // Que los próximos ids sigan después de los migrados
          await tx`select setval(pg_get_serial_sequence(${'public.' + tabla}, 'id'),
                                 (select max(id) from ${tx('public.' + tabla)}))`
        }
        copiados[tabla] = new Set(filas.map((f) => Number(f.id)))
        log(`  ${tabla}: ${filas.length} de ${datos[tabla].length}`)
      }
    })

    log(`\nMigración completa${avisos.length ? ` con ${avisos.length} avisos (ver arriba)` : ''}.`)
  } finally {
    await sql.end()
    await my.end()
  }
}

main().catch((e) => {
  console.error('\nERROR:', e.message)
  console.error('Los datos no se copiaron (la transacción se revierte). Los usuarios ya creados se reutilizan al reintentar.')
  process.exit(1)
})
