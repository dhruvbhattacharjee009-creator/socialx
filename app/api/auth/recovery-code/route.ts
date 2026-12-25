import {createHash,randomBytes} from "node:crypto";
import {neon} from "@neondatabase/serverless";
import {NextResponse} from "next/server";
import {getSessionUser} from "@/lib/auth";
export const runtime="nodejs";
export async function POST(){
 try{
  const user=await getSessionUser();
  if(!user)return NextResponse.json({error:"Sign in before creating a recovery code."},{status:401});
  const code=randomBytes(24).toString("base64url");
  const hash=createHash("sha256").update(code).digest("hex");
  const sql=neon(process.env.DATABASE_URL!);
  await sql`DELETE FROM account_recovery_codes WHERE user_id=${user.id}`;
  await sql`INSERT INTO account_recovery_codes(user_id,code_hash) VALUES(${user.id},${hash})`;
  return NextResponse.json({code});
 }catch{return NextResponse.json({error:"Could not create a recovery code. Apply migration 0009 and try again."},{status:500})}
}
