# SOCIALX 4.0 — Repository Audit

Audit date: 2026-12-25
Repository: `dhruvbhattacharjee009-creator/socialx`
Branch audited: `main`
Audited commit: `caafe66fe1052b422b35f4ff3872711549b9ed6b`

This is a source and deployment metadata audit. It is not a hands-on Android device test or a full security review.

## 1. Deployment and CI baseline

- Latest production deployment inspected: `dpl_7PuUhN4AQZJPz3uiFAH8xBfS5Wop`
- Deployment state: `READY`
- Production branch: `main`
- Deployment commit: `caafe66fe1052b422b35f4ff3872711549b9ed6b`
- GitHub Actions push workflow run: `50346271930`, SOCIALX CI, run 94, completed successfully.
- Vercel runtime error aggregation: no runtime errors returned for the selected seven-day window.

These checks do not prove that every UI flow works on a real Android device. Browser-side errors, upstream API failures, and user-specific database states still need manual verification.

## 2. Architecture observed

- Next.js App Router, React, TypeScript.
- Main client application: `app/page.tsx`.
- Global styles: `app/globals.css`.
- PWA setup: `app/manifest.ts`, `app/components/PwaRegister.tsx`, service worker at `public/sw.js` if present in the repository.
- PostgreSQL access via Neon serverless driver and Drizzle.
- Authentication/session helpers in `lib/auth.ts`.
- API routes cover authentication, feed/posts, follows, profile, moments, messaging, notifications, communities, projects, safety/reporting, media upload, Feed Maker and Marvel News.

## 3. UI findings

### Main application shell
- `app/page.tsx` is approximately 63 KB and is compressed into roughly 101 source lines.
- It owns a large amount of state and many feature interactions alongside the main layout.
- It imports and integrates notifications, Explore, profile, chat themes, Feed Maker and Marvel News.
- The desktop sidebar contains many destinations; some actions are duplicated in the top bar.
- This creates a high regression risk for a large visual rewrite.

### CSS
- `app/globals.css` is approximately 149 KB.
- It contains many feature-specific style systems and repeated media-query blocks.
- Responsive rules include breakpoints at 1160, 900, 720, 650, 620, 600, 520 and 380 pixels, plus reduced-motion rules.
- Additional mobile and Android-specific overrides are appended later in the file.
- Theme rules include multiple token sets and appended overrides. A new design system should be introduced in controlled layers, not by replacing the entire file.

### Theme direction
- The current base token set uses a dark green/lime/teal palette.
- Paper and other theme variants exist.
- SOCIALX 4.0 direction is a restrained black/white primary identity with the Paper theme retained. Existing saved preferences should not be silently discarded.

### Mobile/PWA
- `app/manifest.ts` declares standalone display and portrait-primary orientation.
- `PwaRegister.tsx` adjusts the viewport and adds `data-mobile-device` based on screen width and touch capability.
- Global CSS contains both viewport media queries and an Android fallback selector.
- This code needs real Android Chrome and installed-PWA tests. Do not assume the old desktop-layout report is resolved.

## 4. Existing social functionality to preserve

Observed API and component areas include:
- Posts, discover/following feed, likes, comments, reposts and saved posts.
- Profiles, follows and member discovery.
- X Moments with expiry, views and reactions.
- Direct and group conversations, messages and member nicknames.
- Communities and membership.
- Notifications.
- Projects and project updates.
- User blocks and content reports.
- Feed Maker and separate Marvel News aggregation.
- Per-conversation chat themes and local wallpaper support.

Do not replace these with placeholder cards or client-only mock behavior.

## 5. Data/API observations

- Posts API currently returns a maximum of 60 feed items and does not expose cursor pagination.
- Discover API currently returns up to 200 members.
- Projects API currently returns up to 30 projects.
- Notifications API returns up to 50 notifications.
- Moments API returns up to 100 active moments for the signed-in user and followed accounts.
- Notifications UI refreshes unread information periodically rather than using a live push channel.
- Feed Maker depends on public Hacker News and GitHub endpoints; these can fail or rate-limit.
- Marvel News uses public Google News RSS query results and should remain clearly attributed to original publishers.

### Schema alignment concern
The inspected `db/schema.ts` does not declare tables named `projects`, `project_updates`, or `sessions`, while application code references those tables in project routes and session handling. They may have been created independently in the live database. Before adding or changing database features:
1. Inspect the actual Neon schema using read-only queries.
2. Compare it with Drizzle declarations and any migration history.
3. Decide whether to add missing Drizzle declarations or migrations.
4. Do not reset or destructively alter production data.

## 6. Documentation and CI

- `README.md` contains older claims that the feed is demonstration content and that real accounts/persistent posts are future work. Those claims do not accurately describe the current API route coverage and should be updated after confirming production configuration.
- GitHub CI currently runs dependency installation, `npx tsc --noEmit`, and `npm run build`.
- The workflow does not run the repository's lint script.
- No dedicated automated browser/E2E test runner was observed in the inspected package scripts.

## 7. Risks

1. A wholesale rewrite of `app/page.tsx` can break many unrelated flows.
2. Replacing global CSS can regress mobile layouts, chat themes, profile, modals and Paper theme.
3. Adding new schema-dependent features before verifying production schema can fail at runtime.
4. Adding a feed algorithm before pagination and query efficiency are addressed can increase database load.
5. Adding real-time infrastructure may exceed the project's zero-cost target or introduce operational complexity.

## 8. Recommended first actions

1. Create a reusable design-token and component foundation without changing feature behavior.
2. Simplify navigation and the app shell in a controlled manner.
3. Redesign the Home feed and post cards first.
4. Refine Explore, profiles, create flow, notifications and messaging in subsequent passes.
5. Verify Android browser/PWA and desktop after every UI milestone.
6. Add cursor pagination and database indexes only after profiling and schema verification.
7. Update README and add a repeatable manual regression checklist.

## 9. Explicitly not verified

- Actual login, publishing, messaging, media upload or notification flows using a real account.
- Android Chrome and installed PWA behavior on physical devices.
- Production database table existence and schema.
- Feed Maker/Marvel News provider availability at audit time.
- Full security, accessibility or performance audit.
