import { neon } from "@neondatabase/serverless";
import { NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth";
export const runtime = "nodejs";

export async function DELETE(_request: Request, context: { params: Promise<{ id: string }> }) {
  try {
    const user = await getSessionUser();
    if (!user) return NextResponse.json({ error: "Sign in to delete a Moment." }, { status: 401 });
    const { id } = await context.params;
    const sql = neon(process.env.DATABASE_URL!);
    const owned = await sql`SELECT id FROM moments WHERE id=${id}::uuid AND author_id=${user.id} LIMIT 1`;
    if (!owned.length) return NextResponse.json({ error: "Moment not found or you cannot delete it." }, { status: 404 });
    await sql`DELETE FROM moment_views WHERE moment_id=${id}::uuid`;
    await sql`DELETE FROM moment_reactions WHERE moment_id=${id}::uuid`;
    const removed = await sql`DELETE FROM moments WHERE id=${id}::uuid AND author_id=${user.id} RETURNING id`;
    if (!removed.length) return NextResponse.json({ error: "Moment could not be deleted." }, { status: 409 });
    return NextResponse.json({ success: true });
  } catch { return NextResponse.json({ error: "Unable to delete Moment." }, { status: 400 }); }
}
