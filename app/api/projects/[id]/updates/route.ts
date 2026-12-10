import { neon } from "@neondatabase/serverless";
import { NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth";

export const runtime = "nodejs";

export async function GET(_request: Request, context: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await context.params;
    const sql = neon(process.env.DATABASE_URL!);
    const rows = await sql`
      SELECT pu.id, pu.content, pu.milestone, pu.created_at, u.name AS author_name,
        COALESCE(pr.username, split_part(u.email, '@', 1)) AS handle
      FROM project_updates pu JOIN users u ON u.id = pu.author_id
      LEFT JOIN profiles pr ON pr.user_id = u.id
      WHERE pu.project_id = ${id}::uuid ORDER BY pu.created_at DESC LIMIT 30
    `;
    return NextResponse.json({ updates: rows });
  } catch {
    return NextResponse.json({ error: "Unable to load project updates." }, { status: 400 });
  }
}

export async function POST(request: Request, context: { params: Promise<{ id: string }> }) {
  try {
    const user = await getSessionUser();
    if (!user) return NextResponse.json({ error: "Sign in to post an update." }, { status: 401 });
    const { id } = await context.params;
    const body = await request.json();
    const content = typeof body.content === "string" ? body.content.trim() : "";
    const milestone = typeof body.milestone === "string" ? body.milestone.trim().slice(0, 100) : "";
    if (!content || content.length > 1000) return NextResponse.json({ error: "Updates must be 1–1,000 characters." }, { status: 400 });
    const sql = neon(process.env.DATABASE_URL!);
    const owned = await sql`SELECT id FROM projects WHERE id = ${id}::uuid AND owner_id = ${user.id} LIMIT 1`;
    if (!owned.length) return NextResponse.json({ error: "Only the project owner can publish progress updates." }, { status: 403 });
    const rows = await sql`
      INSERT INTO project_updates (project_id, author_id, content, milestone)
      VALUES (${id}::uuid, ${user.id}, ${content}, ${milestone || null})
      RETURNING id, content, milestone, created_at
    `;
    await sql`UPDATE projects SET updated_at = now() WHERE id = ${id}::uuid`;
    return NextResponse.json({ update: rows[0] }, { status: 201 });
  } catch {
    return NextResponse.json({ error: "Unable to publish progress." }, { status: 400 });
  }
}
