import { neon } from "@neondatabase/serverless";
import { NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth";

export const runtime = "nodejs";

export async function GET(_request: Request, { params }: { params: Promise<{ username: string }> }) {
  try {
    const { username: raw } = await params;
    const username = decodeURIComponent(raw).trim().toLowerCase().replace(/^@/, "");
    const viewer = await getSessionUser();
    const sql = neon(process.env.DATABASE_URL!);
    const rows = await sql`
      SELECT u.id, u.name, u.created_at AS joined_at,
        p.username, p.headline, p.bio, p.college, p.course, p.graduation_year,
        p.website_url, p.avatar_url, p.cover_url, p.is_discoverable,
        (SELECT COUNT(*)::int FROM follows f WHERE f.following_id=u.id) AS followers,
        (SELECT COUNT(*)::int FROM follows f WHERE f.follower_id=u.id) AS following,
        (SELECT COUNT(*)::int FROM posts po WHERE po.author_id=u.id AND po.visibility='public') AS post_count,
        CASE WHEN ${viewer?.id ?? null}::text IS NULL THEN false
          ELSE EXISTS(SELECT 1 FROM follows mine WHERE mine.follower_id=${viewer?.id ?? null} AND mine.following_id=u.id) END AS is_following,
        (u.id = ${viewer?.id ?? null}) AS is_self
      FROM profiles p JOIN users u ON u.id=p.user_id
      WHERE p.username=${username} AND (p.is_discoverable=true OR u.id=${viewer?.id ?? null})
      LIMIT 1
    `;
    if (!rows.length) return NextResponse.json({ error: "Profile not found or unavailable." }, { status: 404 });
    const profile = rows[0];
    const [posts, projects] = await Promise.all([
      sql`SELECT id, content, media_url, media_type, created_at FROM posts WHERE author_id=${profile.id} AND visibility='public' ORDER BY created_at DESC LIMIT 24`,
      sql`SELECT p.id,p.title,p.summary,p.category,p.status,p.looking_for,p.created_at,
        (SELECT COUNT(*)::int FROM project_updates pu WHERE pu.project_id=p.id) AS update_count
        FROM projects p WHERE p.owner_id=${profile.id} ORDER BY p.updated_at DESC LIMIT 12`
    ]);
    return NextResponse.json({ profile, posts, projects });
  } catch {
    return NextResponse.json({ error: "Unable to load this profile." }, { status: 500 });
  }
}
