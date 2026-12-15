import { neon } from "@neondatabase/serverless";
import { NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth";

export const runtime = "nodejs";

export async function GET() {
  try {
    const user = await getSessionUser();
    if (!user) return NextResponse.json({ error: "Sign in to view your profile." }, { status: 401 });
    const sql = neon(process.env.DATABASE_URL!);
    await sql`
      INSERT INTO profiles (user_id, username, is_discoverable)
      VALUES (${user.id}, 'member_' || left(replace(${user.id}, '-', ''), 17), true)
      ON CONFLICT (user_id) DO NOTHING
    `;
    const rows = await sql`
      SELECT username, headline, bio, college, course, graduation_year, avatar_url, cover_url, website_url, is_discoverable
      FROM profiles WHERE user_id = ${user.id} LIMIT 1
    `;
    return NextResponse.json({ profile: rows[0] ?? null, user });
  } catch {
    return NextResponse.json({ error: "Unable to load profile." }, { status: 500 });
  }
}

export async function PUT(request: Request) {
  try {
    const user = await getSessionUser();
    if (!user) return NextResponse.json({ error: "Sign in to edit your profile." }, { status: 401 });
    const body = await request.json();
    const username = typeof body.username === "string" ? body.username.trim().toLowerCase().replace(/^@/, "") : "";
    const headline = typeof body.headline === "string" ? body.headline.trim().slice(0, 100) : "";
    const bio = typeof body.bio === "string" ? body.bio.trim().slice(0, 500) : "";
    const college = typeof body.college === "string" ? body.college.trim().slice(0, 120) : "";
    const course = typeof body.course === "string" ? body.course.trim().slice(0, 100) : "";
    const graduationYear = typeof body.graduationYear === "string" ? body.graduationYear.trim().slice(0, 12) : "";
    const websiteUrl = typeof body.websiteUrl === "string" ? body.websiteUrl.trim().slice(0, 300) : "";
    const avatarUrl = typeof body.avatarUrl === "string" ? body.avatarUrl.trim().slice(0, 500) : "";
    const coverUrl = typeof body.coverUrl === "string" ? body.coverUrl.trim().slice(0, 500) : "";
    const discoverable = body.isDiscoverable !== false;
    if (!/^[a-z0-9_]{3,24}$/.test(username)) {
      return NextResponse.json({ error: "Username must be 3–24 characters: letters, numbers or underscores." }, { status: 400 });
    }
    if ([websiteUrl, avatarUrl, coverUrl].some(url => url && !/^https:\/\//i.test(url))) {
      return NextResponse.json({ error: "Website, avatar and cover links must start with https://." }, { status: 400 });
    }
    const sql = neon(process.env.DATABASE_URL!);
    const rows = await sql`
      INSERT INTO profiles (user_id, username, headline, bio, college, course, graduation_year, avatar_url, cover_url, website_url, is_discoverable, updated_at)
      VALUES (${user.id}, ${username}, ${headline || null}, ${bio || null}, ${college || null}, ${course || null}, ${graduationYear || null}, ${avatarUrl || null}, ${coverUrl || null}, ${websiteUrl || null}, ${discoverable}, now())
      ON CONFLICT (user_id) DO UPDATE SET
        username = EXCLUDED.username, headline = EXCLUDED.headline, bio = EXCLUDED.bio,
        college = EXCLUDED.college, course = EXCLUDED.course,
        graduation_year = EXCLUDED.graduation_year, avatar_url = EXCLUDED.avatar_url, cover_url = EXCLUDED.cover_url, website_url = EXCLUDED.website_url,
        is_discoverable = EXCLUDED.is_discoverable, updated_at = now()
      RETURNING username, headline, bio, college, course, graduation_year, avatar_url, cover_url, website_url, is_discoverable
    `;
    return NextResponse.json({ profile: rows[0] });
  } catch (error) {
    const message = error instanceof Error && error.message.toLowerCase().includes("unique")
      ? "That username is already taken."
      : "Unable to save profile.";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
