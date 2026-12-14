import { NextResponse } from 'next/server'
import type { NextRequest } from 'next/server'
import { AUTH_COOKIE, verifySessionToken } from '@/lib/auth'

// Rutas accesibles sin sesión
const PUBLIC_PAGES = ['/login']
const PUBLIC_API = ['/api/auth/login', '/api/auth/register', '/api/auth/logout', '/api/auth/google']

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl

  if (PUBLIC_API.includes(pathname)) {
    return NextResponse.next()
  }

  const session = await verifySessionToken(request.cookies.get(AUTH_COOKIE)?.value)
  const isApi = pathname.startsWith('/api/')

  if (!session) {
    if (isApi) {
      // Las rutas API además validan la sesión por su cuenta; esto es una segunda barrera
      return NextResponse.json({ success: false, error: 'No autenticado' }, { status: 401 })
    }
    if (PUBLIC_PAGES.includes(pathname)) {
      return NextResponse.next()
    }
    const response = NextResponse.redirect(new URL('/login', request.url))
    if (request.cookies.has(AUTH_COOKIE)) response.cookies.delete(AUTH_COOKIE)
    return response
  }

  if (pathname === '/login' || pathname === '/') {
    return NextResponse.redirect(new URL('/dashboard', request.url))
  }

  return NextResponse.next()
}

export const config = {
  matcher: [
    // Todo excepto archivos estáticos de Next y archivos con extensión (imágenes de /public, etc.)
    '/((?!_next/static|_next/image|favicon.ico|.*\\.[a-zA-Z0-9]+$).*)',
  ],
}
