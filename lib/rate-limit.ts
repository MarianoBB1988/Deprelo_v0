// ============================================
// LÍMITE DE INTENTOS (en memoria)
// Suficiente para una sola instancia del servidor. Si se escala a varias
// instancias, reemplazar por un almacén compartido (Redis, tabla MySQL, etc.).
// ============================================

import type { NextRequest } from 'next/server'

interface Bucket {
  count: number
  resetAt: number
}

const buckets = new Map<string, Bucket>()

/**
 * Devuelve true si la clave todavía tiene intentos disponibles en la ventana.
 */
export function checkRateLimit(key: string, limit: number, windowMs: number): boolean {
  const now = Date.now()
  const bucket = buckets.get(key)

  if (!bucket || bucket.resetAt <= now) {
    buckets.set(key, { count: 1, resetAt: now + windowMs })
    if (buckets.size > 10_000) pruneExpired(now)
    return true
  }

  bucket.count++
  return bucket.count <= limit
}

function pruneExpired(now: number) {
  for (const [key, bucket] of buckets) {
    if (bucket.resetAt <= now) buckets.delete(key)
  }
}

export function getClientIp(request: NextRequest): string {
  return (
    request.headers.get('x-forwarded-for')?.split(',')[0].trim() ||
    request.headers.get('x-real-ip') ||
    'unknown'
  )
}
