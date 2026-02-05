import { NextResponse } from "next/server";
import mysql from "mysql2/promise";
export const runtime = "nodejs";

export async function POST() {
  try {
    const token = process.env.MP_ACCESS_TOKEN;
    if (!token) return NextResponse.json({ error: "Falta MP_ACCESS_TOKEN" }, { status: 500 });

    const conn = await mysql.createConnection({
      host: process.env.DB_HOST,
      user: process.env.DB_USER,
      password: process.env.DB_PASSWORD,
      database: process.env.DB_NAME
    });

    console.log("[RUN-DUE] Seleccionando...");
    const [rows]: any = await conn.execute(
      `SELECT id, user_email, customer_id, card_id, payment_method_id, amount, next_charge_at
       FROM subscriptions
       WHERE status='active' AND next_charge_at <= NOW()`
    );
    console.log("[RUN-DUE] Encontradas:", rows.length);

    const results: any[] = [];

    for (const sub of rows) {
      console.log("[RUN-DUE] Procesando sub", sub.id);
      const payPayload: any = {
        transaction_amount: sub.amount,
        description: "Renovación suscripción Deprelo",
        installments: 1,
        payment_method_id: sub.payment_method_id, // <- ahora incluido
        payer: {
          type: "customer",
          id: sub.customer_id,
          email: sub.user_email
        },
        card_id: sub.card_id, // <- necesario para usar la tarjeta guardada
        metadata: { subscription_id: sub.id }
      };

      const resp = await fetch("https://api.mercadopago.com/v1/payments", {
        method: "POST",
        headers: {
          "Content-Type":"application/json",
          Authorization:`Bearer ${token}`
        },
        body: JSON.stringify(payPayload)
      });
      const data = await resp.json();
      console.log("[RUN-DUE] MP status:", data.status, data.status_detail);

      // Guarda registro de intento (aunque falle)
      await conn.execute(
        "INSERT INTO subscription_charges (subscription_id, payment_id, status, status_detail, amount, raw_json) VALUES (?,?,?,?,?,?)",
        [sub.id, data.id || 0, data.status || "failed", data.status_detail || null, sub.amount, JSON.stringify(data)]
      );

      if (resp.ok && data.status === "approved") {
        await conn.execute(
          "UPDATE subscriptions SET last_payment_id=?, next_charge_at=DATE_ADD(next_charge_at, INTERVAL 1 MONTH), updated_at=NOW() WHERE id=?",
          [data.id, sub.id]
        );
        results.push({ subscription_id: sub.id, payment: "approved" });
      } else {
        // Si quieres marcar error directo al fallar:
        // await conn.execute("UPDATE subscriptions SET status='error', updated_at=NOW() WHERE id=?", [sub.id]);
        results.push({ subscription_id: sub.id, payment: data.status || "failed" });
      }
    }

    return NextResponse.json({ processed: results });
  } catch (e: any) {
    console.error("[RUN-DUE] Error:", e);
    return NextResponse.json({ error: e.message }, { status: 500 });
  }
}