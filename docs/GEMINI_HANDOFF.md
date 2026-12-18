# SOCIALX — Gemini Handoff Guide

This document gives an AI coding assistant enough context to start understanding SOCIALX when it receives a manually uploaded repository ZIP. It is a guide, not a substitute for inspecting the current source code.

## 1. Product overview

SOCIALX is a mobile-first social network for college communities. It is intended to feel like a polished, real social product rather than a school project or static demo.

Product areas include:
- Home/discover feeds and post creation
- Profiles, following, followers, and member discovery
- Direct and group messaging
- Per-conversation chat appearance and wallpaper customization
- Notifications
- Projects, build logs, and collaboration discovery
- Feed Maker, which gathers public technology/open-source story metadata and lets a user create an editable post
- A separate Marvel News area that aggregates public headlines and links readers to original publishers

The product owner prioritizes a high-quality, responsive interface, real functionality, preserving existing features, and free/low-cost infrastructure.

## 2. Technology stack

Confirmed from the repository's package manifest and inspected source:
- Next.js App Router
- React
- TypeScript
- CSS and Lucide icons
- Neon PostgreSQL integration using `@neondatabase/serverless`
- Drizzle ORM and Drizzle Kit
- AWS S3 SDK packages are present for object-storage-related functionality
- Vercel deployment
- PWA/service-worker and mobile viewport handling

Do not assume every installed package is actively used. Verify imports and actual implementation before changing architecture.

## 3. Important source areas

Inspect the actual repository tree first. The following paths are known to exist in the current project snapshot:

| Path | Purpose |
|---|---|
| `app/page.tsx` | Main client-side application shell and feature integration; large file, change surgically |
| `app/globals.css` | Global design system and responsive styling |
| `app/components/ChatThemeExperience.tsx` | Chat theme experience |
| `app/components/FeedMaker.tsx` | Feed Maker UI |
| `app/components/MarvelNews.tsx` | Dedicated Marvel News UI |
| `app/api/feed-maker/sources/route.ts` | Public-source aggregation endpoint for Feed Maker |
| `app/api/marvel-news/route.ts` | Marvel-related public news RSS aggregation endpoint |
| `package.json` | Scripts and dependency versions |
| `README.md` | Setup information; verify it against the code because some older statements may be stale |

There are other feature components and API routes. Search the full project rather than assuming this list is exhaustive.

## 4. Feature notes and constraints

### Feed Maker
- It is separate from the regular social feed.
- The source endpoint currently gathers public story metadata from Hacker News and GitHub repository search.
- The UI lets a user select a source item, edit a proposed post, and publish through the app's existing post API.
- The draft is template/metadata-based. It is **not** currently an AI-generated summary.
- External sources can fail or rate-limit. The UI should report partial availability and offer retry.
- Never copy full copyrighted articles. Keep short metadata/headlines, attribution, and a link to the original source.
- Publishing must retain the app's existing authentication and authorization behavior.

### Marvel News
- It is a dedicated section, not the Feed Maker.
- The API aggregates public Google News RSS search results for Marvel movies/TV, comics, and games.
- The UI should show headlines, source attribution, date where available, category, and a link to the original publisher.
- Do not reproduce full articles or imply that the news is official Marvel content.
- RSS feeds can change format or become unavailable. Keep robust parsing and clear error/empty/partial states.
- The latest known RSS item parsing fix was committed, but verify the current route and build before further edits.

### Chat themes
- Existing theme names include Arc Reactor, Vibranium, Stormbreaker, Wakanda, Assemble, and Aurora.
- Per-conversation theme state is stored locally.
- Custom wallpaper support uses IndexedDB.
- Preserve per-chat separation, hydration behavior, and async wallpaper loading safeguards.
- Do not bundle copyrighted movie wallpapers. User-supplied images are a separate matter; ensure appropriate user rights and safe handling.

### Main theme / responsive behavior
- The Paper theme must remain selectable and persist after reload.
- A previous bug mapped the saved Paper theme to Aurora; this was corrected in an earlier commit. Verify current code before touching theme initialization.
- Android users previously reported that the PWA appeared to switch into desktop layout. A mobile viewport/device detection adjustment was made in the PWA registration component and global CSS. This needs real-device verification; do not claim it is fixed based only on code.
- Test both an installed PWA and Chrome browser on Android if possible, plus desktop width.

## 5. Known issues / verification status

These are historical reports, not guaranteed current defects. Reproduce them against the uploaded snapshot before making changes:
1. Android PWA sometimes displayed desktop layout instead of the mobile layout.
2. Feed Maker sometimes displayed an unable-to-load message. Possible causes include external feed outages or GitHub unauthenticated API rate limits; inspect the API response and logs before deciding.
3. A previous Marvel News deployment was still building at the last recorded check. Do not assume the latest production deployment is ready or live. Verify current GitHub and Vercel status separately.
4. Earlier Vercel runtime checks did not establish a server crash. Do not label a UI or upstream-source issue as a server crash without evidence.

## 6. Data, auth, and security

- Inspect `lib/`, database schema, migrations, and API routes to establish the current auth/data model.
- Never assume a user is authenticated based only on client-side state.
- Verify session and ownership on server routes that create, edit, delete, or publish content.
- Never expose database connection strings or session secrets.
- Do not run destructive migrations or database resets.
- Do not change schema without explaining migration and rollback implications.
- Do not send private user data to external AI services.
- External RSS/API content is untrusted input. Validate protocols, constrain content lengths, and render text safely.

## 7. UI/UX principles

- Keep the current brand and existing visual language. Do not redesign the whole app unless explicitly asked.
- Prioritize small screens, thumb-friendly controls, readable type, clear navigation, and consistent spacing.
- Avoid form-heavy interfaces where a more natural interaction is possible.
- Use meaningful loading skeletons, empty states, and error recovery.
- Support reduced motion and avoid excessive animation.
- Preserve user settings and locally stored preferences.
- Do not sacrifice accessibility for visual effects.

## 8. Safe collaboration process

When asked to implement a task:
1. Inspect the current files and identify the actual implementation path.
2. Reproduce or explain the issue with evidence.
3. Propose a small plan and list exact files.
4. Make the smallest coherent change.
5. Run lint, type checks, and production build where available.
6. Review the diff for accidental deletions, secrets, unrelated edits, and regressions.
7. Return full changed files or a clean patch, plus exact paths.
8. Give manual verification steps.
9. Do not claim deployment success; the user must apply the files to GitHub and check Vercel.

## 9. Uploading context to Gemini

For a new task, upload:
- The latest repository ZIP (download it from GitHub's Code → Download ZIP).
- This file: `docs/GEMINI_HANDOFF.md`.
- `GEMINI.md` (if it is not already inside the ZIP).
- `docs/GEMINI_TASK_PROMPT.md`.

For a narrow task, also tell Gemini the exact error, expected behavior, device/browser, and steps to reproduce. Screenshots are useful for visual bugs.

Do not upload:
- `.env` or `.env.local`
- API keys, passwords, database URLs, session cookies, tokens, private keys
- Real user exports or private messages
- Build folders such as `.next` or `node_modules` unless specifically needed

## 10. Applying Gemini's changes

Before applying:
- Compare every changed file with the current GitHub version.
- Ensure Gemini worked from the latest ZIP, not an older snapshot.
- Review deletions and dependency changes carefully.
- Never paste credentials into source code.
- Run the checks locally if possible, or use a GitHub branch/PR workflow.
- Deploy only after reviewing build results.
