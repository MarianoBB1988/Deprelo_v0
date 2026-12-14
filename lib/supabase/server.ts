import { createServerClient } from '@supabase/ssr'
import { cookies } from 'next/headers'
import { assertSupabaseConfig, SUPABASE_PUBLISHABLE_KEY, SUPABASE_URL } from './config'

// Cliente de Supabase para Server Components y Route Handlers.
// La sesión vive en cookies; el middleware se encarga de refrescarla.
export async function createSupabaseServerClient() {
  // cookies() primero: marca la ruta como dinámica antes de cualquier validación
  const cookieStore = await cookies()
  assertSupabaseConfig()
  return createServerClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY, {
    cookies: {
      getAll() {
        return cookieStore.getAll()
      },
      setAll(cookiesToSet) {
        try {
          cookiesToSet.forEach(({ name, value, options }) => cookieStore.set(name, value, options))
        } catch {
          // Desde un Server Component no se pueden escribir cookies; el middleware las refresca.
        }
      },
    },
  })
}
