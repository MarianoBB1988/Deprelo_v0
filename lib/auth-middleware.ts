// ============================================
// HELPERS DE AUTENTICACIÓN PARA RUTAS API
// ============================================

import type { NextRequest } from 'next/server'
import { getSessionUser, type SessionUser } from '@/lib/auth'

export type { SessionUser }

// `request` se mantiene por compatibilidad: la sesión se lee de las cookies del request actual
export async function getUserFromRequest(_request?: NextRequest): Promise<SessionUser | null> {
  return getSessionUser()
}

export async function getUserIdFromRequest(_request?: NextRequest): Promise<string | null> {
  const user = await getSessionUser()
  return user ? user.userId : null
}
