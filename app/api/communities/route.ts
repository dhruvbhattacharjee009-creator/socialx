import { neon } from "@neondatabase/serverless";
import { NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth";
export const runtime = "nodejs";
export async function GET() {
 try {
  const user=await getSessionUser(); const sql=neon(process.env.DATABASE_URL!);
  const rows=await sql`SELECT c.id,c.name,c.slug,c.description,c.created_at,u.name AS creator_name,
   (SELECT COUNT(*)::int FROM community_members cm WHERE cm.community_id=c.id) AS member_count,
   EXISTS(SELECT 1 FROM community_members mine WHERE mine.community_id=c.id AND mine.user_id=${user?.id ?? ""}) AS is_member
   FROM communities c JOIN users u ON u.id=c.created_by ORDER BY member_count DESC,c.created_at DESC LIMIT 50`;
  return NextResponse.json({communities:rows});
 } catch { return NextResponse.json({error:"Unable to load communities."},{status:500}); }
}
export async function POST(request:Request) {
 try {
  const user=await getSessionUser(); if(!user)return NextResponse.json({error:"Sign in to create a Circle."},{status:401});
  const body=await request.json(); const name=typeof body.name==="string"?body.name.trim():"";
  const description=typeof body.description==="string"?body.description.trim().slice(0,400):"";
  if(name.length<3||name.length>60)return NextResponse.json({error:"Circle names must be 3–60 characters."},{status:400});
  const base=name.toLowerCase().replace(/[^a-z0-9]+/g,"-").replace(/^-|-$/g,"").slice(0,40)||"circle";
  const slug=base+"-"+Date.now().toString(36);
  const sql=neon(process.env.DATABASE_URL!);
  const rows=await sql`INSERT INTO communities (name,slug,description,created_by) VALUES (${name},${slug},${description||null},${user.id}) RETURNING id,name,slug,description,created_at`;
  await sql`INSERT INTO community_members (community_id,user_id,role) VALUES (${rows[0].id}::uuid,${user.id},'owner')`;
  return NextResponse.json({community:rows[0]},{status:201});
 } catch { return NextResponse.json({error:"Unable to create Circle."},{status:500}); }
}
