import { NextRequest, NextResponse } from "next/server";
import mysql from "mysql2/promise";
import crypto from "crypto";
export const runtime = "nodejs";

export async function POST(req: NextRequest) {
  try {
    const accessToken = process.env.MP_ACCESS_TOKEN;
    if (!accessToken?.startsWith("TEST-")) {
      return NextResponse.json({ error: "Usa token TEST- en sandbox" }, { status: 500 });
    }

    const amount = Number(process.env.SUBSCRIPTION_DEFAULT_AMOUNT || 1000);
    const currency = process.env.SUBSCRIPTION_CURRENCY || "UYU";

    const body = await req.json();
    console.log("[FIRST-CHARGE] Raw body:", body);

    const paymentMethodIdInitial = body.paymentMethodId || body.payment_method_id;
    const tokenCard = body.token || body.cardToken || body.card_token;
    const issuerId = body.issuer_id || body.issuer || undefined;
    let payerEmail: string | undefined = body?.payer?.email; // <- let (para poder sobreescribir)
    const identification =
      body?.payer?.identification?.number
        ? body.payer.identification
        : { type: "CI", number: "12345672" };

    if (!tokenCard || !paymentMethodIdInitial) {
      return NextResponse.json({ error: "Datos incompletos", debug: { hasToken: !!tokenCard, paymentMethodIdInitial } }, { status: 400 });
    }

    // Leer user_id desde cookie httpOnly (set por login)
    const uidCookie = req.cookies.get("uid")?.value;
    let userId: number | null = uidCookie ? Number(uidCookie) : (body.userId ?? null);

    if (uidCookie) {
      try {
        const connUser = await mysql.createConnection({
          host: process.env.DB_HOST,
          user: process.env.DB_USER,
          password: process.env.DB_PASSWORD,
          database: process.env.DB_NAME
        });
        // Tabla correcta: usuarios
        const [uRows]: any = await connUser.execute(
          "SELECT id, email, activo FROM usuarios WHERE id = ? LIMIT 1",
          [uidCookie]
        );
        await connUser.end();
        if (uRows.length) {
          if (uRows[0].activo === 0) {
            return NextResponse.json({ error: "Usuario inactivo" }, { status: 403 });
          }
          userId = Number(uRows[0].id);
          if (!payerEmail) payerEmail = uRows[0].email;
        } else {
          console.warn("[FIRST-CHARGE] uid cookie pero usuario no encontrado");
        }
      } catch (e: any) {
        console.warn("[FIRST-CHARGE] Error leyendo usuario (usuarios):", e.message);
      }
    }

    if (!payerEmail) {
      return NextResponse.json(
        { error: "Falta payer.email (ni cookie uid ni email en payload)" },
        { status: 400 }
      );
    }

    const idempotencyKey = "firstcharge-" + crypto.randomUUID();

    const paymentPayload = {
      transaction_amount: amount,
      description: "Suscripción mensual Deprelo",
      installments: body.installments || 1,
      payment_method_id: paymentMethodIdInitial,
      issuer_id: issuerId, // puede ser undefined
      token: tokenCard,
      payer: {
        email: payerEmail,
        identification
      },
      metadata: { subscription_initial: true }
    };

    console.log("[FIRST-CHARGE] Payment payload:", paymentPayload, "X-Idempotency-Key:", idempotencyKey);

    const payResp = await fetch("https://api.mercadopago.com/v1/payments", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${accessToken}`,
        "X-Idempotency-Key": idempotencyKey
      },
      body: JSON.stringify(paymentPayload)
    });

    const payData = await payResp.json();
    console.log("[FIRST-CHARGE] MP response HTTP", payResp.status, payData);

    if (!payResp.ok || payData.status !== "approved") {
      return NextResponse.json(
        {
          error: "Pago inicial rechazado",
          mp_status: payData.status,
          mp_detail: payData.status_detail,
          mp_raw: payData
        },
        { status: 400 }
      );
    }

    // Buscar / crear customer
    let customerId: string | undefined;
    {
      const search = await fetch(
        "https://api.mercadopago.com/v1/customers/search?email=" + encodeURIComponent(payerEmail),
        { headers: { Authorization: `Bearer ${accessToken}` } }
      );
      const searchData = await search.json();
      customerId = searchData?.results?.[0]?.id;
    }
    if (!customerId) {
      const custResp = await fetch("https://api.mercadopago.com/v1/customers", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${accessToken}`
        },
        body: JSON.stringify({ email: payerEmail })
      });
      const custData = await custResp.json();
      if (!custResp.ok) {
        return NextResponse.json({ error: "No se pudo crear customer", detail: custData }, { status: 500 });
      }
      customerId = custData.id;
    }

    // Guardar tarjeta
    const cardResp = await fetch(
      `https://api.mercadopago.com/v1/customers/${customerId}/cards`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${accessToken}`,
          "X-Idempotency-Key": "savecard-" + crypto.randomUUID()
        },
        body: JSON.stringify({ token: tokenCard })
      }
    );
    const cardData = await cardResp.json();
    if (!cardResp.ok) {
      return NextResponse.json({ error: "No se pudo guardar tarjeta", detail: cardData }, { status: 500 });
    }

    let cardLastFour =
      cardData.last_four ||
      cardData.last_four_digits ||
      null;

    if (!cardLastFour) {
      try {
        const getResp = await fetch(
          `https://api.mercadopago.com/v1/customers/${customerId}/cards/${cardData.id}`,
          { headers: { Authorization: `Bearer ${accessToken}` } }
        );
        if (getResp.ok) {
          const cardInfo = await getResp.json();
          cardLastFour =
            cardInfo.last_four ||
            cardInfo.last_four_digits ||
            null;
        }
      } catch (e) {
        console.warn("[FIRST-CHARGE] No se pudo backfill last_four:", (e as any)?.message);
      }
    }

    // NUEVO: definir finalPaymentMethodId
    const finalPaymentMethodId =
      cardData?.payment_method?.id ||
      payData?.payment_method_id ||
      paymentMethodIdInitial;

    // Persistir
    const conn = await mysql.createConnection({
      host: process.env.DB_HOST,
      user: process.env.DB_USER,
      password: process.env.DB_PASSWORD,
      database: process.env.DB_NAME
    });

    const [insertResult]: any = await conn.execute(
      `INSERT INTO subscriptions
       (user_id, user_email, customer_id, card_id, payment_method_id, card_last_four, amount, currency, status, next_charge_at, last_payment_id, retry_count)
       VALUES (?,?,?,?,?,?,?,?,'active', ?, ?, 0)`,
      [
        userId,
        payerEmail,
        customerId,
        cardData.id,
        finalPaymentMethodId,
        cardLastFour,
        amount,
        currency,
        addMonthISO(),
        payData.id
      ]
    );
    const subscriptionId = insertResult.insertId;

    await conn.execute(
      `INSERT INTO subscription_charges
       (subscription_id, payment_id, status, status_detail, amount, raw_json)
       VALUES (?,?,?,?,?,?)`,
      [
        subscriptionId,
        payData.id,
        payData.status,
        payData.status_detail,
        amount,
        JSON.stringify(payData)
      ]
    );

    await conn.end(); // <- cierra conexión

    return NextResponse.json({
      subscription: {
        id: subscriptionId,
        user_id: userId,
        customer_id: customerId,
        card_id: cardData.id,
        payment_method_id: finalPaymentMethodId,
        card_last_four: cardLastFour,
        status: "active",
        next_charge_date: addMonthISO(),
        amount,
        currency
      },
      first_payment: {
        id: payData.id,
        status: payData.status,
        status_detail: payData.status_detail
      }
    });
  } catch (e: any) {
    console.error("first-charge error:", e);
    return NextResponse.json({ error: e.message }, { status: 500 });
  }
}

function addMonthISO() {
  const d = new Date();
  d.setMonth(d.getMonth() + 1);
  return d.toISOString();
}