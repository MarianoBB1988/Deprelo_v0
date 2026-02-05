import { NextResponse } from "next/server";
const mercadopago = require("mercadopago");

const client = new mercadopago.MercadoPagoConfig({
  accessToken: process.env.MP_ACCESS_TOKEN,
});

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const { token, email, installments } = body;

    const payment = await client.payment.create({
      body: {
        transaction_amount: 1000,
        token,                    // token seguro generado con JS SDK
        description: "Suscripción Deprelo",
        installments: Number(installments),
        payment_method_id: "visa", // según el token
        payer: { email },
      },
    });

    return NextResponse.json(payment);
  } catch (error: any) {
    return NextResponse.json({ error: error.message || "Error procesando pago" }, { status: 500 });
  }
}
