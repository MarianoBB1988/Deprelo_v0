import { NextRequest, NextResponse } from 'next/server'
import bcrypt from 'bcryptjs'
import { executeQuery } from '@/lib/database'
import { createSessionToken, setSessionCookie } from '@/lib/auth'
import { checkRateLimit, getClientIp } from '@/lib/rate-limit'

export const runtime = 'nodejs'

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

function fail(error: string, status = 400) {
  return NextResponse.json({ success: false, error }, { status })
}

export async function POST(request: NextRequest) {
  try {
    if (!checkRateLimit(`register:ip:${getClientIp(request)}`, 10, 60 * 60 * 1000)) {
      return fail('Demasiados registros desde esta conexión. Probá más tarde.', 429)
    }

    const { nombre, apellido, email, password, confirmPassword } = await request.json()

    if (![nombre, apellido, email, password, confirmPassword].every(v => typeof v === 'string' && v.trim())) {
      return fail('Todos los campos son requeridos')
    }

    const emailNorm = email.trim().toLowerCase()
    if (!EMAIL_REGEX.test(emailNorm) || emailNorm.length > 255) {
      return fail('Email inválido')
    }
    if (password !== confirmPassword) {
      return fail('Las contraseñas no coinciden')
    }
    if (password.length < 8 || password.length > 128) {
      return fail('La contraseña debe tener entre 8 y 128 caracteres')
    }

    const existingUser = (await executeQuery(
      'SELECT id FROM usuarios WHERE LOWER(email) = ?',
      [emailNorm]
    )) as any[]
    if (existingUser.length > 0) {
      return fail('Este email ya está registrado', 409)
    }

    const hashedPassword = await bcrypt.hash(password, 12)
    const result = (await executeQuery(
      `INSERT INTO usuarios (nombre, apellido, email, password, rol, activo, fecha_creacion)
       VALUES (?, ?, ?, ?, 'contador', TRUE, NOW())`,
      [nombre.trim(), apellido.trim(), emailNorm, hashedPassword]
    )) as any

    const usuario = ((await executeQuery(
      'SELECT id, email, nombre, apellido, rol, activo FROM usuarios WHERE id = ?',
      [result.insertId]
    )) as any[])[0]

    const token = await createSessionToken({
      userId: usuario.id,
      email: usuario.email,
      nombre: usuario.nombre,
      rol: usuario.rol,
    })

    const response = NextResponse.json({
      success: true,
      data: usuario,
      message: 'Usuario registrado exitosamente',
    })
    setSessionCookie(response, token)
    return response
  } catch (error) {
    console.error('Error en registro:', error instanceof Error ? error.message : error)
    return fail('Error interno del servidor', 500)
  }
}
