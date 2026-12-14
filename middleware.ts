import { NextResponse } from 'next/server'
import type { NextRequest } from 'next/server'
import { createServerClient } from '@supabase/ssr'

// Rutas accesibles sin sesión
const PUBLIC_PAGES = ['/login', '/auth/callback', '/auth/signout']
const PUBLIC_API = ['/api/auth/logout']

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl

  // Refresca la sesión de Supabase y propaga las cookies nuevas (patrón de @supabase/ssr)
  let response = NextResponse.next({ request })
  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll()
        },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value))
          response = NextResponse.next({ request })
          cookiesToSet.forEach(({ name, value, options }) => response.cookies.set(name, value, options))
        },
      },
    }
  )

  const { data } = await supabase.auth.getClaims()
  const loggedIn = Boolean(data?.claims?.sub)

  const redirectTo = (path: string) => {
    const redirect = NextResponse.redirect(new URL(path, request.url))
    response.cookies.getAll().forEach((cookie) => redirect.cookies.set(cookie))
    return redirect
  }

  if (PUBLIC_API.includes(pathname) || PUBLIC_PAGES.includes(pathname) && pathname !== '/login') {
    return response
  }

  if (!loggedIn) {
    if (pathname.startsWith('/api/')) {
      // Las rutas API además validan la sesión por su cuenta; esto es una segunda barrera
      return NextResponse.json({ success: false, error: 'No autenticado' }, { status: 401 })
    }
    return pathname === '/login' ? response : redirectTo('/login')
  }

  if (pathname === '/login' || pathname === '/') {
    return redirectTo('/dashboard')
  }

  return response
}

export const config = {
  matcher: [
    // Todo excepto archivos estáticos de Next y archivos con extensión (imágenes de /public, etc.)
    '/((?!_next/static|_next/image|favicon.ico|.*\\.[a-zA-Z0-9]+$).*)',
  ],
}
