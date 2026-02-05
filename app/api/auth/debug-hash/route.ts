import { NextRequest, NextResponse } from "next/server";
import bcrypt from "bcryptjs";
export const runtime = "nodejs";

export async function POST(req: NextRequest) {
  try {
    const { plain, hash } = await req.json();
    if (typeof plain !== "string" || typeof hash !== "string") {
      return NextResponse.json({ error: "plain y hash requeridos" }, { status: 400 });
    }
    const cleaned = hash.replace(/\s+/g,"").trim().replace(/^\$2y\$/,"$2b$");
    const len = cleaned.length;
    let match = false;
    let error: string | null = null;
    try {
      match = await bcrypt.compare(plain, cleaned);
    } catch (e:any) { error = e.message; }
    return NextResponse.json({ match, len, prefix: cleaned.slice(0,10), error });
  } catch (e:any) {
    return NextResponse.json({ error: e.message }, { status: 500 });
  }
}

// Debugging code - to be removed in production
if (process.env.NODE_ENV === "development") {
  fetch("/api/auth/debug-hash", {
    method:"POST",
    headers:{"Content-Type":"application/json"},
    body: JSON.stringify({
      plain:"termito2025",
      hash:"$2a$12$pdX0pjt7l1bLEKvqbjz63eEpa8sV0Uxde2RaPsgbEbtqBs8geEQJu"
    })
  }).then(r=>r.json()).then(console.log);
}