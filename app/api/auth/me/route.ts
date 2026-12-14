import { NextRequest, NextResponse } from 'next/server'
import { executeQuery } from '@/lib/database'
import { getSessionFromRequest } from '@/lib/auth'

export async function GET(request: NextRequest) {
  const session = await getSessionFromRequest(request)
  if (!session) {
    return NextResponse.json({ error: 'No autenticado' }, { status: 401 })
  }

  try {
    const result = (await executeQuery(
      'SELECT id, email, nombre, apellido, rol, activo FROM usuarios WHERE id = ? AND activo = TRUE',
      [session.userId]
    )) as any[]

    if (result.length === 0) {
      return NextResponse.json({ error: 'No autenticado' }, { status: 401 })
    }

    return NextResponse.json({ success: true, user: result[0] })
  } catch (error) {
    console.error('Error en /api/auth/me:', error instanceof Error ? error.message : error)
    return NextResponse.json({ error: 'Error interno del servidor' }, { status: 500 })
  }
}
