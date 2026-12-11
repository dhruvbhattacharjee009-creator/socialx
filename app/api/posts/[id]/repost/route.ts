import { neon } from "@neondatabase/serverless";
import { NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth";
export const runtime = "nodejs";
async function ensureTable() {
  const sql=neon(process.env.DATABASE_URL!);
  await sql`CREATE TABLE IF NOT EXISTS post_reposts (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), user_id text NOT NULL REFERENCES users(id) ON DELETE CASCADE, post_id uuid NOT NULL REFERENCES posts(id) ON DELETE CASCADE, note varchar(500), created_at timestamptz NOT NULL DEFAULT now(), UNIQUE(user_id,post_id))`;
  return sql;
}
export async function POST(request:Request,context:{params:Promise<{id:string}>}) {
  try {
    const user=await getSessionUser();
    if(!user)return NextResponse.json({error:"Sign in to repost."},{status:401});
    const {id}=await context.params;
    if(!/^[0-9a-f-]{36}$/i.test(id))return NextResponse.json({error:"Invalid post."},{status:400});
    const body=await request.json().catch(()=>({}));
    const note=typeof body.note==="string"?body.note.trim().slice(0,500):"";
    const sql=await ensureTable();
    const rows=await sql`INSERT INTO post_reposts(user_id,post_id,note) SELECT ${user.id},p.id,${note||null} FROM posts p WHERE p.id=${id}::uuid AND p.visibility='public' AND p.author_id<>${user.id} AND NOT EXISTS(SELECT 1 FROM user_blocks b WHERE (b.blocker_id=${user.id} AND b.blocked_id=p.author_id) OR (b.blocker_id=p.author_id AND b.blocked_id=${user.id})) ON CONFLICT(user_id,post_id) DO UPDATE SET note=EXCLUDED.note RETURNING id`;
    if(!rows.length)return NextResponse.json({error:"Post unavailable or cannot be reposted."},{status:404});
    const count=await sql`SELECT COUNT(*)::int AS count FROM post_reposts WHERE post_id=${id}::uuid`;
    return NextResponse.json({reposted:true,count:count[0].count});
  } catch { return NextResponse.json({error:"Unable to repost this post."},{status:400}); }
}
export async function DELETE(_request:Request,context:{params:Promise<{id:string}>}) {
  try {
    const user=await getSessionUser();
    if(!user)return NextResponse.json({error:"Sign in to remove reposts."},{status:401});
    const {id}=await context.params;
    if(!/^[0-9a-f-]{36}$/i.test(id))return NextResponse.json({error:"Invalid post."},{status:400});
    const sql=await ensureTable();
    await sql`DELETE FROM post_reposts WHERE user_id=${user.id} AND post_id=${id}::uuid`;
    const count=await sql`SELECT COUNT(*)::int AS count FROM post_reposts WHERE post_id=${id}::uuid`;
    return NextResponse.json({reposted:false,count:count[0].count});
  } catch { return NextResponse.json({error:"Unable to remove repost."},{status:400}); }
}
