import { neon } from "@neondatabase/serverless";
import { NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth";
export const runtime = "nodejs";
export async function GET(_request: Request, context: { params: Promise<{ id: string }> }) {
  try {
    const user = await getSessionUser();
    if (!user) return NextResponse.json({ error: "Sign in to view viewers." }, { status: 401 });
    const { id } = await context.params;
    const sql = neon(process.env.DATABASE_URL!);
    const owner = await sql`SELECT 1 FROM moments WHERE id=${id}::uuid AND author_id=${user.id} LIMIT 1`;
    if (!owner.length) return NextResponse.json({ error: "Only the author can see this viewer list." }, { status: 403 });
    const viewers = await sql`
      SELECT u.id, u.name, COALESCE(p.username, split_part(u.email,'@',1)) AS username, p.avatar_url, v.viewed_at
      FROM moment_views v JOIN users u ON u.id=v.viewer_id LEFT JOIN profiles p ON p.user_id=u.id
      WHERE v.moment_id=${id}::uuid ORDER BY v.viewed_at DESC LIMIT 200
    `;
    return NextResponse.json({ viewers });
  } catch { return NextResponse.json({ error: "Unable to load viewers." }, { status: 400 }); }
}
