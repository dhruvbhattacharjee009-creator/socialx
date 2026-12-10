import { neon } from "@neondatabase/serverless";
import { NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth";

export const runtime = "nodejs";

export async function GET() {
  try {
    const user = await getSessionUser();
    const sql = neon(process.env.DATABASE_URL!);
    const rows = await sql`
      SELECT p.id, p.title, p.summary, p.category, p.status, p.looking_for, p.created_at,
        u.name AS owner_name, COALESCE(pr.username, split_part(u.email, '@', 1)) AS owner_handle,
        p.owner_id = ${user?.id ?? null} AS is_owner,
        (SELECT COUNT(*)::int FROM project_updates pu WHERE pu.project_id = p.id) AS update_count
      FROM projects p JOIN users u ON u.id = p.owner_id
      LEFT JOIN profiles pr ON pr.user_id = u.id
      ORDER BY p.updated_at DESC LIMIT 30
    `;
    return NextResponse.json({ projects: rows });
  } catch {
    return NextResponse.json({ error: "Unable to load projects." }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const user = await getSessionUser();
    if (!user) return NextResponse.json({ error: "Sign in to launch a project." }, { status: 401 });
    const body = await request.json();
    const title = typeof body.title === "string" ? body.title.trim() : "";
    const summary = typeof body.summary === "string" ? body.summary.trim() : "";
    const category = typeof body.category === "string" ? body.category.trim().slice(0, 40) : "Other";
    const lookingFor = typeof body.lookingFor === "string" ? body.lookingFor.trim().slice(0, 160) : "";
    if (title.length < 3 || title.length > 100 || summary.length < 12 || summary.length > 500) {
      return NextResponse.json({ error: "Add a 3–100 character title and a 12–500 character summary." }, { status: 400 });
    }
    const sql = neon(process.env.DATABASE_URL!);
    const rows = await sql`
      INSERT INTO projects (owner_id, title, summary, category, looking_for)
      VALUES (${user.id}, ${title}, ${summary}, ${category || "Other"}, ${lookingFor || null})
      RETURNING id, title, summary, category, status, looking_for, created_at
    `;
    return NextResponse.json({ project: rows[0] }, { status: 201 });
  } catch {
    return NextResponse.json({ error: "Unable to launch your project." }, { status: 500 });
  }
}
