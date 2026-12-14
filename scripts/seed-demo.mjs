#!/usr/bin/env node
// ============================================
// Datos de prueba: crea un usuario demo con categorías, clientes, activos y
// parámetros fiscales (2024-2026). Todos los datos son ficticios.
//
// Uso:
//   node --env-file=.env.local scripts/seed-demo.mjs [email] [contraseña]
//   node --env-file=.env.local scripts/seed-demo.mjs --reset   (borra el demo y lo vuelve a crear)
//
// Sin contraseña genera una al azar y la muestra al final.
// Requiere NEXT_PUBLIC_SUPABASE_URL, SUPABASE_SECRET_KEY y DATABASE_URL.
// ============================================

import { randomBytes } from 'node:crypto'
import postgres from 'postgres'
import { createClient } from '@supabase/supabase-js'

const args = process.argv.slice(2)
const RESET = args.includes('--reset')
const [email = 'demo@deprelo.com', password = randomBytes(9).toString('base64url')] = args.filter((a) => a !== '--reset')

const CATEGORIAS = [
  // nombre, descripción, vida útil, método, % residual, tasa anual
  ['Equipos de Computación', 'Computadoras, notebooks, impresoras', 3, 'lineal', 0.10, 0.3333],
  ['Vehículos', 'Autos y utilitarios', 5, 'lineal', 0.20, 0.2000],
  ['Maquinaria y Equipos', 'Maquinaria de producción', 10, 'lineal', 0.05, 0.1000],
  ['Muebles y Útiles', 'Mobiliario de oficina', 10, 'lineal', 0.10, 0.1000],
  ['Inmuebles', 'Edificios y mejoras', 50, 'lineal', 0.05, 0.0200],
  ['Herramientas', 'Herramientas y equipos menores', 5, 'decreciente', 0.05, 0.2000],
]
// Coeficiente de ajuste por año fiscal
const ANIOS = [[2024, 1.0], [2025, 1.045], [2026, 1.04]]

const CLIENTES = [
  ['Panadería La Espiga', '210000010011', 'contacto@laespiga.example', '099 111 222', 'Av. 18 de Julio 1234', 'Montevideo'],
  ['Transporte del Sur', '210000020018', 'admin@transportesur.example', '099 333 444', 'Ruta 1 km 25', 'Canelones'],
  ['Estudio Contable Rambla', '210000030015', 'info@estudiorambla.example', '099 555 666', 'Rambla Gandhi 500', 'Montevideo'],
  ['Taller Metalúrgico Norte', '210000040012', 'taller@metalnorte.example', '099 777 888', 'Calle Uruguay 890', 'Salto'],
  ['Clínica Veterinaria Prado', '210000050019', 'recepcion@vetprado.example', '099 999 000', 'Av. Agraciada 3100', 'Montevideo'],
]

// nombre, categoría, cliente, valor, residual, fecha, serie, proveedor, ubicación
const ACTIVOS = [
  ['Notebook Lenovo ThinkPad', 0, 2, 52000, 5200, '2024-02-15', 'LNV-24-001', 'Tienda Informática', 'Oficina central'],
  ['Impresora multifunción HP', 0, 2, 18500, 1850, '2025-06-10', 'HP-25-114', 'Tienda Informática', 'Recepción'],
  ['Camioneta Toyota Hilux', 1, 1, 1450000, 290000, '2023-09-01', 'TOY-HLX-778', 'Automotora Centro', 'Depósito'],
  ['Furgón Renault Kangoo', 1, 1, 780000, 156000, '2025-03-20', 'REN-KNG-312', 'Automotora Centro', 'Depósito'],
  ['Horno industrial rotativo', 2, 0, 640000, 32000, '2024-05-05', 'HRN-ROT-55', 'Equipos Gastronómicos', 'Planta'],
  ['Amasadora 50 kg', 2, 0, 210000, 10500, '2025-01-12', 'AMS-50-09', 'Equipos Gastronómicos', 'Planta'],
  ['Escritorios y sillas (set de 6)', 3, 2, 96000, 9600, '2024-08-01', null, 'Muebles Oficina', 'Oficina central'],
  ['Torno CNC', 2, 3, 2300000, 115000, '2023-11-15', 'CNC-23-002', 'Maquinarias del Litoral', 'Taller'],
  ['Soldadora MIG', 5, 3, 85000, 4250, '2025-10-03', 'MIG-25-77', 'Ferretería Industrial', 'Taller'],
  ['Equipo de rayos X', 2, 4, 980000, 49000, '2026-02-01', 'RX-26-01', 'Insumos Médicos', 'Consultorio 1'],
  ['Local comercial', 4, 4, 6500000, 325000, '2024-01-10', null, null, 'Av. Agraciada 3100'],
]

function requireEnv(name) {
  if (!process.env[name]) {
    console.error(`Falta la variable ${name}`)
    process.exit(1)
  }
  return process.env[name]
}

const supabase = createClient(requireEnv('NEXT_PUBLIC_SUPABASE_URL'), requireEnv('SUPABASE_SECRET_KEY'), {
  auth: { persistSession: false, autoRefreshToken: false },
})
const sql = postgres(requireEnv('DATABASE_URL'), { max: 1, prepare: false })

try {
  const emailNorm = email.trim().toLowerCase()
  const [existente] = await sql`select id from public.perfiles where lower(email) = ${emailNorm}`
  if (existente) {
    if (!RESET) {
      console.error(`Ya existe ${emailNorm}. Usá --reset para borrarlo (con sus datos) y crearlo de nuevo.`)
      process.exit(1)
    }
    const { error } = await supabase.auth.admin.deleteUser(existente.id)
    if (error) throw error
    console.log(`Borrado ${emailNorm} y sus datos`)
  }

  const { data, error } = await supabase.auth.admin.createUser({
    email: emailNorm,
    password,
    email_confirm: true,
    user_metadata: { nombre: 'Usuario', apellido: 'Demo' },
  })
  if (error) throw error
  const userId = data.user.id
  await sql`update public.perfiles set rol = 'admin' where id = ${userId}`

  await sql.begin(async (tx) => {
    const categoriaIds = []
    for (const [nombre, descripcion, vida, metodo, residual, tasa] of CATEGORIAS) {
      const [c] = await tx`insert into public.categorias (usuario_id, nombre, descripcion)
                           values (${userId}, ${nombre}, ${descripcion}) returning id`
      categoriaIds.push(c.id)
      for (const [anio, coef] of ANIOS) {
        await tx`insert into public.categoria_parametros_anuales
                   (usuario_id, categoria_id, anio_fiscal, vida_util_anos, metodo_amortizacion,
                    valor_residual_porcentaje, tasa_anual_porcentaje, coeficiente_ajuste)
                 values (${userId}, ${c.id}, ${anio}, ${vida}, ${metodo}, ${residual}, ${tasa}, ${coef})`
      }
    }

    const clienteIds = []
    for (const [nombre, rut, mail, telefono, direccion, ciudad] of CLIENTES) {
      const [c] = await tx`insert into public.clientes (usuario_id, nombre, rut, email, telefono, direccion, ciudad, pais)
                           values (${userId}, ${nombre}, ${rut}, ${mail}, ${telefono}, ${direccion}, ${ciudad}, 'Uruguay')
                           returning id`
      clienteIds.push(c.id)
    }

    for (const [nombre, cat, cli, valor, residual, fecha, serie, proveedor, ubicacion] of ACTIVOS) {
      await tx`insert into public.activos
                 (usuario_id, nombre, categoria_id, cliente_id, valor_adquisicion, valor_residual,
                  fecha_adquisicion, fecha_alta, numero_serie, proveedor, ubicacion)
               values (${userId}, ${nombre}, ${categoriaIds[cat]}, ${clienteIds[cli]}, ${valor}, ${residual},
                       ${fecha}, ${fecha}, ${serie}, ${proveedor}, ${ubicacion})`
    }
  })

  console.log(`\nUsuario demo creado:`)
  console.log(`  email:      ${emailNorm}`)
  console.log(`  contraseña: ${password}`)
  console.log(`  ${CATEGORIAS.length} categorías, ${CLIENTES.length} clientes, ${ACTIVOS.length} activos, parámetros ${ANIOS.map((a) => a[0]).join('/')}`)
  console.log(`\nLas amortizaciones se calculan desde la app (Amortizaciones > Calcular).`)
} catch (e) {
  console.error('ERROR:', e.message)
  process.exitCode = 1
} finally {
  await sql.end()
}
