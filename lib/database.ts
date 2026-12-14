// ============================================
// Conexión a Postgres (Supabase)
// Mantiene la interfaz anterior (executeQuery / executeTransaction con
// placeholders `?`) para no reescribir todas las consultas: los `?` se
// convierten a `$1, $2, ...` antes de enviarlas.
// ============================================

import postgres from 'postgres'

type Sql = postgres.Sql

// En desarrollo Next recarga módulos: reutilizar el pool entre recargas
const globalForDb = globalThis as unknown as { __depreloSql?: Sql }

function createSql(): Sql {
  const url = process.env.DATABASE_URL
  if (!url) {
    throw new Error('DATABASE_URL no está configurada')
  }
  return postgres(url, {
    max: 10,
    idle_timeout: 20,
    // El pooler de Supabase en modo transacción no admite sentencias preparadas
    prepare: false,
    types: {
      // COUNT(*) devuelve bigint: convertirlo a number como hacía mysql2.
      // (numeric/DECIMAL sigue llegando como string, igual que con mysql2.)
      bigint: {
        to: 20,
        from: [20],
        serialize: (x: number) => String(x),
        parse: (x: string) => Number(x),
      },
    },
  })
}

export function getSql(): Sql {
  if (!globalForDb.__depreloSql) {
    globalForDb.__depreloSql = createSql()
  }
  return globalForDb.__depreloSql
}

/**
 * Convierte placeholders `?` a `$n`, ignorando los que aparecen dentro de
 * literales entre comillas simples.
 */
export function toPostgresPlaceholders(query: string): string {
  let index = 0
  let inString = false
  let out = ''
  for (const ch of query) {
    if (ch === "'") inString = !inString
    if (ch === '?' && !inString) {
      out += `$${++index}`
    } else {
      out += ch
    }
  }
  return out
}

function normalizeParams(params: any[]): any[] {
  // postgres.js no acepta undefined; mysql2 lo rechazaba igual
  return params.map((p) => (p === undefined ? null : p))
}

// Devuelve las filas. Para INSERT, agregar `RETURNING id` y leer rows[0].id
export async function executeQuery<T = any>(query: string, params: any[] = []): Promise<T[]> {
  const rows = await getSql().unsafe(toPostgresPlaceholders(query), normalizeParams(params))
  return rows as unknown as T[]
}

export async function executeTransaction(queries: Array<{ query: string; params: any[] }>) {
  return getSql().begin(async (tx) => {
    const results = []
    for (const { query, params } of queries) {
      results.push(await tx.unsafe(toPostgresPlaceholders(query), normalizeParams(params)))
    }
    return results
  })
}

export async function closePool() {
  await globalForDb.__depreloSql?.end()
  globalForDb.__depreloSql = undefined
}
