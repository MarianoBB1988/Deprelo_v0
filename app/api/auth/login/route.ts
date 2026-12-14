import { NextRequest, NextResponse } from "next/server"
import bcrypt from "bcryptjs"
import { executeQuery } from "@/lib/database"
import { createSessionToken, setSessionCookie } from "@/lib/auth"
import { checkRateLimit, getClientIp } from "@/lib/rate-limit"

export const runtime = "nodejs"

const WINDOW_MS = 15 * 60 * 1000

function invalid(status = 401, error = "Credenciales inválidas") {
  return NextResponse.json({ ok: false, error }, { status })
}

export async function POST(req: NextRequest) {
  let body: any
  try {
    body = await req.json()
  } catch {
    return invalid(400, "JSON inválido")
  }

  const { email, password } = body || {}
  if (typeof email !== "string" || typeof password !== "string") return invalid()

  const emailNorm = email.trim().toLowerCase()
  const passwordNorm = password.normalize("NFC")
  if (!emailNorm || !passwordNorm) return invalid()

  const ip = getClientIp(req)
  if (
    !checkRateLimit(`login:ip:${ip}`, 50, WINDOW_MS) ||
    !checkRateLimit(`login:email:${emailNorm}`, 10, WINDOW_MS)
  ) {
    return invalid(429, "Demasiados intentos. Probá de nuevo en unos minutos.")
  }

  try {
    const rows = (await executeQuery(
      "SELECT id, email, password, activo, rol, nombre, apellido FROM usuarios WHERE LOWER(email) = ? LIMIT 1",
      [emailNorm]
    )) as any[]

    const user = rows[0]
    // Usuarios creados con Google no tienen contraseña
    if (!user || !user.password) return invalid()

    let storedHash = String(user.password).trim()
    // Compatibilidad con hashes generados por PHP ($2y$ → $2b$)
    if (storedHash.startsWith("$2y$")) storedHash = "$2b$" + storedHash.slice(4)

    const ok = await bcrypt.compare(passwordNorm, storedHash).catch(() => false)
    if (!ok) return invalid()

    if (!user.activo) return invalid(403, "Usuario inactivo")

    const token = await createSessionToken({
      userId: user.id,
      email: user.email,
      nombre: user.nombre,
      rol: user.rol,
    })

    const res = NextResponse.json({
      ok: true,
      user: {
        id: user.id,
        email: user.email,
        rol: user.rol,
        nombre: user.nombre,
        apellido: user.apellido,
      },
    })
    setSessionCookie(res, token)
    return res
  } catch (e) {
    console.error("[LOGIN] Error inesperado:", e instanceof Error ? e.message : e)
    return invalid(500, "Error interno")
  }
}
