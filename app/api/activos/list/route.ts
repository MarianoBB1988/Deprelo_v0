import { NextRequest, NextResponse } from 'next/server'
import { ActivoService } from '@/lib/services/activo.service'
import { getUserIdFromRequest } from '@/lib/auth-middleware'

export async function GET(request: NextRequest) {
  try {
    const userId = await getUserIdFromRequest(request)
    if (!userId) {
      return NextResponse.json({ success: false, error: 'No autorizado' }, { status: 401 })
    }
    const activos = await ActivoService.obtenerTodos(userId)
    return NextResponse.json({ success: true, data: activos })
  } catch (error) {
    console.error('Error obteniendo activos:', error)
    return NextResponse.json({ success: false, error: 'Error interno del servidor' }, { status: 500 })
  }
}
