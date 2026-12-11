import { neon } from "@neondatabase/serverless";
import { NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth";
export const runtime = "nodejs";
export async function GET(request: Request) {
  try {
    const sql = neon(process.env.DATABASE_URL!);
    await sql`CREATE TABLE IF NOT EXISTS post_reposts (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), user_id text NOT NULL REFERENCES users(id) ON DELETE CASCADE, post_id uuid NOT NULL REFERENCES posts(id) ON DELETE CASCADE, note varchar(500), created_at timestamptz NOT NULL DEFAULT now(), UNIQUE(user_id, post_id))`;
    await sql`CREATE TABLE IF NOT EXISTS saved_posts (user_id text NOT NULL REFERENCES users(id) ON DELETE CASCADE, post_id uuid NOT NULL REFERENCES posts(id) ON DELETE CASCADE, created_at timestamptz NOT NULL DEFAULT now(), PRIMARY KEY(user_id, post_id))`;
    const user = await getSessionUser();
    const feedMode = new URL(request.url).searchParams.get("feed") === "following" ? "following" : "discover";
    const rows = await sql`
      WITH feed_items AS (
        SELECT p.id AS post_id, p.created_at AS feed_created_at, NULL::text AS reposted_by, NULL::text AS reposted_by_name, NULL::text AS repost_note, ('post:' || p.id::text) AS feed_item_id
        FROM posts p WHERE p.visibility='public' AND (${feedMode}<>'following' OR (${user?.id??null}::text IS NOT NULL AND (p.author_id=${user?.id??null} OR EXISTS(SELECT 1 FROM follows f WHERE f.follower_id=${user?.id??null} AND f.following_id=p.author_id))))
        UNION ALL
        SELECT p.id, rp.created_at, rp.user_id, ru.name, rp.note, ('repost:' || rp.id::text)
        FROM post_reposts rp JOIN posts p ON p.id=rp.post_id JOIN users ru ON ru.id=rp.user_id
        WHERE p.visibility='public' AND (${feedMode}<>'following' OR (${user?.id??null}::text IS NOT NULL AND (rp.user_id=${user?.id??null} OR p.author_id=${user?.id??null} OR EXISTS(SELECT 1 FROM follows f WHERE f.follower_id=${user?.id??null} AND (f.following_id=rp.user_id OR f.following_id=p.author_id)))))
      )
      SELECT p.id, fi.feed_item_id, p.content, p.media_url, p.media_type, fi.feed_created_at AS created_at,
        fi.reposted_by, fi.reposted_by_name, fi.repost_note, u.id AS author_id, u.name AS author_name,
        COALESCE(pr.username,split_part(u.email,'@',1)) AS handle, COALESCE(pr.headline,'SOCIALX member') AS headline,
        (SELECT COUNT(*)::int FROM likes l WHERE l.post_id=p.id) AS likes,
        (SELECT COUNT(*)::int FROM comments c WHERE c.post_id=p.id) AS comments,
        (SELECT COUNT(*)::int FROM post_reposts rc WHERE rc.post_id=p.id) AS repost_count,
        CASE WHEN ${user?.id??null}::text IS NULL THEN false ELSE EXISTS(SELECT 1 FROM likes mine WHERE mine.post_id=p.id AND mine.user_id=${user?.id??null}) END AS liked,
        CASE WHEN ${user?.id??null}::text IS NULL THEN false ELSE EXISTS(SELECT 1 FROM saved_posts sp WHERE sp.post_id=p.id AND sp.user_id=${user?.id??null}) END AS saved,
        CASE WHEN ${user?.id??null}::text IS NULL THEN false ELSE EXISTS(SELECT 1 FROM post_reposts mine WHERE mine.post_id=p.id AND mine.user_id=${user?.id??null}) END AS reposted
      FROM feed_items fi JOIN posts p ON p.id=fi.post_id JOIN users u ON u.id=p.author_id LEFT JOIN profiles pr ON pr.user_id=u.id
      WHERE (${user?.id??null}::text IS NULL OR (
        NOT EXISTS(SELECT 1 FROM user_blocks b WHERE (b.blocker_id=${user?.id??null} AND b.blocked_id=p.author_id) OR (b.blocker_id=p.author_id AND b.blocked_id=${user?.id??null}))
        AND (fi.reposted_by IS NULL OR NOT EXISTS(SELECT 1 FROM user_blocks b WHERE (b.blocker_id=${user?.id??null} AND b.blocked_id=fi.reposted_by) OR (b.blocker_id=fi.reposted_by AND b.blocked_id=${user?.id??null}))
      ))
      ORDER BY fi.feed_created_at DESC LIMIT 60
    `;
    return NextResponse.json({posts:rows});
  } catch { return NextResponse.json({error:"Unable to load the feed."},{status:500}); }
}
export async function POST(request: Request) {
  try {
    const user=await getSessionUser();
    if(!user)return NextResponse.json({error:"Sign in to publish a post."},{status:401});
    const body=await request.json();
    const content=typeof body.content==="string"?body.content.trim():"";
    const mediaUrl=typeof body.mediaUrl==="string"?body.mediaUrl.trim():"";
    const mediaType=body.mediaType==="video"?"video":body.mediaType==="image"?"image":null;
    if((!content&&!mediaUrl)||content.length>5000)return NextResponse.json({error:"Add text or media. Post text must be under 5,000 characters."},{status:400});
    if(mediaUrl&&(!/^https:\/\//i.test(mediaUrl)||mediaUrl.length>2000||!mediaType))return NextResponse.json({error:"Use a valid HTTPS image or video URL."},{status:400});
    const sql=neon(process.env.DATABASE_URL!);
    const rows=await sql`INSERT INTO posts (author_id,content,media_url,media_type,visibility) VALUES (${user.id},${content},${mediaUrl||null},${mediaUrl?mediaType:null},'public') RETURNING id,content,media_url,media_type,created_at`;
    return NextResponse.json({post:rows[0]},{status:201});
  } catch { return NextResponse.json({error:"Unable to publish your post."},{status:500}); }
}
