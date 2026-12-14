// ============================================
// HELPERS DE AUTENTICACIÓN PARA RUTAS API
// ============================================

import type { NextRequest } from 'next/server'
import { getSessionFromRequest, type SessionUser } from '@/lib/auth'

export type { SessionUser }

export async function getUserFromRequest(request: NextRequest): Promise<SessionUser | null> {
  return getSessionFromRequest(request)
}

export async function getUserIdFromRequest(request: NextRequest): Promise<number | null> {
  const user = await getSessionFromRequest(request)
  return user ? user.userId : null
}
