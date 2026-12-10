import { neon } from "@neondatabase/serverless";
import { NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth";

export const runtime = "nodejs";

export async function GET() {
  try {
    const user = await getSessionUser();
    if (!user) return NextResponse.json({ error: "Sign in to view notifications." }, { status: 401 });
    const sql = neon(process.env.DATABASE_URL!);
    const rows = await sql`
      SELECT n.id, n.type, n.entity_id, n.read_at, n.created_at,
        COALESCE(u.name, 'SOCIALX member') AS actor_name,
        COALESCE(p.username, 'member') AS actor_username
      FROM notifications n
      LEFT JOIN users u ON u.id = n.actor_id
      LEFT JOIN profiles p ON p.user_id = u.id
      WHERE n.recipient_id = ${user.id}
      ORDER BY n.created_at DESC LIMIT 50
    `;
    const counts = await sql`SELECT COUNT(*)::int AS unread FROM notifications WHERE recipient_id = ${user.id} AND read_at IS NULL`;
    return NextResponse.json({ notifications: rows, unread: counts[0]?.unread ?? 0 });
  } catch {
    return NextResponse.json({ error: "Unable to load notifications." }, { status: 500 });
  }
}

export async function PATCH(request: Request) {
  try {
    const user = await getSessionUser();
    if (!user) return NextResponse.json({ error: "Sign in to update notifications." }, { status: 401 });
    const sql = neon(process.env.DATABASE_URL!);
    const body = await request.json().catch(() => ({}));
    const id = typeof body.id === "string" ? body.id : null;
    if (id) {
      await sql`UPDATE notifications SET read_at = now() WHERE id = ${id} AND recipient_id = ${user.id} AND read_at IS NULL`;
    } else {
      await sql`UPDATE notifications SET read_at = now() WHERE recipient_id = ${user.id} AND read_at IS NULL`;
    }
    return NextResponse.json({ success: true });
  } catch {
    return NextResponse.json({ error: "Unable to update notifications." }, { status: 500 });
  }
}
