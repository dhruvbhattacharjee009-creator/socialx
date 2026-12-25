import { NextResponse } from "next/server";
import { authenticationOptions } from "@/lib/passkeys";
export const runtime="nodejs";
export async function POST(request:Request){
 try{return NextResponse.json({options:await authenticationOptions(request)})}
 catch(e){return NextResponse.json({error:e instanceof Error?e.message:"Unable to start passkey sign-in."},{status:500})}
}
