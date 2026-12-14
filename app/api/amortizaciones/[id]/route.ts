import { NextRequest, NextResponse } from 'next/server'
import { AmortizacionService } from '@/lib/services/amortizacion.service'
import { getUserIdFromRequest } from '@/lib/auth-middleware'

interface RouteParams {
  params: Promise<{ id: string }>
}

export async function PUT(request: NextRequest, { params }: RouteParams) {
  try {
    const userId = await getUserIdFromRequest(request)
    if (!userId) {
      return NextResponse.json({ success: false, error: 'No autorizado' }, { status: 401 })
    }
    const id = Number((await params).id)
    if (!Number.isInteger(id) || id <= 0) {
      return NextResponse.json({ success: false, error: 'ID inválido' }, { status: 400 })
    }

    const datos = await request.json()
    const resultado = await AmortizacionService.actualizarAmortizacion(id, datos, userId)
    return NextResponse.json(resultado, { status: resultado.success ? 200 : 400 })
  } catch (error) {
    console.error('Error actualizando amortización:', error)
    return NextResponse.json({ success: false, error: 'Error interno del servidor' }, { status: 500 })
  }
}
