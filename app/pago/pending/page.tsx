"use client";

import React, { useEffect, useState } from "react";

export default function PagoPendingPage() {
  const [preferenceId, setPreferenceId] = useState<string | null>(null);

  useEffect(() => {
    // Solicita el preference id al backend
    fetch("/api/pago", { method: "POST" })
      .then((res) => res.json())
      .then((data) => {
        if (data.id) setPreferenceId(data.id);
      });
  }, []);

  useEffect(() => {
    if (preferenceId) {
      // Carga el SDK si no está presente
      if (!window.MercadoPago) {
        const script = document.createElement("script");
        script.src = "https://sdk.mercadopago.com/js/v2";
        script.async = true;
        document.body.appendChild(script);
        script.onload = () => {
          initMercadoPago();
        };
      } else {
        initMercadoPago();
      }
    }

    function initMercadoPago() {
      const mp = new window.MercadoPago("TEST-3f620d5e-e0c2-45db-b627-16becfa68129", {
        locale: "es-AR",
      });

      mp.checkout({
        preference: {
          id: preferenceId!,
        },
        render: {
          container: ".mercadopago-button",
          label: "Pagar",
        },
      });
    }
  }, [preferenceId]);

  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-yellow-50">
      <h1 className="text-3xl font-bold text-yellow-700 mb-4">Pago pendiente</h1>
      <p className="mb-6">Tu pago está siendo procesado. Recibirás una confirmación en breve.</p>
      <a href="/dashboard" className="text-blue-600 underline">Ir al dashboard</a>
      <div className="mercadopago-button"></div>
    </div>
  );
}