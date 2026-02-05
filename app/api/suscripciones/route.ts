// app/api/suscripciones/route.ts
import { NextRequest, NextResponse } from "next/server";

export const runtime = "nodejs";

export async function POST(req: NextRequest) {
  try {
    if (req.headers.get("content-type")?.indexOf("application/json") === -1) {
      return NextResponse.json({ error: "Content-Type debe ser application/json" }, { status: 415 });
    }

    const body = await req.json().catch(() => ({} as any));
    const { plan_id, payer_email, amount, user_id } = body as {
      plan_id?: string;
      payer_email?: string;
      amount?: number;
      user_id?: string | number;
    };

    const token = process.env.MP_ACCESS_TOKEN;
    const base = process.env.PUBLIC_BASE_URL;

    if (!token) return NextResponse.json({ error: "Falta MP_ACCESS_TOKEN" }, { status: 500 });
    if (!base) return NextResponse.json({ error: "Falta PUBLIC_BASE_URL" }, { status: 500 });
    if (!payer_email) return NextResponse.json({ error: "payer_email es requerido" }, { status: 400 });

    const monto = typeof amount === "number" ? amount : 100;

    const payload: any = {
      reason: "Suscripción a Binor | Deprelo",
      back_url: `${base}/suscripcion-exitosa`,
      payer_email,
      external_reference: user_id ? String(user_id) : `usr_${Date.now()}`,
      // notification_url: `${base}/api/mp-webhook`
    };

    if (plan_id) {
      payload.preapproval_plan_id = plan_id;
    } else {
      payload.auto_recurring = {
        frequency: 1,
        frequency_type: "months",
        transaction_amount: monto,
        currency_id: "UYU"
        // start_date removida para probar
      };
    }

    // Log temporal para depurar (quitar en producción)
    console.log("[MP preapproval] payload:", payload);
    console.log("[MP] ENV:", (process.env.MP_ACCESS_TOKEN||"").startsWith("TEST-") ? "SANDBOX" : "PROD");

    const finalPayerEmail = payer_email || process.env.NEXT_PUBLIC_MP_TEST_PAYER_EMAIL;
    if (!finalPayerEmail) {
      return NextResponse.json({ error: "payer_email requerido (sandbox: usar NEXT_PUBLIC_MP_TEST_PAYER_EMAIL)" }, { status: 400 });
    }
    payload.payer_email = finalPayerEmail;

    const resp = await fetch("https://api.mercadopago.com/preapproval", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Accept: "application/json",
        Authorization: `Bearer ${token}`
      },
      body: JSON.stringify(payload)
    });

    if (!resp.ok) {
      let detail: any = null;
      try { detail = await resp.json(); } catch { detail = await resp.text(); }
      console.error("[MP preapproval] error:", resp.status, detail);
      return NextResponse.json(
        {
          error: "Error creando suscripción",
            status: resp.status,
            mp_detail: detail
        },
        { status: 502 }
      );
    }

    const data = await resp.json();
    console.log("[MP preapproval] success:", data.id);
    return NextResponse.json({ id: data.id, init_point: data.init_point }, { status: 200 });

  } catch (error: any) {
    console.error("Error suscripciones:", error);
    return NextResponse.json({ error: error.message || "Internal Server Error" }, { status: 500 });
  }
}
