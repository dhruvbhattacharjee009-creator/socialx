import { neon } from "@neondatabase/serverless";
import { NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth";
export const runtime = "nodejs";
export async function GET(_request: Request, context: { params: Promise<{ id: string }> }) {
  try {
    const user = await getSessionUser();
    if (!user) return NextResponse.json({ error: "Sign in to view messages." }, { status: 401 });
    const { id } = await context.params;
    const sql = neon(process.env.DATABASE_URL!);
    const membership = await sql`SELECT 1 FROM conversation_members WHERE conversation_id=${id}::uuid AND user_id=${user.id} LIMIT 1`;
    if (!membership.length) return NextResponse.json({ error: "Conversation not found." }, { status: 404 });
    const blocked = await sql`SELECT 1 FROM conversations c JOIN conversation_members other ON other.conversation_id=c.id AND other.user_id<>${user.id} JOIN user_blocks b ON (b.blocker_id=${user.id} AND b.blocked_id=other.user_id) OR (b.blocker_id=other.user_id AND b.blocked_id=${user.id}) WHERE c.id=${id}::uuid AND c.type='direct' LIMIT 1`;
    if (blocked.length) return NextResponse.json({ error: "Messaging is unavailable for this conversation." }, { status: 403 });
    await sql`DELETE FROM messages WHERE conversation_id=${id}::uuid AND expires_at <= now()`;
    await sql`UPDATE conversation_members SET last_read_at=now() WHERE conversation_id=${id}::uuid AND user_id=${user.id}`;
    const rows = await sql`
      SELECT m.id,m.content,m.created_at,m.expires_at,m.sender_id,u.name AS sender_name,p.avatar_url AS sender_avatar_url,
        COALESCE(p.username,split_part(u.email,'@',1)) AS sender_handle,
        CASE WHEN m.sender_id=${user.id} THEN EXISTS (
          SELECT 1 FROM conversation_members cm JOIN users reader ON reader.id=cm.user_id
          WHERE cm.conversation_id=m.conversation_id AND cm.user_id<>m.sender_id
            AND cm.last_read_at >= m.created_at AND reader.read_receipts_enabled=true
        ) ELSE false END AS seen
      FROM messages m JOIN users u ON u.id=m.sender_id
      LEFT JOIN profiles p ON p.user_id=u.id
      WHERE m.conversation_id=${id}::uuid AND m.expires_at > now()
      ORDER BY m.created_at ASC LIMIT 200
    `;
    return NextResponse.json({ messages: rows });
  } catch { return NextResponse.json({ error: "Unable to load messages." }, { status: 400 }); }
}
export async function POST(request: Request, context: { params: Promise<{ id: string }> }) {
  try {
    const user = await getSessionUser();
    if (!user) return NextResponse.json({ error: "Sign in to send messages." }, { status: 401 });
    const { id } = await context.params;
    const body = await request.json();
    const content = typeof body.content === "string" ? body.content.trim() : "";
    if (!content || content.length > 4000) return NextResponse.json({ error: "Messages must be 1–4,000 characters." }, { status: 400 });
    const sql = neon(process.env.DATABASE_URL!);
    const membership = await sql`SELECT 1 FROM conversation_members WHERE conversation_id=${id}::uuid AND user_id=${user.id} LIMIT 1`;
    if (!membership.length) return NextResponse.json({ error: "Conversation not found." }, { status: 404 });
    const blocked = await sql`SELECT 1 FROM conversations c JOIN conversation_members other ON other.conversation_id=c.id AND other.user_id<>${user.id} JOIN user_blocks b ON (b.blocker_id=${user.id} AND b.blocked_id=other.user_id) OR (b.blocker_id=other.user_id AND b.blocked_id=${user.id}) WHERE c.id=${id}::uuid AND c.type='direct' LIMIT 1`;
    if (blocked.length) return NextResponse.json({ error: "Messaging is unavailable for this conversation." }, { status: 403 });
    const rows = await sql`INSERT INTO messages (conversation_id,sender_id,content) VALUES (${id}::uuid,${user.id},${content}) RETURNING id,content,created_at,expires_at,sender_id`;
    await sql`UPDATE conversations SET updated_at=now() WHERE id=${id}::uuid`;
    const recipients = await sql`SELECT user_id FROM conversation_members WHERE conversation_id=${id}::uuid AND user_id<>${user.id}`;
    for (const recipient of recipients) await sql`INSERT INTO notifications (recipient_id,actor_id,type,entity_id) VALUES (${recipient.user_id},${user.id},'message',${id}::uuid)`;
    return NextResponse.json({ message: rows[0] }, { status: 201 });
  } catch { return NextResponse.json({ error: "Unable to send message." }, { status: 400 }); }
}