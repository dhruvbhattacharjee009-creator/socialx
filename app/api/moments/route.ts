import { neon } from "@neondatabase/serverless";
import { NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth";
export const runtime = "nodejs";

export async function GET() {
  try {
    const user = await getSessionUser();
    if (!user) return NextResponse.json({ error: "Sign in to view X Moments." }, { status: 401 });
    const sql = neon(process.env.DATABASE_URL!);
    const rows = await sql`
      SELECT m.id, m.content, m.media_url, m.media_type, m.created_at, m.expires_at,
        u.id AS author_id, u.name AS author_name,
        COALESCE(p.username, split_part(u.email, '@', 1)) AS handle,
        p.avatar_url,
        (SELECT count(*)::int FROM moment_views v WHERE v.moment_id=m.id) AS viewer_count,
        EXISTS(SELECT 1 FROM moment_views v WHERE v.moment_id=m.id AND v.viewer_id=${user.id}) AS viewed,
        (SELECT count(*)::int FROM moment_reactions r WHERE r.moment_id=m.id) AS reaction_count,
        (SELECT r.reaction FROM moment_reactions r WHERE r.moment_id=m.id AND r.user_id=${user.id} LIMIT 1) AS my_reaction
      FROM moments m JOIN users u ON u.id=m.author_id
      LEFT JOIN profiles p ON p.user_id=u.id
      WHERE m.expires_at > now()
        AND NOT EXISTS (SELECT 1 FROM user_blocks b WHERE (b.blocker_id=${user.id} AND b.blocked_id=m.author_id) OR (b.blocker_id=m.author_id AND b.blocked_id=${user.id}))
        AND (m.author_id=${user.id} OR EXISTS(
          SELECT 1 FROM follows f WHERE f.follower_id=${user.id} AND f.following_id=m.author_id
        ))
      ORDER BY m.created_at DESC LIMIT 100
    `;
    return NextResponse.json({ moments: rows });
  } catch { return NextResponse.json({ error: "Unable to load X Moments." }, { status: 500 }); }
}

export async function POST(request: Request) {
  try {
    const user = await getSessionUser();
    if (!user) return NextResponse.json({ error: "Sign in to create a moment." }, { status: 401 });
    const body = await request.json();
    const content = typeof body.content === "string" ? body.content.trim().slice(0, 800) : "";
    const mediaUrl = typeof body.mediaUrl === "string" ? body.mediaUrl.trim() : "";
    const mediaType = body.mediaType === "video" ? "video" : body.mediaType === "image" ? "image" : null;
    if (!content && !mediaUrl) return NextResponse.json({ error: "Add text or a media URL." }, { status: 400 });
    if (mediaUrl && (!/^https:\/\//i.test(mediaUrl) || mediaUrl.length > 2000 || !mediaType))
      return NextResponse.json({ error: "Use a valid HTTPS image or video URL and choose its type." }, { status: 400 });
    const sql = neon(process.env.DATABASE_URL!);
    const rows = await sql`
      INSERT INTO moments (author_id, content, media_url, media_type)
      VALUES (${user.id}, ${content || null}, ${mediaUrl || null}, ${mediaUrl ? mediaType : null})
      RETURNING id, content, media_url, media_type, created_at, expires_at
    `;
    return NextResponse.json({ moment: rows[0] }, { status: 201 });
  } catch { return NextResponse.json({ error: "Unable to publish your moment." }, { status: 500 }); }
}
