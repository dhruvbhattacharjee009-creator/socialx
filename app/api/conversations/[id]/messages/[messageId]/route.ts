import { neon } from "@neondatabase/serverless";
import { NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth";
export const runtime = "nodejs";
export async function DELETE(_request: Request, context: { params: Promise<{ id: string; messageId: string }> }) {
  try {
    const user = await getSessionUser();
    if (!user) return NextResponse.json({ error: "Sign in to unsend messages." }, { status: 401 });
    const { id, messageId } = await context.params;
    const sql = neon(process.env.DATABASE_URL!);
    const removed = await sql`DELETE FROM messages WHERE id=${messageId}::uuid AND conversation_id=${id}::uuid AND sender_id=${user.id} RETURNING id`;
    if (!removed.length) return NextResponse.json({ error: "Message not found or you cannot unsend it." }, { status: 404 });
    return NextResponse.json({ success: true });
  } catch { return NextResponse.json({ error: "Unable to unsend message." }, { status: 400 }); }
}