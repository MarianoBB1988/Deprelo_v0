"use client";

export default function PagoSuccessPage() {
  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-green-50">
      <h1 className="text-3xl font-bold text-green-700 mb-4">¡Pago exitoso!</h1>
      <p className="mb-6">Tu cuenta ha sido actualizada. Gracias por confiar en Deprelo.</p>
      <a href="/dashboard" className="text-blue-600 underline">Ir al dashboard</a>
    </div>
  );
}