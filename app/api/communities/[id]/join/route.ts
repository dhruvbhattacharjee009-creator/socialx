import { neon } from "@neondatabase/serverless";
import { NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth";
export const runtime = "nodejs";
export async function POST(_request:Request,context:{params:Promise<{id:string}>}) {
 try {
  const user=await getSessionUser(); if(!user)return NextResponse.json({error:"Sign in to join a Circle."},{status:401});
  const {id}=await context.params; const sql=neon(process.env.DATABASE_URL!);
  const circle=await sql`SELECT id FROM communities WHERE id=${id}::uuid LIMIT 1`;
  if(!circle.length)return NextResponse.json({error:"Circle not found."},{status:404});
  const member=await sql`SELECT role FROM community_members WHERE community_id=${id}::uuid AND user_id=${user.id} LIMIT 1`;
  if(member.length){if(member[0].role==="owner")return NextResponse.json({joined:true,owner:true});await sql`DELETE FROM community_members WHERE community_id=${id}::uuid AND user_id=${user.id}`;return NextResponse.json({joined:false});}
  await sql`INSERT INTO community_members (community_id,user_id,role) VALUES (${id}::uuid,${user.id},'member') ON CONFLICT DO NOTHING`;
  return NextResponse.json({joined:true});
 } catch { return NextResponse.json({error:"Unable to update Circle membership."},{status:400}); }
}
