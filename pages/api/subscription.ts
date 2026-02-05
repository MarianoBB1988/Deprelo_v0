import type { NextApiRequest, NextApiResponse } from "next";
const mercadopago = require("mercadopago");

const client = new mercadopago.MercadoPagoConfig({
  accessToken: process.env.MP_ACCESS_TOKEN || "TEST-XXXX",
});

const preapproval = new mercadopago.PreApproval(client);

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== "POST") return res.status(405).json({ error: "Método no permitido" });

  try {
    const { email, external_ref = "user_123" } = req.body || {};

    const resp = await preapproval.create({
      body: {
        reason: "Deprelo Premium mensual",
        back_url: "https://tu-dominio.com/subs/return", // público
        external_reference: external_ref,
        payer_email: email || "test_user@example.com",
        auto_recurring: {
          frequency: 1,
          frequency_type: "months",
          transaction_amount: 1000,
          currency_id: "UYU",
        },
      },
    });

    return res.status(200).json({ id: resp.id, init_point: resp.init_point });
  } catch (e: any) {
    return res.status(500).json({ error: e.message || "Error creando suscripción" });
  }
}