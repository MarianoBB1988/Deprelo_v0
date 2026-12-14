import { NextRequest, NextResponse } from 'next/server'
import { OAuth2Client } from 'google-auth-library'
import { executeQuery } from '@/lib/database'
import { createSessionToken, setSessionCookie } from '@/lib/auth'
import { checkRateLimit, getClientIp } from '@/lib/rate-limit'

export const runtime = 'nodejs'

const GOOGLE_CLIENT_ID = process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID

function fail(error: string, status = 400) {
  return NextResponse.json({ ok: false, success: false, error }, { status })
}

export async function POST(request: NextRequest) {
  if (!GOOGLE_CLIENT_ID) {
    return fail('El inicio de sesión con Google no está configurado', 503)
  }
  if (!checkRateLimit(`google:ip:${getClientIp(request)}`, 30, 15 * 60 * 1000)) {
    return fail('Demasiados intentos. Probá de nuevo en unos minutos.', 429)
  }

  let credential: unknown
  try {
    ;({ credential } = await request.json())
  } catch {
    return fail('JSON inválido')
  }
  if (typeof credential !== 'string' || !credential) {
    return fail('Token de Google requerido')
  }

  // Verificar siempre la firma del ID token con Google
  let payload
  try {
    const client = new OAuth2Client(GOOGLE_CLIENT_ID)
    const ticket = await client.verifyIdToken({ idToken: credential, audience: GOOGLE_CLIENT_ID })
    payload = ticket.getPayload()
  } catch {
    return fail('Token de Google inválido', 401)
  }

  if (!payload?.email || !payload.email_verified) {
    return fail('La cuenta de Google no tiene un email verificado', 401)
  }

  try {
    const email = payload.email.toLowerCase()
    const existing = (await executeQuery(
      'SELECT id, email, nombre, apellido, rol, activo FROM usuarios WHERE LOWER(email) = ?',
      [email]
    )) as any[]

    let usuario = existing[0]

    if (usuario && !usuario.activo) {
      return fail('Usuario inactivo', 403)
    }

    if (!usuario) {
      const result = (await executeQuery(
        `INSERT INTO usuarios (nombre, apellido, email, password, rol, activo, avatar_url)
         VALUES (?, ?, ?, NULL, 'contador', TRUE, ?)`,
        [payload.given_name || payload.name || email.split('@')[0], payload.family_name || '', email, payload.picture || null]
      )) as any
      usuario = ((await executeQuery(
        'SELECT id, email, nombre, apellido, rol, activo FROM usuarios WHERE id = ?',
        [result.insertId]
      )) as any[])[0]
    }

    const token = await createSessionToken({
      userId: usuario.id,
      email: usuario.email,
      nombre: usuario.nombre,
      rol: usuario.rol,
    })

    const response = NextResponse.json({
      ok: true,
      success: true,
      data: usuario,
      message: 'Autenticación con Google exitosa',
    })
    setSessionCookie(response, token)
    return response
  } catch (error) {
    console.error('[GOOGLE AUTH] Error:', error instanceof Error ? error.message : error)
    return fail('Error interno del servidor', 500)
  }
}
