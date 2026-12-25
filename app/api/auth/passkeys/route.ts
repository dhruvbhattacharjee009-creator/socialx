import { NextResponse } from "next/server";
import { neon } from "@neondatabase/serverless";
import { getSessionUser } from "@/lib/auth";
export const runtime="nodejs";
export async function GET(){
 const user=await getSessionUser();if(!user)return NextResponse.json({error:"Sign in required."},{status:401});
 const sql=neon(process.env.DATABASE_URL!);
 const rows=await sql`SELECT id,device_type,backed_up,created_at,last_used_at FROM passkey_credentials WHERE user_id=${user.id} ORDER BY created_at DESC`;
 return NextResponse.json({passkeys:rows});
}
export async function DELETE(request:Request){
 const user=await getSessionUser();if(!user)return NextResponse.json({error:"Sign in required."},{status:401});
 try{
  const {id}=await request.json();if(typeof id!=="string")return NextResponse.json({error:"Invalid passkey."},{status:400});
  const sql=neon(process.env.DATABASE_URL!);
  const rows=await sql`SELECT count(*)::int AS count FROM passkey_credentials WHERE user_id=${user.id}`;
  if(Number((rows[0] as any)?.count)<=1)return NextResponse.json({error:"Keep at least one passkey registered. Add another device before removing this one."},{status:409});
  await sql`DELETE FROM passkey_credentials WHERE id=${id} AND user_id=${user.id}`;
  return NextResponse.json({success:true});
 }catch{return NextResponse.json({error:"Unable to remove passkey."},{status:400})}
}
