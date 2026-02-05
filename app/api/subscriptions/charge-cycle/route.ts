import { NextRequest, NextResponse } from "next/server";
export const runtime = "nodejs";

/*
  Este endpoint sería llamado por un cron/tarea programada.
  Debes obtener de tu DB: customer_id, card_id, email, amount.
  Aquí se muestra versión simplificada (espera JSON enviado manualmente).
*/
export async function POST(req: NextRequest) {
  try {
    const token = process.env.MP_ACCESS_TOKEN;
    if (!token) return NextResponse.json({ error: "Falta MP_ACCESS_TOKEN" }, { status: 500 });

    const { customer_id, email, amount } = await req.json();
    if (!customer_id || !email || !amount) {
      return NextResponse.json({ error: "Faltan campos (customer_id, email, amount)" }, { status: 400 });
    }

    const paymentPayload = {
      transaction_amount: amount,
      description: "Renovación suscripción Deprelo",
      installments: 1,
      payer: {
        type: "customer",
        id: customer_id,
        email
      },
      metadata: { subscription_cycle: true }
    };

    const resp = await fetch("https://api.mercadopago.com/v1/payments", {
      method:"POST",
      headers:{
        "Content-Type":"application/json",
        Authorization:`Bearer ${token}`
      },
      body: JSON.stringify(paymentPayload)
    });

    const data = await resp.json();
    if (!resp.ok) {
      return NextResponse.json({ error:"Pago ciclo falló", detail:data }, { status:400 });
    }
    return NextResponse.json({ id:data.id, status:data.status, status_detail:data.status_detail });
  } catch (e:any) {
    return NextResponse.json({ error:e.message }, { status:500 });
  }
}