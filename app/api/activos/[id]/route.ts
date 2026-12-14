import { NextRequest, NextResponse } from 'next/server'
import { ActivoService } from '@/lib/services/activo.service'
import { getUserIdFromRequest } from '@/lib/auth-middleware'

interface RouteParams {
  params: Promise<{ id: string }>
}

const noAutorizado = () =>
  NextResponse.json({ success: false, error: 'No autorizado' }, { status: 401 })
const idInvalido = () =>
  NextResponse.json({ success: false, error: 'ID inválido' }, { status: 400 })
const errorInterno = () =>
  NextResponse.json({ success: false, error: 'Error interno del servidor' }, { status: 500 })

async function parseId(params: RouteParams['params']): Promise<number | null> {
  const id = Number((await params).id)
  return Number.isInteger(id) && id > 0 ? id : null
}

export async function GET(request: NextRequest, { params }: RouteParams) {
  try {
    const userId = await getUserIdFromRequest(request)
    if (!userId) return noAutorizado()
    const id = await parseId(params)
    if (!id) return idInvalido()

    const activo = await ActivoService.obtenerPorId(id, userId)
    if (!activo) {
      return NextResponse.json({ success: false, error: 'Activo no encontrado' }, { status: 404 })
    }
    return NextResponse.json({ success: true, data: activo })
  } catch (error) {
    console.error('Error obteniendo activo:', error)
    return errorInterno()
  }
}

export async function PUT(request: NextRequest, { params }: RouteParams) {
  try {
    const userId = await getUserIdFromRequest(request)
    if (!userId) return noAutorizado()
    const id = await parseId(params)
    if (!id) return idInvalido()

    const datos = await request.json()
    const resultado = await ActivoService.actualizar(id, datos, userId)
    return NextResponse.json(resultado, { status: resultado.success ? 200 : 400 })
  } catch (error) {
    console.error('Error actualizando activo:', error)
    return errorInterno()
  }
}

export async function DELETE(request: NextRequest, { params }: RouteParams) {
  try {
    const userId = await getUserIdFromRequest(request)
    if (!userId) return noAutorizado()
    const id = await parseId(params)
    if (!id) return idInvalido()

    const resultado = await ActivoService.eliminar(id, userId)
    return NextResponse.json(resultado, { status: resultado.success ? 200 : 400 })
  } catch (error) {
    console.error('Error eliminando activo:', error)
    return errorInterno()
  }
}
