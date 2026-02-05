"use client";
import { useState } from "react";

export default function PagoView() {
  const [loading, setLoading] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [raw, setRaw] = useState<any>(null);

  async function crearSuscripcion() {
    setLoading(true);
    setErr(null);
    setRaw(null);
    try {
      const res = await fetch("/api/suscripciones", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ payer_email: "admin@deprelo.com" }),
      });
      const data = await res.json().catch(() => ({}));
      setRaw(data);
      if (!res.ok) {
        throw new Error(
          data?.error +
            (data?.mp_detail ? " -> " + JSON.stringify(data.mp_detail) : "")
        );
      }
      if (data.init_point) window.location.href = data.init_point;
      else throw new Error("Falta init_point");
    } catch (e: any) {
      setErr(e.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="max-w-md mx-auto mt-12 p-6 bg-white rounded shadow">
      <h2 className="text-2xl font-bold mb-4">Actualizar cuenta</h2>
      <p className="mb-6">Serás redirigido al pago seguro de Mercado Pago.</p>
      <button onClick={crearSuscripcion} className="btn btn-primary" disabled={loading}>
        {loading ? "Creando suscripción..." : "Actualizar suscripción"}
      </button>
      {err && <pre style={{ whiteSpace: "pre-wrap", color: "red" }}>{err}</pre>}
      {raw && !err && <pre style={{ whiteSpace: "pre-wrap" }}>{JSON.stringify(raw, null, 2)}</pre>}
    </div>
  );
}
