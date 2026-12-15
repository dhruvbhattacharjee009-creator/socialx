import { neon } from "@neondatabase/serverless";
import { NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth";

export const runtime = "nodejs";

export async function GET(request: Request) {
  try {
    const user = await getSessionUser();
    const query = new URL(request.url).searchParams.get("q")?.trim().slice(0, 80) || "";
    const sql = neon(process.env.DATABASE_URL!);

    // Older accounts may predate profile creation. Give them a stable,
    // non-identifying handle so every registered member can be discovered.
    await sql`
      INSERT INTO profiles (user_id, username, is_discoverable)
      SELECT u.id, 'member_' || left(replace(u.id, '-', ''), 17), true
      FROM users u
      WHERE NOT EXISTS (SELECT 1 FROM profiles p WHERE p.user_id = u.id)
      ON CONFLICT DO NOTHING
    `;

    const rows = await sql`
      SELECT u.id, u.name, p.username, p.headline, p.college, p.avatar_url,
        (SELECT COUNT(*)::int FROM follows f WHERE f.following_id = u.id) AS followers,
        CASE WHEN ${user?.id ?? null}::text IS NULL THEN false
          ELSE EXISTS (SELECT 1 FROM follows mine WHERE mine.follower_id = ${user?.id ?? null} AND mine.following_id = u.id)
        END AS is_following
      FROM users u
      JOIN profiles p ON p.user_id = u.id
      WHERE p.is_discoverable = true
        AND (${query} = '' OR u.name ILIKE ${'%' + query + '%'} OR p.username ILIKE ${'%' + query + '%'} OR COALESCE(p.headline,'') ILIKE ${'%' + query + '%'} OR COALESCE(p.college,'') ILIKE ${'%' + query + '%'})
        AND (${user?.id ?? null}::text IS NULL OR (u.id <> ${user?.id ?? null}
          AND NOT EXISTS (SELECT 1 FROM user_blocks b WHERE (b.blocker_id=${user?.id ?? null} AND b.blocked_id=u.id) OR (b.blocker_id=u.id AND b.blocked_id=${user?.id ?? null}))))
      ORDER BY followers DESC, u.created_at DESC
      LIMIT 200
    `;
    return NextResponse.json({ members: rows });
  } catch {
    return NextResponse.json({ error: "Unable to discover members." }, { status: 500 });
  }
}
