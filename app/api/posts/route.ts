import { neon } from "@neondatabase/serverless";
import { NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth";

export const runtime = "nodejs";

export async function GET() {
  try {
    const sql = neon(process.env.DATABASE_URL!);
    const user = await getSessionUser();
    const rows = await sql`
      SELECT p.id, p.content, p.created_at,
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
    if (!content || content.length > 5000) {
      return NextResponse.json({ error: "Posts must contain 1–5,000 characters." }, { status: 400 });
    }
    const sql = neon(process.env.DATABASE_URL!);
    const rows = await sql`
      INSERT INTO posts (author_id, content, visibility)
      VALUES (${user.id}, ${content}, 'public')
      RETURNING id, content, created_at
    `;
    return NextResponse.json({ post: rows[0] }, { status: 201 });
  } catch {
    return NextResponse.json({ error: "Unable to publish your post." }, { status: 500 });
  }
}
