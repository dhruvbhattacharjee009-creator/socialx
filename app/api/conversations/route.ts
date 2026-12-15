import { neon } from "@neondatabase/serverless";
import { NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth";
export const runtime = "nodejs";
export async function GET() {
  try {
    const user = await getSessionUser();
    if (!user) return NextResponse.json({ error: "Sign in to view messages." }, { status: 401 });
    const sql = neon(process.env.DATABASE_URL!);
    await sql`CREATE TABLE IF NOT EXISTS conversation_member_nicknames (owner_user_id text NOT NULL REFERENCES users(id) ON DELETE CASCADE, conversation_id uuid NOT NULL REFERENCES conversations(id) ON DELETE CASCADE, member_user_id text NOT NULL REFERENCES users(id) ON DELETE CASCADE, nickname varchar(40) NOT NULL, created_at timestamptz NOT NULL DEFAULT now(), updated_at timestamptz NOT NULL DEFAULT now(), PRIMARY KEY (owner_user_id, conversation_id, member_user_id))`;
    const rows = await sql`
      SELECT c.id, c.type, c.title, c.updated_at,
        (SELECT m.content FROM messages m WHERE m.conversation_id=c.id AND m.expires_at > now() ORDER BY m.created_at DESC LIMIT 1) AS last_message,
        (SELECT m.created_at FROM messages m WHERE m.conversation_id=c.id ORDER BY m.created_at DESC LIMIT 1) AS last_message_at,
        (SELECT json_agg(json_build_object('id',u.id,'name',u.name,'username',p.username,'avatar_url',p.avatar_url,'nickname',(SELECT n.nickname FROM conversation_member_nicknames n WHERE n.owner_user_id=${user.id} AND n.conversation_id=c.id AND n.member_user_id=u.id LIMIT 1)))
          FROM conversation_members cm JOIN users u ON u.id=cm.user_id
          LEFT JOIN profiles p ON p.user_id=u.id
          WHERE cm.conversation_id=c.id AND cm.user_id <> ${user.id}) AS participants
      FROM conversations c JOIN conversation_members mine ON mine.conversation_id=c.id AND mine.user_id=${user.id}
      ORDER BY c.updated_at DESC LIMIT 50
    `;
    return NextResponse.json({ conversations: rows });
  } catch { return NextResponse.json({ error: "Unable to load conversations." }, { status: 500 }); }
}
export async function POST(request: Request) {
  try {
    const user = await getSessionUser();
    if (!user) return NextResponse.json({ error: "Sign in to start a conversation." }, { status: 401 });
    const body = await request.json();
    const type = body.type === "group" ? "group" : "direct";
    const title = typeof body.title === "string" ? body.title.trim().slice(0, 80) : "";
    const targetIds = Array.isArray(body.memberIds) ? [...new Set(body.memberIds.filter((x: unknown) => typeof x === "string" && x !== user.id))].slice(0, 20) : [];
    if (type === "direct" && targetIds.length !== 1) return NextResponse.json({ error: "Choose one member to message." }, { status: 400 });
    if (type === "group" && (targetIds.length < 1 || !title)) return NextResponse.json({ error: "A group needs a name and at least one other member." }, { status: 400 });
    const sql = neon(process.env.DATABASE_URL!);
    const found = await sql`SELECT id FROM users WHERE id = ANY(${targetIds}::text[])`;
    if (found.length !== targetIds.length) return NextResponse.json({ error: "One or more members could not be found." }, { status: 404 });
    if (type === "direct") {
      const blocked = await sql`SELECT 1 FROM user_blocks WHERE (blocker_id=${user.id} AND blocked_id=${targetIds[0]}) OR (blocker_id=${targetIds[0]} AND blocked_id=${user.id}) LIMIT 1`;
      if (blocked.length) return NextResponse.json({ error: "You cannot message this member." }, { status: 403 });
      const existing = await sql`
        SELECT c.id FROM conversations c
        JOIN conversation_members a ON a.conversation_id=c.id AND a.user_id=${user.id}
        JOIN conversation_members b ON b.conversation_id=c.id AND b.user_id=${targetIds[0]}
        WHERE c.type='direct'
        LIMIT 1
      `;
      if (existing.length) return NextResponse.json({ conversationId: existing[0].id, existing: true });
    }
    const created = await sql`INSERT INTO conversations (type,title,created_by) VALUES (${type},${type === "group" ? title : null},${user.id}) RETURNING id`;
    const conversationId = created[0].id;
    await sql`INSERT INTO conversation_members (conversation_id,user_id) VALUES (${conversationId}::uuid,${user.id}),(${conversationId}::uuid,${targetIds[0]})`;
    for (const memberId of targetIds.slice(1)) await sql`INSERT INTO conversation_members (conversation_id,user_id) VALUES (${conversationId}::uuid,${memberId})`;
    return NextResponse.json({ conversationId, existing: false }, { status: 201 });
  } catch { return NextResponse.json({ error: "Unable to start conversation." }, { status: 500 }); }
}
