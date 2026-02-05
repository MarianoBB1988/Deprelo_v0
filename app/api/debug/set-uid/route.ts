import { NextRequest, NextResponse } from "next/server";

export async function POST(req: NextRequest) {
  try {
    let body: any = {};
    try {
      body = await req.json();
    } catch {
      body = {};
    }
    const user_id = body.user_id ?? null;
    if (!user_id) {
      return NextResponse.json({ error: "user_id requerido en JSON" }, { status: 400 });
    }
    const res = NextResponse.json({ ok: true, user_id: Number(user_id) });
    res.cookies.set("uid", String(user_id), {
      httpOnly: true,
      sameSite: "lax",
      path: "/",
      secure: false,
      maxAge: 60 * 60 * 24 * 30
    });
    return res;
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 500 });
  }
}

export async function GET(req: NextRequest) {
  const uid = req.nextUrl.searchParams.get("user_id");
  if (!uid) {
    return NextResponse.json({ error: "user_id requerido ?user_id=123" }, { status: 400 });
  }
  const res = NextResponse.json({ ok: true, user_id: Number(uid) });
  res.cookies.set("uid", String(uid), {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    secure: false,
    maxAge: 60 * 60 * 24 * 30
  });
  return res;
}