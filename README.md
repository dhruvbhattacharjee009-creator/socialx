# SOCIALX

**Your Campus. Your World.**

SOCIALX is a premium, mobile-first social network for college communities.

## Current build
- Responsive dark premium interface
- Campus feed with demonstration posts
- Client-side likes, saves, search, and composer preview
- Mobile bottom navigation
- PostgreSQL data model and Drizzle ORM foundation
- Database health endpoint at `/api/health`

## Stack
- Next.js App Router, React, TypeScript
- PostgreSQL (Neon is the planned hosted provider)
- Drizzle ORM + Drizzle Kit
- Custom CSS design system

## Database setup

SOCIALX owns its application schema, relationships, migrations, and server-side business logic. PostgreSQL is the storage engine; Neon is only the proposed hosted PostgreSQL provider. The app is not tied to Supabase or Firebase.

1. Create a PostgreSQL database. A Neon free tier can be used for an MVP, subject to the provider's current limits and terms.
2. Copy the pooled connection string into the Vercel project's `DATABASE_URL` environment variable.
3. Add a direct (non-pooled) connection string as `DATABASE_URL_UNPOOLED` for schema changes.
4. Redeploy after saving the environment variables.
5. Apply the current schema with `npm run db:push` from an environment where the direct database URL is configured.
6. Visit `/api/health`. A successful response reports `{"status":"ok","database":"connected"}`.

For local development, copy `.env.example` to `.env.local` and fill in the connection strings locally. Never commit real database credentials or paste them into chat.

## Database model

The initial schema covers:
- User identities and student profiles
- Posts, visibility, likes, comments, and comment replies
- Follows
- Direct/group conversations, members, and messages
- Communities and memberships
- Notifications

## Development

```bash
npm install
npm run dev
```

Database commands:

```bash
npm run db:generate
npm run db:push
npm run db:studio
```

## Important current limitation

The visible feed still uses demonstration content and client-side state. The PostgreSQL schema and connection layer are committed, but no live database is connected until the owner configures the database environment variables and applies the schema. Registration, real accounts, persistent posts, and real-time messaging are subsequent implementation phases.
