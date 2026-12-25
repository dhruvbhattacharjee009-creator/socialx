import { NextResponse } from "next/server";
import { neon } from "@neondatabase/serverless";
import { verifyAuthenticationResponse } from "@simplewebauthn/server";
import { createSession } from "@/lib/auth";
import { clearChallenge, passkeyOrigin, readChallenge } from "@/lib/passkeys";
export const runtime="nodejs";
export async function POST(request:Request){
 try{
  const challenge=await readChallenge("authentication");
  if(!challenge)return NextResponse.json({error:"Passkey sign-in expired. Try again."},{status:400});
  const body=await request.json();
  if(typeof body.id!=="string")return NextResponse.json({error:"Invalid passkey response."},{status:400});
  const sql=neon(process.env.DATABASE_URL!);
  const rows=await sql`SELECT p.id,p.user_id,p.credential_id,p.public_key,p.counter,p.transports,u.id AS account_id,u.name,u.email
   FROM passkey_credentials p JOIN users u ON u.id=p.user_id WHERE p.credential_id=${body.id} LIMIT 1`;
  const row=rows[0] as any;
  if(!row)return NextResponse.json({error:"No SOCIALX account is linked to this passkey."},{status:401});
  const {origin,rpID}=passkeyOrigin(request);
  const verification=await verifyAuthenticationResponse({response:body,expectedChallenge:challenge.challenge,expectedOrigin:origin,expectedRPID:rpID,requireUserVerification:true,credential:{id:row.credential_id,publicKey:Buffer.from(row.public_key,"base64url"),counter:Number(row.counter),transports:row.transports}});
  if(!verification.verified)return NextResponse.json({error:"Passkey verification failed."},{status:401});
  await sql`UPDATE passkey_credentials SET counter=${verification.authenticationInfo.newCounter},last_used_at=now() WHERE id=${row.id}`;
  await clearChallenge(challenge.id);
  await createSession(row.account_id);
  return NextResponse.json({verified:true,user:{id:row.account_id,name:row.name,email:row.email}});
 }catch(e){return NextResponse.json({error:e instanceof Error?e.message:"Unable to verify this passkey."},{status:400})}
}
