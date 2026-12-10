import { NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth";

export const runtime = "nodejs";

export async function GET() {
  try {
    const user = await getSessionUser();
    return NextResponse.json({ user }, { status: user ? 200 : 401 });
  } catch {
    return NextResponse.json({ error: "Unable to check session." }, { status: 500 });
  }
}
