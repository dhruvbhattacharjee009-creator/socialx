import { neon } from "@neondatabase/serverless";
import { NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth";
export const runtime = "nodejs";
const allowed = new Set(["❤️","🔥","👏","✨","😂"]);
export async function POST(request: Request, context: { params: Promise<{ id: string }> }) {
  try {
    const user = await getSessionUser();
    if (!user) return NextResponse.json({ error: "Sign in to react." }, { status: 401 });
    const { id } = await context.params;
    const body = await request.json();
    const reaction = typeof body.reaction === "string" ? body.reaction : "";
    if (!allowed.has(reaction)) return NextResponse.json({ error: "Choose a supported reaction." }, { status: 400 });
    const sql = neon(process.env.DATABASE_URL!);
    const rows = await sql`SELECT author_id FROM moments WHERE id=${id}::uuid AND expires_at > now() LIMIT 1`;
    if (!rows[0]) return NextResponse.json({ error: "This moment has expired." }, { status: 404 });
    if (rows[0].author_id === user.id) return NextResponse.json({ error: "You cannot react to your own moment." }, { status: 400 });
    const canView = await sql`SELECT 1 FROM follows WHERE follower_id=${user.id} AND following_id=${rows[0].author_id} LIMIT 1`;
    if (!canView.length) return NextResponse.json({ error: "Follow this member to react to their moment." }, { status: 403 });
    await sql`INSERT INTO moment_reactions (moment_id,user_id,reaction) VALUES (${id}::uuid,${user.id},${reaction}) ON CONFLICT (moment_id,user_id) DO UPDATE SET reaction=EXCLUDED.reaction, created_at=now()`;
    return NextResponse.json({ reaction });
  } catch { return NextResponse.json({ error: "Unable to save reaction." }, { status: 400 }); }
}
