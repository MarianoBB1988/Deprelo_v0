// ============================================
// SESIÓN (Supabase Auth)
// La identidad sale del JWT de Supabase (verificado con getClaims) y los datos
// propios de la app (nombre, rol, activo) de la tabla perfiles.
// ============================================

import { executeQuery } from '@/lib/database'
import { createSupabaseServerClient } from '@/lib/supabase/server'

export interface SessionUser {
  userId: string
  email: string
  nombre: string
  apellido: string
  rol: string
}

/**
 * Usuario de la sesión actual, o null si no hay sesión válida o el perfil
 * está desactivado.
 */
export async function getSessionUser(): Promise<SessionUser | null> {
  const supabase = await createSupabaseServerClient()
  const { data, error } = await supabase.auth.getClaims()
  const userId = data?.claims?.sub
  if (error || !userId) return null

  const rows = await executeQuery(
    'SELECT id, email, nombre, apellido, rol, activo FROM perfiles WHERE id = ?',
    [userId]
  )
  const perfil = rows[0]
  if (!perfil || !perfil.activo) return null

  return {
    userId: perfil.id,
    email: perfil.email,
    nombre: perfil.nombre,
    apellido: perfil.apellido,
    rol: perfil.rol,
  }
}
