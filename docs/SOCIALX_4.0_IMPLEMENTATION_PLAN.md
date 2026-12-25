# SOCIALX 4.0 — Social-first Implementation Plan

Status: Approved direction; implementation roadmap
Date: 2026-12-25

## Product direction

SOCIALX 4.0 is a social-first college network. It should be familiar and effortless like mainstream social apps while retaining its own identity around campus connections, conversations, moments and creator activity.

### Priorities
1. UI/UX transformation first.
2. Preserve and improve existing social features.
3. Deliver the full 4.0 feature scope in sequenced, testable milestones.
4. Stabilize and verify before production release.

### Design principles
- Primary visual identity: restrained black and white.
- Keep Paper theme as a supported alternative.
- Clear typography, consistent spacing, intentional whitespace and recognizable interaction patterns.
- Mobile-first layout, thumb-friendly controls and accessible focus states.
- Smooth but restrained transitions; honor reduced-motion settings.
- Avoid crowded sidebars, duplicate actions and unnecessary modals.
- Never replace real functionality with mock data.

## Phase 0 — Audit and release baseline

**Status: source/deployment audit completed; device and database verification remain open.**

- [x] Inspect current GitHub main tree and primary application files.
- [x] Inspect global CSS, PWA setup, API routes and Drizzle schema.
- [x] Check latest production deployment metadata.
- [x] Check latest GitHub Actions push workflow.
- [x] Check aggregated Vercel runtime errors for the selected seven-day window.
- [ ] Test Android Chrome and installed PWA on a physical device.
- [ ] Test login, post publishing, follow, messaging, media and notifications with a real account.
- [ ] Verify production Neon schema and Drizzle alignment.
- [ ] Reproduce previous Feed Maker and mobile layout reports.

See `docs/SOCIALX_4.0_AUDIT.md`.

## Phase 1 — SOCIALX design system and app shell

**First implementation milestone.**

### 1.1 Design foundation
- Define semantic tokens for page background, surfaces, elevated surfaces, text, muted text, borders, focus and action states.
- Establish the black/white primary theme and retain Paper.
- Normalize typography scale, spacing, radii, shadows and icon sizes.
- Define button, input, avatar, badge, tab, card, menu, dialog and toast primitives.
- Add consistent hover, pressed, loading, disabled and focus states.
- Preserve saved theme preferences and reduced-motion support.

### 1.2 Navigation and shell
- Reduce the desktop sidebar to a clear primary navigation hierarchy.
- Keep secondary destinations (Saved, Settings, Marvel News, Feed Maker) accessible without crowding the main navigation.
- Use a compact, predictable mobile bottom navigation.
- Make Create a prominent action without obscuring the other tabs.
- Remove duplicate top-bar actions where appropriate.
- Add a clear active-state and page title/breadcrumb pattern.
- Ensure overlays, menus and panels respect safe areas and keyboard behavior.

### 1.3 Implementation constraints
- Do not rewrite the entire 63 KB `app/page.tsx`.
- Extract reusable components incrementally.
- Avoid replacing the 149 KB global stylesheet in one operation.
- Introduce design tokens and migrate one surface at a time.
- Keep a regression checklist for every affected route and overlay.

**Exit criteria**
- Main shell works at narrow mobile, tablet and desktop widths.
- Existing navigation actions still work.
- Paper theme remains correct after reload.
- No horizontal overflow or hidden primary actions.
- Reduced-motion and keyboard focus remain functional.

## Phase 2 — Home and social feed 4.0

- Refine the home header and feed tabs: For You/Discover, Following and Latest.
- Improve Moments strip and creation affordance.
- Create a clean, unified post composer with post, photo/video and moment entry points.
- Redesign post cards: author identity, content, media, engagement and overflow actions.
- Improve comment thread hierarchy and reply affordances.
- Add optimistic feedback only where rollback/error handling is implemented.
- Improve empty, loading, error and retry states.
- Add cursor pagination before significantly increasing feed volume.
- Preserve likes, comments, reposts, saves and share links.

## Phase 3 — Discover and social graph

- Upgrade Explore into a first-class discovery destination.
- Add clear People, Communities and Posts/Topics discovery surfaces.
- Add interest selection and editable interests to profiles only after a schema and privacy design review.
- Improve search, filters and follow suggestions.
- Add mutual-connection/context hints only when backed by real data.
- Respect discoverability, blocks and privacy settings.
- Do not expose precise location or sensitive personal data.

## Phase 4 — Profiles and identity

- Make profile headers, avatars, covers, bios and stats visually consistent.
- Improve profile tabs: Posts, Media, Moments (where appropriate), and About.
- Add pinned/featured posts only with clear ownership and persistence.
- Improve follower/following lists and profile actions.
- Retain edit profile and settings access without turning the profile into a form.
- Add creator portfolio elements as optional profile sections, not the main product identity.

## Phase 5 — Messaging 3.0

- Improve inbox hierarchy, unread indicators and conversation previews.
- Improve group details, member management and pinned conversations.
- Add message reactions and reply-to-message after reviewing current message schema and API contracts.
- Improve media sharing with upload validation and clear progress/error states.
- Preserve per-conversation themes, custom wallpaper behavior, nicknames, read receipts and 72-hour message expiry.
- Do not imply real-time delivery unless a real-time transport is implemented and tested.

## Phase 6 — Moments and notifications

- Improve Moments viewing, reactions, replies and privacy/audience controls.
- Improve notifications with grouping, filters and clear navigation to the relevant post/profile.
- Preserve unread/read state.
- Avoid aggressive polling; evaluate low-cost refresh strategies after measuring usage.
- Provide clear empty and error states.

## Phase 7 — Community and collaboration

Social-first means social connections remain the primary product. Collaboration should enhance the network, not turn it into a job board.

- Improve community discovery and membership UX.
- Add optional interest-based communities.
- Improve project discovery and creator portfolios.
- Introduce collaboration requests with explicit role, skills, expectations and project context.
- Add privacy/report/block affordances.
- Verify data model and moderation workflows before release.

## Phase 8 — Performance, accessibility and reliability

- Measure bundle size and client component boundaries.
- Reduce unnecessary global state and repeated fetching.
- Add cursor pagination and query/index improvements based on profiling.
- Optimize media dimensions, lazy loading and cache policy.
- Improve offline shell and reconnect states.
- Test keyboard navigation, screen reader labels, contrast and reduced motion.
- Add lint to CI after resolving existing lint issues.
- Add automated smoke/E2E tests for critical journeys if a free, maintainable setup is available.
- Verify no secrets are committed and protected routes enforce server-side authorization.

## Phase 9 — Release verification

Required test journeys:
1. Open app on Android Chrome and installed PWA.
2. Register/login/logout and reload.
3. View Discover and Following feeds.
4. Create a post with and without media.
5. Like, comment, repost, save and share.
6. Create/view/react to a Moment.
7. Search people, follow/unfollow and open profiles.
8. Create/join a community.
9. Open direct and group conversations, send messages and verify expiry rules.
10. Change a chat theme and wallpaper, reload and verify persistence.
11. Open notifications and mark read.
12. Open Feed Maker and Marvel News; verify graceful provider failure.
13. Test Paper and black/white themes.
14. Test narrow mobile, tablet and desktop layouts.
15. Run lint, TypeScript check, production build and review Vercel deployment state.

Release only when critical journeys pass and the production deployment is READY.

## Release strategy

Full 4.0 scope is approved, but implementation should ship as small milestones behind the main branch or preview deployments. Avoid one giant release commit. Each milestone should include:
- Exact changed-file list.
- Screens/flows affected.
- Checks actually run.
- Known limitations.
- Manual test checklist.
- Rollback path.

## Zero-cost constraint

Prefer the existing GitHub, Vercel and Neon setup and free/open-source dependencies. Do not make a paid API, subscription, hosted service or infrastructure requirement without asking first. Clearly identify any free-tier limits and possible charges.

## Current first task

Start Phase 1.1:
1. Inspect all existing theme selectors and token overrides.
2. Propose a semantic token map for black/white and Paper.
3. Identify a small set of reusable primitives to extract first.
4. List exact files and a safe migration sequence.
5. Do not modify feature behavior during the initial design-system pass.
