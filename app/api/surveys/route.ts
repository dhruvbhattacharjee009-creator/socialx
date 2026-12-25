import { neon } from "@neondatabase/serverless";
import { NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth";
export const runtime="nodejs";
const slug="socialx-41-feedback";
export async function GET(){
 try{
  const user=await getSessionUser(); if(!user)return NextResponse.json({error:"Sign in to give feedback."},{status:401});
  const sql=neon(process.env.DATABASE_URL!);
  const rows=await sql`SELECT s.id,s.title,s.version,s.closes_at,r.answers,r.updated_at AS responded_at FROM socialx_surveys s LEFT JOIN socialx_survey_responses r ON r.survey_id=s.id AND r.user_id=${user.id} WHERE s.slug=${slug} AND s.is_active=true LIMIT 1`;
  if(!rows.length)return NextResponse.json({survey:null});
  return NextResponse.json({survey:rows[0]});
 }catch{return NextResponse.json({error:"Survey is not available yet. The database migration may not be applied."},{status:503});}
}
export async function POST(request:Request){
 try{
  const user=await getSessionUser(); if(!user)return NextResponse.json({error:"Sign in to submit feedback."},{status:401});
  const body=await request.json(); const answers=body?.answers;
  if(!answers||typeof answers!=="object"||Array.isArray(answers)||JSON.stringify(answers).length>12000)return NextResponse.json({error:"Please check your answers."},{status:400});
  const allowed=["usage","frequency","frustration","voice","group_priorities","group_gap","upload_habit","upload_priorities","identity","first_priority","recommend","anything_else"];
  const clean:Record<string,unknown>={}; for(const key of allowed)if(key in answers){const value=answers[key];if(typeof value==="string")clean[key]=value.slice(0,1200);else if(Array.isArray(value))clean[key]=value.filter((x:unknown)=>typeof x==="string").slice(0,8);else if(typeof value==="number"&&Number.isFinite(value))clean[key]=Math.max(0,Math.min(10,value));}
  const sql=neon(process.env.DATABASE_URL!);
  const rows=await sql`SELECT id FROM socialx_surveys WHERE slug=${slug} AND is_active=true AND (closes_at IS NULL OR closes_at>now()) LIMIT 1`;
  if(!rows.length)return NextResponse.json({error:"This survey has closed."},{status:410});
  await sql`INSERT INTO socialx_survey_responses(survey_id,user_id,answers) VALUES(${rows[0].id},${user.id},${JSON.stringify(clean)}::jsonb) ON CONFLICT(survey_id,user_id) DO UPDATE SET answers=EXCLUDED.answers,updated_at=now()`;
  return NextResponse.json({ok:true});
 }catch{return NextResponse.json({error:"Unable to save your feedback. Please try again."},{status:500});}
}
