import { NextResponse } from "next/server";
import { neon } from "@neondatabase/serverless";
import { randomUUID } from "node:crypto";
import { getSessionUser, validEmail } from "@/lib/auth";
import { passkeyOrigin, registrationOptions, saveChallenge } from "@/lib/passkeys";
import { generateRegistrationOptions } from "@simplewebauthn/server";
export const runtime="nodejs";
export async function POST(request:Request){
 try{
  const body=await request.json().catch(()=>({}));
  const current=await getSessionUser();
  if(current){
   const options=await registrationOptions(request,current);
   return NextResponse.json({options,mode:"existing"});
  }
  const name=typeof body.name==="string"?body.name.trim():"";
  const email=typeof body.email==="string"?body.email.trim().toLowerCase():"";
  if(name.length<2||name.length>80||!validEmail(email))return NextResponse.json({error:"Enter your name and a valid email address."},{status:400});
  const sql=neon(process.env.DATABASE_URL!);
  const existing=await sql`SELECT id FROM users WHERE email=${email} LIMIT 1`;
  if(existing.length)return NextResponse.json({error:"An account already uses this email. Sign in to that account once, then add a passkey in Account Security."},{status:409});
  const userId=randomUUID();
  const {rpID,rpName}=passkeyOrigin(request);
  const options=await generateRegistrationOptions({rpName,rpID,userID:Buffer.from(userId),userName:email,userDisplayName:name,attestationType:"none",authenticatorSelection:{residentKey:"required",userVerification:"required",authenticatorAttachment:"platform"}});
  await saveChallenge({pendingUserId:userId,name,email,purpose:"registration",challenge:options.challenge});
  return NextResponse.json({options,mode:"new"});
 }catch(e){return NextResponse.json({error:e instanceof Error?e.message:"Unable to start passkey setup."},{status:500})}
}
