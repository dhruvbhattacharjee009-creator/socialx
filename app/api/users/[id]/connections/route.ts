import { neon } from "@neondatabase/serverless";
import { NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth";

export const runtime = "nodejs";
type Context = { params: Promise<{ id: string }> };

export async function GET(request: Request, { params }: Context) {
  try {
    const { id } = await params;
    const viewer = await getSessionUser();
    const type = new URL(request.url).searchParams.get("type") === "following" ? "following" : "followers";
    const sql = neon(process.env.DATABASE_URL!);
    const owner = await sql`SELECT u.id,p.is_discoverable FROM users u LEFT JOIN profiles p ON p.user_id=u.id WHERE u.id=${id} LIMIT 1`;
    if (!owner.length || (!owner[0].is_discoverable && owner[0].id !== viewer?.id)) {
      return NextResponse.json({ error: "This member's connections are not available." }, { status: 404 });
    }
    if (viewer && viewer.id !== id) {
      const blocked = await sql`SELECT 1 FROM user_blocks WHERE (blocker_id=${viewer.id} AND blocked_id=${id}) OR (blocker_id=${id} AND blocked_id=${viewer.id}) LIMIT 1`;
      if (blocked.length) return NextResponse.json({ error: "This member's connections are not available." }, { status: 404 });
    }
    const rows = type === "following"
      ? await sql`
          SELECT u.id,u.name,COALESCE(p.username,'member_' || left(replace(u.id,'-',''),17)) AS username,p.headline,p.college,
            (SELECT COUNT(*)::int FROM follows f2 WHERE f2.following_id=u.id) AS followers,
            CASE WHEN ${viewer?.id ?? null}::text IS NULL THEN false
              ELSE EXISTS(SELECT 1 FROM follows mine WHERE mine.follower_id=${viewer?.id ?? null} AND mine.following_id=u.id) END AS is_following
          FROM follows f JOIN users u ON u.id=f.following_id
          LEFT JOIN profiles p ON p.user_id=u.id
          WHERE f.follower_id=${id} AND (COALESCE(p.is_discoverable,true)=true OR u.id=${viewer?.id ?? null})
            AND NOT EXISTS(SELECT 1 FROM user_blocks b WHERE (b.blocker_id=${viewer?.id ?? null} AND b.blocked_id=u.id) OR (b.blocker_id=u.id AND b.blocked_id=${viewer?.id ?? null}))
          ORDER BY f.created_at DESC LIMIT 100
        `
      : await sql`
          SELECT u.id,u.name,COALESCE(p.username,'member_' || left(replace(u.id,'-',''),17)) AS username,p.headline,p.college,
            (SELECT COUNT(*)::int FROM follows f2 WHERE f2.following_id=u.id) AS followers,
            CASE WHEN ${viewer?.id ?? null}::text IS NULL THEN false
              ELSE EXISTS(SELECT 1 FROM follows mine WHERE mine.follower_id=${viewer?.id ?? null} AND mine.following_id=u.id) END AS is_following
          FROM follows f JOIN users u ON u.id=f.follower_id
          LEFT JOIN profiles p ON p.user_id=u.id
          WHERE f.following_id=${id} AND (COALESCE(p.is_discoverable,true)=true OR u.id=${viewer?.id ?? null})
            AND NOT EXISTS(SELECT 1 FROM user_blocks b WHERE (b.blocker_id=${viewer?.id ?? null} AND b.blocked_id=u.id) OR (b.blocker_id=u.id AND b.blocked_id=${viewer?.id ?? null}))
          ORDER BY f.created_at DESC LIMIT 100
        `;
    return NextResponse.json({ members: rows, type });
  } catch {
    return NextResponse.json({ error: "Unable to load connections." }, { status: 500 });
  }
}
