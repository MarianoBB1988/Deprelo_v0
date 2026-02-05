import { NextRequest, NextResponse } from "next/server";
import mysql from "mysql2/promise";
export const runtime = "nodejs";

export async function POST(_req: NextRequest, { params }: { params: { id: string } }) {
  if (!/^\d+$/.test(params.id)) {
    return NextResponse.json({ error: "ID inválido" }, { status: 400 });
  }
  const conn = await mysql.createConnection({
    host: process.env.DB_HOST, user: process.env.DB_USER,
    password: process.env.DB_PASSWORD, database: process.env.DB_NAME
  });

  const [rows]: any = await conn.execute("SELECT status FROM subscriptions WHERE id=?", [params.id]);
  if (!rows.length) {
    return NextResponse.json({ error: "Suscripción no encontrada" }, { status: 404 });
  }
  if (rows[0].status === "canceled") {
    return NextResponse.json({ id: params.id, status: "canceled" });
  }
  await conn.execute(
    "UPDATE subscriptions SET status='canceled', updated_at=NOW() WHERE id=?",
    [params.id]
  );
  return NextResponse.json({ id: params.id, status: "canceled" });
}