"use client";
import { useEffect, useState } from "react";

declare global {
  interface Window { MercadoPago: any }
}

type Estado = "idle" | "procesando" | "ok" | "error";

export default function UpgradePage() {
  const [estado, setEstado] = useState<Estado>("idle");
  const [msg, setMsg] = useState("Ingresa los datos de tu tarjeta para activar la suscripción mensual.");
  const [brickReady, setBrickReady] = useState(false);
  const publicKey = process.env.NEXT_PUBLIC_MP_PUBLIC_KEY!;
  const amount = Number(process.env.SUBSCRIPTION_DEFAULT_AMOUNT || 1000);
  const userEmail =
    (typeof window !== "undefined" && (window as any).__USER_EMAIL__) || "usuario@example.com";

  useEffect(() => {
    if (!publicKey) {
      setEstado("error");
      setMsg("Falta NEXT_PUBLIC_MP_PUBLIC_KEY");
      return;
    }
    if (window.MercadoPago) {
      initBrick();
    } else {
      const s = document.createElement("script");
      s.src = "https://sdk.mercadopago.com/js/v2";
      s.async = true;
      s.onload = () => initBrick();
      s.onerror = () => {
        setEstado("error");
        setMsg("No se pudo cargar SDK (ad blocker?).");
      };
      document.body.appendChild(s);
    }
    // no cleanup para no destruir Brick al navegar
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function initBrick() {
    try {
      if (!window.MercadoPago) return;
      const mp = new window.MercadoPago(publicKey, { locale: "es-UY" });
      const bricksBuilder = mp.bricks();

      bricksBuilder.create("cardPayment", "cardBrick", {
        initialization: {
          amount,
          payer: { email: userEmail }
        },
        customization: {
          visual: { hidePaymentButton: false }
        },
        callbacks: {
          onReady: () => {
            setBrickReady(true);
          },
            onSubmit: async (cardData: any) => {
              console.log("[Brick submit] cardData =", cardData);
              if (!cardData.payer) cardData.payer = {};
              if (!cardData.payer.identification || !cardData.payer.identification.number) {
                cardData.payer.identification = { type: "CI", number: "12345672" };
              }
              const userId = (window as any).__USER_ID__ || null; // agrega esto en tu layout si lo tienes
              setEstado("procesando");
              setMsg("Procesando pago inicial...");
              try {
                const res = await fetch("/api/subscriptions/first-charge", {
                  method: "POST",
                  headers: { "Content-Type": "application/json" },
                  body: JSON.stringify({ ...cardData, userId })
                });
                const data = await res.json();
                if (!res.ok) {
                  console.error("[FIRST-CHARGE RESPONSE]", data);
                  throw new Error(data.error || data.mp_detail || "Error en pago");
                }
                setEstado("ok");
                setMsg("Suscripción activa. ¡Gracias!");
              } catch (e: any) {
                setEstado("error");
                setMsg(e.message || "Error inesperado");
              }
            },
          onError: (err: any) => {
            console.error("[Brick onError]", err);
            if (estado !== "procesando") {
              setEstado("error");
              setMsg("Error en el formulario (revisa bloqueadores o datos).");
            }
          }
        }
      });
    } catch (e) {
      console.error(e);
      setEstado("error");
      setMsg("Fallo inicializando Brick.");
    }
  }

  return (
    <div style={{ maxWidth: 620, margin: "40px auto", padding: 24 }}>
      <h1>Suscripción Premium</h1>
      <p style={{ marginBottom: 16 }}>
        {msg}
        {estado === "procesando" && (
          <span style={{ marginLeft: 8, fontSize: 12, color: "#6b7280" }}>(Procesando...)</span>
        )}
      </p>

      {estado !== "ok" && (
        <div
          id="cardBrick"
          style={{
            border: "1px solid #e5e7eb",
            borderRadius: 8,
            padding: 16,
            background: "#fff",
            minHeight: 180,
            opacity: estado === "procesando" ? 0.6 : 1,
            pointerEvents: estado === "procesando" ? "none" : "auto",
            position: "relative"
          }}
        >
          {!brickReady && estado !== "error" && (
            <div style={{ fontSize: 12, color: "#6b7280" }}>Cargando formulario...</div>
          )}
        </div>
      )}

      {estado === "ok" && (
        <button
          onClick={() => (location.href = "/")}
          style={{
            marginTop: 20,
            padding: "10px 18px",
            background: "#2563eb",
            color: "#fff",
            border: "none",
            borderRadius: 6,
            cursor: "pointer"
          }}
        >
          Volver al inicio
        </button>
      )}

      {estado === "error" && (
        <button
          onClick={() => location.reload()}
          style={{
            marginTop: 12,
            padding: "8px 14px",
            background: "#6b7280",
            color: "#fff",
            border: "none",
            borderRadius: 6,
            cursor: "pointer"
          }}
        >
          Reintentar
        </button>
      )}

      <div style={{ marginTop: 28, fontSize: 12, color: "#6b7280" }}>
        Desactiva ad blocker si sigue fallando. Tarjeta test: 5031 7557 3453 0604 / 123 / APRO / fecha futura.
      </div>
    </div>
  );
}