import { neon } from "@neondatabase/serverless";
import { NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth";
export const runtime = "nodejs";
export async function GET() {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: "Sign in to view settings." }, { status: 401 });
  const sql = neon(process.env.DATABASE_URL!);
  const rows = await sql`SELECT read_receipts_enabled FROM users WHERE id=${user.id} LIMIT 1`;
  return NextResponse.json({ readReceiptsEnabled: rows[0]?.read_receipts_enabled ?? true });
}
export async function PATCH(request: Request) {
  try {
    const user = await getSessionUser();
    if (!user) return NextResponse.json({ error: "Sign in to update settings." }, { status: 401 });
    const body = await request.json();
    if (typeof body.readReceiptsEnabled !== "boolean") return NextResponse.json({ error: "Choose whether Seen receipts are enabled." }, { status: 400 });
    const sql = neon(process.env.DATABASE_URL!);
    await sql`UPDATE users SET read_receipts_enabled=${body.readReceiptsEnabled}, updated_at=now() WHERE id=${user.id}`;
    return NextResponse.json({ readReceiptsEnabled: body.readReceiptsEnabled });
  } catch { return NextResponse.json({ error: "Unable to save settings." }, { status: 500 }); }
}