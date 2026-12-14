import { NextRequest, NextResponse } from 'next/server'
import { CategoriaService } from '@/lib/services/categoria.service'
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

    const categoria = await CategoriaService.obtenerPorId(id, userId)
    if (!categoria) {
      return NextResponse.json({ success: false, error: 'Categoría no encontrada' }, { status: 404 })
    }
    return NextResponse.json({ success: true, data: categoria })
  } catch (error) {
    console.error('Error obteniendo categoría:', error)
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
    const resultado = await CategoriaService.actualizar(id, datos, userId)
    return NextResponse.json(resultado, { status: resultado.success ? 200 : 400 })
  } catch (error) {
    console.error('Error actualizando categoría:', error)
    return errorInterno()
  }
}

export async function DELETE(request: NextRequest, { params }: RouteParams) {
  try {
    const userId = await getUserIdFromRequest(request)
    if (!userId) return noAutorizado()
    const id = await parseId(params)
    if (!id) return idInvalido()

    const resultado = await CategoriaService.eliminar(id, userId)
    return NextResponse.json(resultado, { status: resultado.success ? 200 : 400 })
  } catch (error) {
    console.error('Error eliminando categoría:', error)
    return errorInterno()
  }
}
