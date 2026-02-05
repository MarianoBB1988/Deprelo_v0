import { NextRequest } from "next/server";
import crypto from "crypto";

export const runtime = "nodejs";

// Utilidad para firmar el cuerpo si tu cuenta usa HMAC en requests (ajusta según tu contrato)
function signBody(body: string, secret: string) {
  return crypto.createHmac("sha256", secret).update(body, "utf8").digest("hex");
}

export async function POST(req: NextRequest) {
  try {
    const {
      amount = 1000,
      currency = "UYU",
      country = "UY",
      description = "Deprelo Premium",
      orderId,
      email = "test@example.com",
    } = await req.json().catch(() => ({}));

    const base = process.env.PUBLIC_BASE_URL!;
    const payload = {
      order_id: orderId || `order_${Date.now()}`,
      amount,
      currency,
      country,
      description,
      payer: { email },
      notification_url: `${base}/api/dlocal-webhook`,
      return_url: `${base}/upgrade/return`,
    };

    const bodyStr = JSON.stringify(payload);
    const headers: Record<string, string> = {
      "Content-Type": "application/json",
    };

    // Esquema 1: X-Login/X-Trans-Key + HMAC
    if (process.env.DLOCAL_LOGIN && process.env.DLOCAL_API_KEY && process.env.DLOCAL_API_SECRET) {
      headers["X-Login"] = process.env.DLOCAL_LOGIN!;
      headers["X-Trans-Key"] = process.env.DLOCAL_API_KEY!;
      headers["X-Version"] = "2.1";
      headers["X-Date"] = new Date().toISOString();
      headers["X-Signature"] = signBody(bodyStr, process.env.DLOCAL_API_SECRET!);
    }

    // Esquema 2: Bearer (si tu cuenta lo usa)
    if (process.env.DLOCAL_API_KEY && process.env.DLOCAL_AUTH_SCHEME === "BEARER") {
      headers["Authorization"] = `Bearer ${process.env.DLOCAL_API_KEY}`;
    }

    const resp = await fetch(`${process.env.DLOCAL_API_BASE}/payments`, {
      method: "POST",
      headers,
      body: bodyStr,
    });

    if (!resp.ok) {
      const text = await resp.text();
      return Response.json({ error: text || "Error creando pago" }, { status: 502 });
    }

    const data = await resp.json();

    // Intenta mapear distintas claves posibles
    const redirectUrl =
      data.redirect_url || data.checkout_url || data.payment_link?.url || data?.links?.redirect;

    if (!redirectUrl) {
      return Response.json({ error: "No se recibió redirect_url de dLocal" }, { status: 500 });
    }

    return Response.json({ id: data.id || data.payment_id, redirect_url: redirectUrl }, { status: 200 });
  } catch (e: any) {
    return Response.json({ error: e.message || "Error dLocal" }, { status: 500 });
  }