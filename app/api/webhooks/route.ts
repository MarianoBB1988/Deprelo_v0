import type { NextApiRequest, NextApiResponse } from "next";
const mercadopago = require("mercadopago");

const client = new mercadopago.MercadoPagoConfig({
  accessToken: process.env.MP_ACCESS_TOKEN,
});

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  try {
    // Mercado Pago manda el evento en el body
    const event = req.body;

    console.log("Webhook recibido:", event);

    // Verificamos si es un pago
    if (event.type === "payment") {
      const paymentId = event.data.id;

      // Consultamos el pago en MP
      const payment = await mercadopago.payment.findById(paymentId);

      console.log("Pago encontrado:", payment);

      if (payment.status === "approved") {
        // ✅ Activar suscripción del usuario en tu base de datos
        console.log("✅ Suscripción activada para el usuario");
      } else {
        // ❌ Mantener pendiente o rechazada
        console.log("⚠️ Pago no aprobado:", payment.status);
      }
    }

    // MP necesita 200 OK siempre
    res.status(200).end();
  } catch (error: any) {
    console.error("Error en webhook:", error);
    res.status(500).json({ error: error.message });
  }
}
