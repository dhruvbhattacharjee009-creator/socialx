import {createHash} from "node:crypto";
import {neon} from "@neondatabase/serverless";
import {NextResponse} from "next/server";
import {hashPassword,validEmail} from "@/lib/auth";
export const runtime="nodejs";
export async function POST(request:Request){
 try{
  const body=await request.json();
  const email=typeof body.email==="string"?body.email.trim().toLowerCase():"";
  const code=typeof body.code==="string"?body.code.trim():"";
  const password=typeof body.password==="string"?body.password:"";
  if(!validEmail(email)||code.length<25||password.length<10||password.length>200)
   return NextResponse.json({error:"Enter your account email, recovery code and a password of at least 10 characters."},{status:400});
  const sql=neon(process.env.DATABASE_URL!);
  const codeHash=createHash("sha256").update(code).digest("hex");
  const rows=await sql`WITH claimed AS (DELETE FROM account_recovery_codes c USING users u WHERE c.user_id=u.id AND u.email=${email} AND c.code_hash=${codeHash} RETURNING c.user_id), changed AS (UPDATE users SET password_hash=${hashPassword(password)},updated_at=now() FROM claimed WHERE users.id=claimed.user_id RETURNING users.id) SELECT id FROM changed`;
  if(!rows.length)return NextResponse.json({error:"The recovery details are invalid or the code has already been used."},{status:400});
  await sql`DELETE FROM sessions WHERE user_id=${rows[0].id}`;
  await sql`DELETE FROM password_reset_tokens WHERE user_id=${rows[0].id}`;
  return NextResponse.json({success:true});
 }catch{return NextResponse.json({error:"Unable to recover this account right now."},{status:500})}
}
