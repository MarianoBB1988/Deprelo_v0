// ============================================
// SESIÓN (JWT en cookie httpOnly)
// Único lugar donde se firman y verifican tokens.
// Usa solo `jose`, así funciona tanto en el middleware (Edge) como en rutas Node.
// ============================================

import { SignJWT, jwtVerify } from 'jose'
import type { NextRequest, NextResponse } from 'next/server'

export const AUTH_COOKIE = 'auth-token'
export const SESSION_MAX_AGE_SECONDS = 7 * 24 * 60 * 60 // 7 días

export interface SessionUser {
  userId: number
  email: string
  nombre?: string
  rol: string
}

function getSecret(): Uint8Array {
  const secret = process.env.JWT_SECRET
  if (!secret || secret.length < 32) {
    throw new Error('JWT_SECRET no está configurado o tiene menos de 32 caracteres')
  }
  return new TextEncoder().encode(secret)
}

export async function createSessionToken(user: SessionUser): Promise<string> {
  return new SignJWT({ userId: user.userId, email: user.email, nombre: user.nombre, rol: user.rol })
    .setProtectedHeader({ alg: 'HS256' })
    .setIssuedAt()
    .setExpirationTime(`${SESSION_MAX_AGE_SECONDS}s`)
    .sign(getSecret())
}

export async function verifySessionToken(token: string | undefined | null): Promise<SessionUser | null> {
  if (!token) return null
  try {
    const { payload } = await jwtVerify(token, getSecret(), { algorithms: ['HS256'] })
    const userId = Number(payload.userId)
    if (!Number.isInteger(userId) || userId <= 0) return null
    return {
      userId,
      email: String(payload.email ?? ''),
      nombre: payload.nombre ? String(payload.nombre) : undefined,
      rol: String(payload.rol ?? 'contador'),
    }
  } catch {
    return null
  }
}

export async function getSessionFromRequest(request: NextRequest): Promise<SessionUser | null> {
  const authHeader = request.headers.get('authorization')
  const token = authHeader?.startsWith('Bearer ')
    ? authHeader.substring(7)
    : request.cookies.get(AUTH_COOKIE)?.value
  return verifySessionToken(token)
}

export function setSessionCookie(response: NextResponse, token: string): void {
  response.cookies.set(AUTH_COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    path: '/',
    maxAge: SESSION_MAX_AGE_SECONDS,
  })
}

export function clearSessionCookie(response: NextResponse): void {
  response.cookies.set(AUTH_COOKIE, '', {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    path: '/',
    maxAge: 0,
  })
}
