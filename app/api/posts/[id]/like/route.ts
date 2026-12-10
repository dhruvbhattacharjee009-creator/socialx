import { neon } from "@neondatabase/serverless";
import { NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth";

export const runtime = "nodejs";

export async function POST(_request: Request, context: { params: Promise<{ id: string }> }) {
  try {
    const user = await getSessionUser();
    if (!user) return NextResponse.json({ error: "Sign in to appreciate posts." }, { status: 401 });
    const { id } = await context.params;
    const sql = neon(process.env.DATABASE_URL!);
    const rows = await sql`
      WITH removed AS (
        DELETE FROM likes WHERE user_id = ${user.id} AND post_id = ${id}::uuid RETURNING post_id
      ), added AS (
        INSERT INTO likes (user_id, post_id)
        SELECT ${user.id}, ${id}::uuid WHERE NOT EXISTS (SELECT 1 FROM removed)
        ON CONFLICT DO NOTHING RETURNING post_id
      )
      SELECT EXISTS (SELECT 1 FROM added) AS liked,
        (SELECT COUNT(*)::int FROM likes WHERE post_id = ${id}::uuid) AS likes
    `;
    if (!rows.length) return NextResponse.json({ error: "Post not found." }, { status: 404 });
    if (rows[0].liked) {
      const owner = await sql`SELECT author_id FROM posts WHERE id = ${id}::uuid LIMIT 1`;
      if (owner[0]?.author_id && owner[0].author_id !== user.id) {
        await sql`INSERT INTO notifications (recipient_id, actor_id, type, entity_id) VALUES (${owner[0].author_id}, ${user.id}, 'like', ${id}::uuid)`;
      }
    }
    return NextResponse.json(rows[0]);
  } catch {
    return NextResponse.json({ error: "Unable to update appreciation." }, { status: 400 });
  }
}
