import { NextRequest } from "next/server";
import crypto from "crypto";

export const runtime = "nodejs";

function verifyHmac(raw: string, signature: string, secret: string) {
  const calc = crypto.createHmac("sha256", secret).update(raw, "utf8").digest("hex");
  try {
    return crypto.timingSafeEqual(Buffer.from(calc), Buffer.from(signature));
  } catch {
    return false;
  }
}

export async function POST(req: NextRequest) {
  const raw = await req.text();

  // Ajusta el nombre del header (ej: x-dlocal-signature, x-signature, etc.)
  const signature = req.headers.get("x-signature") || "";
  const secret = process.env.DLOCAL_WEBHOOK_SECRET || "";

  if (!secret || !signature || !verifyHmac(raw, signature, secret)) {
    return new Response("invalid signature", { status: 400 });
  }

  const event = JSON.parse(raw);

  // Extrae estado e identifica orden/usuario
  const payment = event?.payment || event; // depende del formato configurado
  const status = payment?.status;
  const paymentId = payment?.id || payment?.payment_id;
  const externalRef = payment?.order_id || payment?.external_reference;

  // TODO: actualizar tu BD (activar premium si status === "PAID"/"APPROVED")
  console.log("dLocal webhook:", { paymentId, status, externalRef });

  return new Response("ok", { status: 200 });
}