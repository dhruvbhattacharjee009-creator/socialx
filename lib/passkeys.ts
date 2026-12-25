import { randomBytes } from "node:crypto";
import { cookies } from "next/headers";
import { neon } from "@neondatabase/serverless";
import { generateAuthenticationOptions, generateRegistrationOptions } from "@simplewebauthn/server";
import type { AuthenticatorTransportFuture } from "@simplewebauthn/server";

const CHALLENGE_COOKIE = "sx_passkey_challenge";
const COOKIE_PATH = "/api/auth/passkeys";
export function passkeyOrigin(request: Request) {
  // Use the exact host serving the request. This keeps WebAuthn origin checks
  // correct on both the Vercel preview URL and a configured production domain.
  const requestOrigin = new URL(request.url).origin;
  const configured = process.env.NEXT_PUBLIC_APP_URL;
  const origin = configured ? new URL(configured).origin : requestOrigin;
  if (origin !== requestOrigin) throw new Error("Open SOCIALX using its canonical website address before setting up a passkey.");
  const parsed = new URL(origin);
  if (parsed.protocol !== "https:" && parsed.hostname !== "localhost") throw new Error("Passkeys require HTTPS.");
  return { origin: parsed.origin, rpID: parsed.hostname, rpName: "SOCIALX" };
}
export async function saveChallenge(input: {
  userId?: string | null; pendingUserId?: string | null; name?: string | null; email?: string | null;
  purpose: "registration" | "authentication"; challenge: string;
}) {
  const id = randomBytes(32).toString("base64url");
  const sql = neon(process.env.DATABASE_URL!);
  await sql`DELETE FROM passkey_challenges WHERE expires_at < now()`;
  await sql`INSERT INTO passkey_challenges(id,user_id,pending_user_id,pending_user_name,pending_user_email,purpose,challenge,expires_at)
    VALUES(${id},${input.userId ?? null},${input.pendingUserId ?? null},${input.name ?? null},${input.email ?? null},${input.purpose},${input.challenge},now()+interval '5 minutes')`;
  const jar = await cookies();
  jar.set(CHALLENGE_COOKIE,id,{httpOnly:true,secure:process.env.NODE_ENV==="production",sameSite:"strict",path:COOKIE_PATH,maxAge:300});
  return id;
}
export async function readChallenge(purpose: "registration" | "authentication") {
  const jar = await cookies();
  const id = jar.get(CHALLENGE_COOKIE)?.value;
  if (!id) return null;
  const sql = neon(process.env.DATABASE_URL!);
  const rows = await sql`SELECT id,user_id,pending_user_id,pending_user_name,pending_user_email,purpose,challenge
    FROM passkey_challenges WHERE id=${id} AND purpose=${purpose} AND expires_at>now() LIMIT 1`;
  return rows[0] as {id:string;user_id:string|null;pending_user_id:string|null;pending_user_name:string|null;pending_user_email:string|null;purpose:string;challenge:string}|undefined ?? null;
}
export async function clearChallenge(id?: string) {
  const sql = neon(process.env.DATABASE_URL!);
  if (id) await sql`DELETE FROM passkey_challenges WHERE id=${id}`;
  const jar = await cookies();
  jar.set(CHALLENGE_COOKIE,"",{httpOnly:true,secure:process.env.NODE_ENV==="production",sameSite:"strict",path:COOKIE_PATH,maxAge:0});
}
export async function registrationOptions(request: Request, user: {id:string;name:string;email:string}) {
  const {rpID,rpName}=passkeyOrigin(request);
  const sql=neon(process.env.DATABASE_URL!);
  const rows=await sql`SELECT credential_id,transports FROM passkey_credentials WHERE user_id=${user.id}`;
  const options=await generateRegistrationOptions({
    rpName,rpID,userID:Buffer.from(user.id),userName:user.email,userDisplayName:user.name,
    attestationType:"none",authenticatorSelection:{residentKey:"required",userVerification:"required",authenticatorAttachment:"platform"},
    excludeCredentials:rows.map((r:any)=>({id:r.credential_id,transports:r.transports as AuthenticatorTransportFuture[]})),
  });
  await saveChallenge({userId:user.id,purpose:"registration",challenge:options.challenge});
  return options;
}
export async function authenticationOptions(request: Request) {
  const {rpID}=passkeyOrigin(request);
  const options=await generateAuthenticationOptions({rpID,userVerification:"required"});
  await saveChallenge({purpose:"authentication",challenge:options.challenge});
  return options;
}
