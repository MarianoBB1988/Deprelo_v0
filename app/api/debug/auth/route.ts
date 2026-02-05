import { NextRequest, NextResponse } from 'next/server'
import { getUserIdFromRequest } from '@/lib/auth-middleware'

export async function GET(request: NextRequest) {
  try {
    console.log('[DEBUG AUTH] Starting auth check...')
    
    // Verificar cookies
    const cookies = request.cookies.getAll()
    console.log('[DEBUG AUTH] All cookies:', cookies)
    
    // Intentar obtener userId
    const userId = await getUserIdFromRequest(request)
    console.log('[DEBUG AUTH] User ID from request:', userId)
    
    return NextResponse.json({
      success: true,
      userId: userId,
      cookies: cookies,
      message: userId ? 'Usuario autenticado' : 'Usuario no autenticado'
    })
  } catch (error) {
    console.error('[DEBUG AUTH] Error:', error)
    return NextResponse.json(
      { 
        success: false, 
        error: 'Error interno',
        details: error instanceof Error ? error.message : String(error)
      },
      { status: 500 }
    )
  }
}