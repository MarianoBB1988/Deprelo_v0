import { NextResponse } from 'next/server'
import { getSessionUser } from '@/lib/auth'

export async function GET() {
  try {
    const user = await getSessionUser()
    if (!user) {
      return NextResponse.json({ error: 'No autenticado' }, { status: 401 })
    }
    return NextResponse.json({
      success: true,
      user: { id: user.userId, email: user.email, nombre: user.nombre, apellido: user.apellido, rol: user.rol },
    })
  } catch (error) {
    console.error('Error en /api/auth/me:', error instanceof Error ? error.message : error)
    return NextResponse.json({ error: 'Error interno del servidor' }, { status: 500 })
  }
}
