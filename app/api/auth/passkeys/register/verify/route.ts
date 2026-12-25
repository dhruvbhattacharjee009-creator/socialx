import { NextResponse } from "next/server";
import { randomUUID } from "node:crypto";
import { neon } from "@neondatabase/serverless";
import { verifyRegistrationResponse } from "@simplewebauthn/server";
import { getSessionUser, createSession } from "@/lib/auth";
import { clearChallenge, passkeyOrigin, readChallenge } from "@/lib/passkeys";
export const runtime="nodejs";
export async function POST(request:Request){
 try{
  const challenge=await readChallenge("registration");
  if(!challenge)return NextResponse.json({error:"Passkey setup expired. Start again."},{status:400});
  const current=await getSessionUser();
  if(challenge.user_id && current?.id!==challenge.user_id)return NextResponse.json({error:"Your session changed. Sign in and try again."},{status:401});
  if(!challenge.user_id && current)return NextResponse.json({error:"Sign out before creating a separate SOCIALX account."},{status:409});
  const body=await request.json();
  const {origin,rpID}=passkeyOrigin(request);
  const verification=await verifyRegistrationResponse({response:body,expectedChallenge:challenge.challenge,expectedOrigin:origin,expectedRPID:rpID,requireUserVerification:true});
  if(!verification.verified||!verification.registrationInfo)return NextResponse.json({error:"Your device could not verify this passkey."},{status:400});
  const info=verification.registrationInfo;
  const credentialId=info.credential.id;
  const publicKey=Buffer.from(info.credential.publicKey).toString("base64url");
  const transports=Array.isArray(body.response?.transports)?body.response.transports:[];
  const sql=neon(process.env.DATABASE_URL!);
  let user=current;
  if(!challenge.user_id){
   if(!challenge.pending_user_name||!challenge.pending_user_email)return NextResponse.json({error:"Account setup data expired. Start again."},{status:400});
   const inserted=await sql`INSERT INTO users(id,name,email,password_hash) VALUES(${challenge.pending_user_id ?? randomUUID()},${challenge.pending_user_name},${challenge.pending_user_email},NULL) ON CONFLICT(email) DO NOTHING RETURNING id,name,email`;
   if(!inserted.length)return NextResponse.json({error:"That email is already registered. Sign in to the existing account."},{status:409});
   user=inserted[0] as any;
  }
  if(!user)return NextResponse.json({error:"Unable to resolve your SOCIALX account."},{status:400});
  await sql`INSERT INTO passkey_credentials(user_id,credential_id,public_key,counter,transports,device_type,backed_up)
   VALUES(${user.id},${credentialId},${publicKey},${info.credential.counter},${transports.length?transports:info.credential.transports??[]},${info.credentialDeviceType??"unknown"},${Boolean(info.credentialBackedUp)})`;
  await clearChallenge(challenge.id);
  if(!current)await createSession(user.id);
  return NextResponse.json({verified:true,user:{id:user.id,name:user.name,email:user.email}});
 }catch(e){return NextResponse.json({error:e instanceof Error?e.message:"Passkey verification failed."},{status:400})}
}
