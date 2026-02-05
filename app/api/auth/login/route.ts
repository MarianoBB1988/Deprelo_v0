// app/api/auth/login/route.ts
import { NextRequest, NextResponse } from "next/server";
import mysql from "mysql2/promise";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
export const runtime = "nodejs";

const DEBUG_LOGIN = process.env.LOGIN_DEBUG === "1";
const ROUTE_VERSION = "login:v5";
const JWT_SECRET = process.env.JWT_SECRET || 'tu-clave-jwt-ultra-segura-de-al-menos-32-caracteres-muy-larga-y-compleja-2024';

export async function POST(req: NextRequest) {
  let conn: mysql.Connection | null = null;
  console.log("[LOGIN ENTRY]", ROUTE_VERSION);
  try {
    let body: any;
    try {
      body = await req.json();
    } catch {
      return resp({ error: "JSON inválido" }, 400, "bad_json");
    }
    console.log("[LOGIN BODY KEYS]", Object.keys(body));

    let { email, password } = body || {};
    if (typeof email !== "string" || typeof password !== "string") {
      return resp({ error: "Credenciales inválidas" }, 401, "missing_fields");
    }

    const emailRaw = email;
    const emailNorm = emailRaw.trim();
    const passwordNorm = password.normalize("NFC");

    if (!emailNorm || !passwordNorm) {
      return resp({ error: "Credenciales inválidas" }, 401, "empty");
    }
    console.log("[LOGIN INPUT]", { emailNorm, pwdLen: passwordNorm.length });

    conn = await mysql.createConnection({
      host: process.env.DB_HOST,
      user: process.env.DB_USER,
      password: process.env.DB_PASSWORD,
      database: process.env.DB_NAME
    });

    // Búsqueda case-insensitive REAL
    const [rows]: any = await conn.execute(
      "SELECT id, email, password, activo, rol, nombre, apellido FROM usuarios WHERE LOWER(email)=LOWER(?) LIMIT 1",
      [emailNorm]
    );

    if (!rows.length) {
      debug("Email no encontrado", { emailNorm });
      return resp({ error: "Credenciales inválidas" }, 401, "email_not_found");
    }

    const user = rows[0];

    let storedHash: string = (user.password || "").toString();
    storedHash = storedHash.trim();

    // Compatibilidad hash PHP ($2y$ → $2b$)
    if (storedHash.startsWith("$2y$")) {
      storedHash = "$2b$" + storedHash.slice(4);
    }

    if (!(storedHash.startsWith("$2b$") || storedHash.startsWith("$2a$")) || storedHash.length !== 60) {
      debug("Hash inválido", { prefix: storedHash.slice(0, 7), len: storedHash.length });
      return resp({ error: "Error interno" }, 500, "bad_hash");
    }

    console.log("[LOGIN HASH DEBUG]", { storedLen: storedHash.length, storedPrefix: storedHash.slice(0,10) });
    let ok = false;
    try {
      ok = await bcrypt.compare(passwordNorm, storedHash);
      if (!ok) {
        // hash de lo que llega (NO guardes esto en prod; quitar luego)
        const testHash = await bcrypt.hash(passwordNorm, 12);
        console.log("[LOGIN MISMATCH DETAILS]", {
          emailNorm,
          newHashPrefix: testHash.slice(0,10),
          storedPrefix: storedHash.slice(0,10)
        });
      }
    } catch (e:any) {
      console.error("[LOGIN] compare error:", e.message);
      return resp({ error: "Error interno" }, 500, "compare_error");
    }

    if (!ok) {
      debug("Password mismatch", { emailNorm });
      return resp({ error: "Credenciales inválidas" }, 401, "pwd_mismatch");
    }

    if (user.activo === 0) {
      return resp({ error: "Usuario inactivo" }, 403, "inactive");
    }

    // --- Generar JWT ---
    const tokenPayload = {
      id: user.id,
      email: user.email,
      rol: user.rol,
      nombre: user.nombre,
      apellido: user.apellido
    };

    const token = jwt.sign(tokenPayload, JWT_SECRET, { expiresIn: "30d" });

    const res = NextResponse.json({
      ok: true,
      user: {
        id: user.id,
        email: user.email,
        rol: user.rol,
        nombre: user.nombre,
        apellido: user.apellido
      }
    });
    res.headers.set("x-login-version", ROUTE_VERSION);
    res.headers.set("x-login-reason", "success");

    // Cookie con el JWT
    res.cookies.set("auth-token", token, {
      httpOnly: true,
      sameSite: "lax",
      path: "/",
      secure: process.env.NODE_ENV === "production",
      maxAge: 60 * 60 * 24 * 30
    });

    return res;
  } catch (e: any) {
    console.error("[LOGIN] Unexpected:", e);
    return resp({ error: "Error interno" }, 500, "unexpected");
  } finally {
    if (conn) { try { await conn.end(); } catch {} }
  }
}

function resp(payload: any, status: number, reason: string) {
  const r = NextResponse.json(payload, { status });
  r.headers.set("x-login-version", ROUTE_VERSION);
  r.headers.set("x-login-reason", reason);
  return r;
}

function debug(msg: string, data?: any) {
  if (DEBUG_LOGIN) console.log("[LOGIN DEBUG]", msg, data || "");
}
