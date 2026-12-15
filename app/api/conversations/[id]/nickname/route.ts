import { neon } from "@neondatabase/serverless";
import { NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth";

export const runtime = "nodejs";
type Context = { params: Promise<{ id: string }> };

async function ensureTable(sql: ReturnType<typeof neon>) {
  await sql`
    CREATE TABLE IF NOT EXISTS conversation_member_nicknames (
      owner_user_id text NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      conversation_id uuid NOT NULL REFERENCES conversations(id) ON DELETE CASCADE,
      member_user_id text NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      nickname varchar(40) NOT NULL,
      created_at timestamptz NOT NULL DEFAULT now(),
      updated_at timestamptz NOT NULL DEFAULT now(),
      PRIMARY KEY (owner_user_id, conversation_id, member_user_id)
    )
  `;
}

export async function GET(_request: Request, { params }: Context) {
  try {
    const user = await getSessionUser();
    if (!user) return NextResponse.json({ error: "Sign in to view nicknames." }, { status: 401 });
    const { id } = await params;
    const sql = neon(process.env.DATABASE_URL!);
    await ensureTable(sql);
    const rows = await sql`
      SELECT n.nickname, other.id AS member_id, other.name
      FROM conversation_members mine
      JOIN conversation_members peer ON peer.conversation_id=mine.conversation_id AND peer.user_id<>mine.user_id
      JOIN users other ON other.id=peer.user_id
      LEFT JOIN conversation_member_nicknames n
        ON n.owner_user_id=mine.user_id AND n.conversation_id=mine.conversation_id AND n.member_user_id=other.id
      WHERE mine.conversation_id=${id}::uuid AND mine.user_id=${user.id}
      LIMIT 1
    `;
    if (!rows.length) return NextResponse.json({ error: "Conversation not found." }, { status: 404 });
    return NextResponse.json({ nickname: rows[0].nickname || "", member: { id: rows[0].member_id, name: rows[0].name } });
  } catch {
    return NextResponse.json({ error: "Unable to load nickname." }, { status: 400 });
  }
}

export async function PUT(request: Request, { params }: Context) {
  try {
    const user = await getSessionUser();
    if (!user) return NextResponse.json({ error: "Sign in to edit nicknames." }, { status: 401 });
    const { id } = await params;
    const body = await request.json();
    const nickname = typeof body.nickname === "string" ? body.nickname.trim().slice(0, 40) : "";
    const sql = neon(process.env.DATABASE_URL!);
    await ensureTable(sql);
    const peers = await sql`
      SELECT peer.user_id AS member_id
      FROM conversation_members mine
      JOIN conversation_members peer ON peer.conversation_id=mine.conversation_id AND peer.user_id<>mine.user_id
      WHERE mine.conversation_id=${id}::uuid AND mine.user_id=${user.id}
      LIMIT 1
    `;
    if (!peers.length) return NextResponse.json({ error: "Conversation not found." }, { status: 404 });
    if (!nickname) {
      await sql`DELETE FROM conversation_member_nicknames WHERE owner_user_id=${user.id} AND conversation_id=${id}::uuid AND member_user_id=${peers[0].member_id}`;
    } else {
      await sql`
        INSERT INTO conversation_member_nicknames (owner_user_id,conversation_id,member_user_id,nickname)
        VALUES (${user.id},${id}::uuid,${peers[0].member_id},${nickname})
        ON CONFLICT (owner_user_id,conversation_id,member_user_id)
        DO UPDATE SET nickname=EXCLUDED.nickname,updated_at=now()
      `;
    }
    return NextResponse.json({ nickname });
  } catch {
    return NextResponse.json({ error: "Unable to save nickname." }, { status: 400 });
  }
}
