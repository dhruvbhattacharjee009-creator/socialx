# SOCIALX — Project Status Snapshot

> This is a handoff snapshot, not a live deployment report. Confirm current repository and Vercel state before relying on deployment claims.

## Product direction
SOCIALX is a mobile-first college social network PWA. The owner wants production-quality interaction and visual polish, real working features, zero-cost/free-tier infrastructure where practical, and preservation of the existing UI.

## Known implemented areas
The following work is recorded in project history. Verify current source before modifying:
- Theme persistence fix for the Paper theme.
- Chat theme experience with per-conversation theme selection and custom wallpaper storage in IndexedDB.
- Feed Maker using public Hacker News and GitHub metadata, editable post drafts, and the existing post publishing API.
- Mobile viewport/device handling intended to prevent Android PWA desktop-layout behavior.
- Feed Maker API/UI error reporting and retry/availability states.
- Dedicated Marvel News UI and RSS aggregation endpoint for movies/TV, comics, and games.

## Important caveats
- Feed Maker is template/metadata-based, not an AI writing feature.
- Public source APIs may rate-limit or fail; design around partial availability.
- Marvel News is a third-party headline aggregator, not an official Marvel feed.
- Do not reproduce full articles. Link to original publishers.
- A code commit is not proof of a successful production deployment.
- Previous Android and Feed Maker issues require real verification.
- No deployment state in this document should be treated as current.

## Key previous commits (historical references)
- `846eaea3b6916565ba5adf841bcffda9a0b6755e` — Restore Paper theme selection after reload.
- `8e44b5d8cc0828f21e438c168768f3a4f5b200b9` — Fix literal newline escaping in Feed Maker integration.
- `e4d21de5f0e548cc654a4693733a7794ccb41b11` — Fix per-chat theme hydration race and stale async wallpaper load.
- `9287c146dfd2ba731f27f7e675d0bf97121da4b8` — Feed Maker URL validation.
- `319a12f4160de4a7720b834cd118025951ee2d81` — Feed Maker route newline syntax fix.
- `8d1ca6b371d67ebc1d9b46626289d5528568ac94` — Android viewport and Feed Maker diagnostics work (historical).
- `2089e314e02000be3b20f95b71e151f36ec6eeb1` — Fix Marvel RSS item parsing.

These SHAs are context only. Check the current branch history before applying changes.

## Current verification checklist
- [ ] Current production deployment is READY.
- [ ] Home feed loads for signed-in and signed-out states as intended.
- [ ] Android Chrome uses the mobile layout.
- [ ] Installed Android PWA uses the mobile layout after orientation changes.
- [ ] Feed Maker shows stories when at least one provider is available.
- [ ] Feed Maker gives a clear error/retry state when providers fail.
- [ ] Publishing from Feed Maker requires authentication and creates a normal post.
- [ ] Marvel News loads categories and links to original publisher pages.
- [ ] Chat themes remain isolated per conversation after reload.
- [ ] Paper theme remains selected after reload.
- [ ] Desktop layout remains intact.
- [ ] Lint, type-check, and production build pass.

Do not mark a checklist item complete without actually testing it.
