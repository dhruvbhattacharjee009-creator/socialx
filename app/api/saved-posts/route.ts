import { neon } from "@neondatabase/serverless";
import { NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth";
export const runtime = "nodejs";
export async function GET() {
  try {
    const user=await getSessionUser();
    if(!user)return NextResponse.json({error:"Sign in to view saved posts."},{status:401});
    const sql=neon(process.env.DATABASE_URL!);
    await sql`CREATE TABLE IF NOT EXISTS saved_posts (user_id text NOT NULL REFERENCES users(id) ON DELETE CASCADE, post_id uuid NOT NULL REFERENCES posts(id) ON DELETE CASCADE, created_at timestamptz NOT NULL DEFAULT now(), PRIMARY KEY(user_id,post_id))`;
    const rows=await sql`SELECT p.id,p.content,p.media_url,p.media_type,p.created_at,u.name AS author_name,COALESCE(pr.username,split_part(u.email,'@',1)) AS handle,COALESCE(pr.headline,'SOCIALX member') AS headline,(SELECT COUNT(*)::int FROM likes l WHERE l.post_id=p.id) AS likes,(SELECT COUNT(*)::int FROM comments c WHERE c.post_id=p.id) AS comments,true AS saved FROM saved_posts s JOIN posts p ON p.id=s.post_id JOIN users u ON u.id=p.author_id LEFT JOIN profiles pr ON pr.user_id=u.id WHERE s.user_id=${user.id} AND p.visibility='public' AND NOT EXISTS(SELECT 1 FROM user_blocks b WHERE (b.blocker_id=${user.id} AND b.blocked_id=p.author_id) OR (b.blocker_id=p.author_id AND b.blocked_id=${user.id})) ORDER BY s.created_at DESC LIMIT 100`;
    return NextResponse.json({posts:rows});
  } catch { return NextResponse.json({error:"Unable to load saved posts."},{status:500}); }
}
export async function POST(request:Request) {
  try {
    const user=await getSessionUser();
    if(!user)return NextResponse.json({error:"Sign in to save posts."},{status:401});
    const body=await request.json(); const postId=typeof body.postId==="string"?body.postId:"";
    if(!/^[0-9a-f-]{36}$/i.test(postId))return NextResponse.json({error:"Invalid post."},{status:400});
    const sql=neon(process.env.DATABASE_URL!);
    await sql`CREATE TABLE IF NOT EXISTS saved_posts (user_id text NOT NULL REFERENCES users(id) ON DELETE CASCADE, post_id uuid NOT NULL REFERENCES posts(id) ON DELETE CASCADE, created_at timestamptz NOT NULL DEFAULT now(), PRIMARY KEY(user_id,post_id))`;
    const rows=await sql`INSERT INTO saved_posts(user_id,post_id) SELECT ${user.id},p.id FROM posts p WHERE p.id=${postId}::uuid AND p.visibility='public' AND NOT EXISTS(SELECT 1 FROM user_blocks b WHERE (b.blocker_id=${user.id} AND b.blocked_id=p.author_id) OR (b.blocker_id=p.author_id AND b.blocked_id=${user.id})) ON CONFLICT DO NOTHING RETURNING post_id`;
    if(!rows.length)return NextResponse.json({error:"Post unavailable or already saved."},{status:404});
    return NextResponse.json({saved:true});
  } catch { return NextResponse.json({error:"Unable to save this post."},{status:400}); }
}
export async function DELETE(request:Request) {
  try {
    const user=await getSessionUser();
    if(!user)return NextResponse.json({error:"Sign in to update saved posts."},{status:401});
    const body=await request.json(); const postId=typeof body.postId==="string"?body.postId:"";
    if(!/^[0-9a-f-]{36}$/i.test(postId))return NextResponse.json({error:"Invalid post."},{status:400});
    const sql=neon(process.env.DATABASE_URL!);
    await sql`CREATE TABLE IF NOT EXISTS saved_posts (user_id text NOT NULL REFERENCES users(id) ON DELETE CASCADE, post_id uuid NOT NULL REFERENCES posts(id) ON DELETE CASCADE, created_at timestamptz NOT NULL DEFAULT now(), PRIMARY KEY(user_id,post_id))`;
    await sql`DELETE FROM saved_posts WHERE user_id=${user.id} AND post_id=${postId}::uuid`;
    return NextResponse.json({saved:false});
  } catch { return NextResponse.json({error:"Unable to remove saved post."},{status:400}); }
}
