import { NextRequest, NextResponse } from 'next/server'
import { createSupabaseServerClient } from '@/lib/supabase/server'

// Cierra la sesión y vuelve al login (se usa cuando el perfil está desactivado)
export async function GET(request: NextRequest) {
  const supabase = await createSupabaseServerClient()
  await supabase.auth.signOut()
  const error = request.nextUrl.searchParams.get('error')
  const url = new URL('/login', request.nextUrl.origin)
  if (error) url.searchParams.set('error', error)
  return NextResponse.redirect(url)
}
