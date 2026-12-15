import { createHash } from "node:crypto";
import { neon } from "@neondatabase/serverless";
import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { getSessionUser, verifyPassword } from "@/lib/auth";

export const runtime = "nodejs";

export async function DELETE(request: Request) {
  try {
    const user = await getSessionUser();
    if (!user) return NextResponse.json({ error: "Sign in again to delete your account." }, { status: 401 });

    const body = await request.json().catch(() => ({}));
    const password = typeof body.password === "string" ? body.password : "";
    const confirmation = typeof body.confirmation === "string" ? body.confirmation : "";
    if (confirmation !== "DELETE") {
      return NextResponse.json({ error: "Type DELETE to confirm account removal." }, { status: 400 });
    }
    if (password.length < 10 || password.length > 200) {
      return NextResponse.json({ error: "Enter your current password to continue." }, { status: 400 });
    }

    const sql = neon(process.env.DATABASE_URL!);
    const rows = await sql`SELECT password_hash FROM users WHERE id = ${user.id} LIMIT 1`;
    const stored = rows[0]?.password_hash;
    if (typeof stored !== "string" || !verifyPassword(password, stored)) {
      return NextResponse.json({ error: "The password is incorrect." }, { status: 403 });
    }

    // User-owned records reference users with ON DELETE CASCADE. Delete only
    // the authenticated account; related profile, posts, follows and messages
    // are removed by their foreign-key policies.
    await sql`DELETE FROM users WHERE id = ${user.id}`;
    const jar = await cookies();
    jar.delete("socialx_session");
    return NextResponse.json({ deleted: true });
  } catch {
    return NextResponse.json({ error: "Unable to delete the account right now." }, { status: 500 });
  }
}
