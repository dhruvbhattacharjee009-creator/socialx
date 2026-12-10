import { neon } from "@neondatabase/serverless";
import { NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth";

export const runtime = "nodejs";

type Context = { params: Promise<{ id: string }> };

export async function GET(_request: Request, { params }: Context) {
  try {
    const { id } = await params;
    const sql = neon(process.env.DATABASE_URL!);
    const rows = await sql`
      SELECT c.id, c.post_id, c.parent_id, c.content, c.created_at,
        u.id AS author_id, u.name AS author_name,
        COALESCE(pr.username, split_part(u.email, '@', 1)) AS handle
      FROM comments c
      JOIN users u ON u.id = c.author_id
      LEFT JOIN profiles pr ON pr.user_id = u.id
      WHERE c.post_id = ${id}::uuid
      ORDER BY c.created_at ASC
      LIMIT 200
    `;
    return NextResponse.json({ comments: rows });
  } catch {
    return NextResponse.json({ error: "Unable to load comments." }, { status: 500 });
  }
}

export async function POST(request: Request, { params }: Context) {
  try {
    const user = await getSessionUser();
    if (!user) return NextResponse.json({ error: "Sign in to comment." }, { status: 401 });
    const { id } = await params;
    const body = await request.json();
    const content = typeof body.content === "string" ? body.content.trim() : "";
    const parentId = typeof body.parentId === "string" ? body.parentId : null;
    if (!content || content.length > 1000) {
      return NextResponse.json({ error: "Comments must contain 1–1,000 characters." }, { status: 400 });
    }
    const sql = neon(process.env.DATABASE_URL!);
    const post = await sql`SELECT id, author_id FROM posts WHERE id = ${id}::uuid LIMIT 1`;
    if (!post.length) return NextResponse.json({ error: "Post not found." }, { status: 404 });
    if (parentId) {
      const parent = await sql`SELECT id FROM comments WHERE id = ${parentId}::uuid AND post_id = ${id}::uuid LIMIT 1`;
      if (!parent.length) return NextResponse.json({ error: "Reply target not found." }, { status: 404 });
    }
    const rows = await sql`
      INSERT INTO comments (post_id, author_id, parent_id, content)
      VALUES (${id}::uuid, ${user.id}, ${parentId}::uuid, ${content})
      RETURNING id, post_id, parent_id, content, created_at
    `;
    if (post[0].author_id !== user.id) {
      await sql`INSERT INTO notifications (recipient_id, actor_id, type, entity_id) VALUES (${post[0].author_id}, ${user.id}, 'comment', ${id}::uuid)`;
    }
    return NextResponse.json({ comment: rows[0] }, { status: 201 });
  } catch {
    return NextResponse.json({ error: "Unable to publish comment." }, { status: 500 });
  }
}
