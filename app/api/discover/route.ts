import { neon } from "@neondatabase/serverless";
import { NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth";

export const runtime = "nodejs";

export async function GET() {
  try {
    const user = await getSessionUser();
    const sql = neon(process.env.DATABASE_URL!);
    const rows = await sql`
      SELECT u.id, u.name, p.username, p.headline, p.college,
        (SELECT COUNT(*)::int FROM follows f WHERE f.following_id = u.id) AS followers,
        CASE WHEN ${user?.id ?? null}::text IS NULL THEN false
          ELSE EXISTS (SELECT 1 FROM follows mine WHERE mine.follower_id = ${user?.id ?? null} AND mine.following_id = u.id)
        END AS is_following
      FROM profiles p JOIN users u ON u.id = p.user_id
      WHERE p.is_discoverable = true AND (${user?.id ?? null}::text IS NULL OR (u.id <> ${user?.id ?? null} AND NOT EXISTS (SELECT 1 FROM user_blocks b WHERE (b.blocker_id=${user?.id ?? null} AND b.blocked_id=u.id) OR (b.blocker_id=u.id AND b.blocked_id=${user?.id ?? null}))))
      ORDER BY p.created_at DESC, followers DESC LIMIT 100
    `;
    return NextResponse.json({ members: rows });
  } catch {
    return NextResponse.json({ error: "Unable to discover members." }, { status: 500 });
  }
}
