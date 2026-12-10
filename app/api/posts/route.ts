import { neon } from "@neondatabase/serverless";
import { NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth";

export const runtime = "nodejs";

export async function GET(request: Request) {
  try {
    const sql = neon(process.env.DATABASE_URL!);
    const user = await getSessionUser();
    const feedMode = new URL(request.url).searchParams.get("feed") === "following" ? "following" : "discover";
    const rows = await sql`
      SELECT p.id, p.content, p.media_url, p.media_type, p.created_at,
        u.id AS author_id, u.name AS author_name,
        COALESCE(pr.username, split_part(u.email, '@', 1)) AS handle,
        COALESCE(pr.headline, 'SOCIALX member') AS headline,
        (SELECT COUNT(*)::int FROM likes l WHERE l.post_id = p.id) AS likes,
        (SELECT COUNT(*)::int FROM comments c WHERE c.post_id = p.id) AS comments,
        CASE WHEN ${user?.id ?? null}::text IS NULL THEN false
          ELSE EXISTS (SELECT 1 FROM likes mine WHERE mine.post_id = p.id AND mine.user_id = ${user?.id ?? null}) END AS liked
      FROM posts p JOIN users u ON u.id = p.author_id
      LEFT JOIN profiles pr ON pr.user_id = u.id
      WHERE p.visibility = 'public'
        AND (${feedMode} <> 'following' OR (${user?.id ?? null}::text IS NOT NULL AND (p.author_id = ${user?.id ?? null} OR EXISTS (SELECT 1 FROM follows f WHERE f.follower_id = ${user?.id ?? null} AND f.following_id = p.author_id))))
        AND (${user?.id ?? null}::text IS NULL OR NOT EXISTS (SELECT 1 FROM user_blocks b WHERE (b.blocker_id=${user?.id ?? null} AND b.blocked_id=p.author_id) OR (b.blocker_id=p.author_id AND b.blocked_id=${user?.id ?? null})))
      ORDER BY p.created_at DESC LIMIT 50
    `;
    return NextResponse.json({ posts: rows });
  } catch {
    return NextResponse.json({ error: "Unable to load the feed." }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const user = await getSessionUser();
    if (!user) return NextResponse.json({ error: "Sign in to publish a post." }, { status: 401 });
    const body = await request.json();
    const content = typeof body.content === "string" ? body.content.trim() : "";
    const mediaUrl = typeof body.mediaUrl === "string" ? body.mediaUrl.trim() : "";
    const mediaType = body.mediaType === "video" ? "video" : body.mediaType === "image" ? "image" : null;
    if ((!content && !mediaUrl) || content.length > 5000) {
      return NextResponse.json({ error: "Add text or media. Post text must be under 5,000 characters." }, { status: 400 });
    }
    if (mediaUrl && (!/^https:\/\//i.test(mediaUrl) || mediaUrl.length > 2000 || !mediaType)) {
      return NextResponse.json({ error: "Use a valid HTTPS image or video URL." }, { status: 400 });
    }
    const sql = neon(process.env.DATABASE_URL!);
    const rows = await sql`
      INSERT INTO posts (author_id, content, media_url, media_type, visibility)
      VALUES (${user.id}, ${content}, ${mediaUrl || null}, ${mediaUrl ? mediaType : null}, 'public')
      RETURNING id, content, media_url, media_type, created_at
    `;
    return NextResponse.json({ post: rows[0] }, { status: 201 });
  } catch {
    return NextResponse.json({ error: "Unable to publish your post." }, { status: 500 });
  }
}
