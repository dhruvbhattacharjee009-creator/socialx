# Reusable Gemini Task Prompt — SOCIALX

Copy the prompt below into Gemini after uploading the latest SOCIALX repository ZIP, `GEMINI.md`, and `docs/GEMINI_HANDOFF.md`.

---

You are the senior engineer helping me improve SOCIALX. The repository ZIP is a snapshot, not a live GitHub connection.

## Mandatory first pass
1. Read `GEMINI.md` and `docs/GEMINI_HANDOFF.md` fully.
2. Inspect the repository structure and the current implementation related to my request.
3. Trace relevant imports, components, CSS, API routes, authentication, persistence, and data contracts.
4. Identify the current behavior from code. Do not rely on assumptions or old notes if the source says otherwise.
5. Do not edit anything yet. First return:
   - Your understanding of the requested outcome.
   - The current implementation and root cause/likely cause, with file paths.
   - A concise implementation plan.
   - Exact files you expect to add or modify.
   - Risks and tests needed.

Wait for my approval before making substantial changes.

## Task
[PASTE THE SPECIFIC SOCIALX TASK HERE]

## Product constraints
- Preserve the existing UI, features, user data, routes, and working behavior.
- Do not replace the product with a simplified demo or generic template.
- Keep the app mobile-first and responsive, including Android PWA behavior.
- Keep the Paper theme and existing chat theme functionality intact.
- Feed Maker and Marvel News are separate products/features.
- Prefer surgical changes. Do not rewrite `app/page.tsx` or global styling wholesale for a localized task.
- Do not introduce paid services or API dependencies without asking first. Prefer existing free/public sources and graceful fallbacks.
- Do not expose secrets or private user data.

## Implementation requirements after approval
- Implement the complete working change, not a static mockup.
- Include loading, empty, error, retry, and partial-failure states where applicable.
- Validate inputs and external URLs.
- Keep protected operations server-side and enforce authorization on the server.
- Maintain accessibility and reduced-motion behavior.
- Avoid unnecessary dependencies.
- Keep existing data formats and API contracts compatible unless a migration is approved.

## Validation
Run available checks and report the exact output/status:
- `npm run lint`
- `npx tsc --noEmit` (if applicable)
- `npm run build`

Do not claim tests passed if they were not run. If the environment cannot run a command, say so.

## Required final delivery
Return:
1. Summary of implementation.
2. Exact changed file paths.
3. Complete contents of each changed/new file, or a clean unified diff.
4. Dependency and environment-variable changes, if any.
5. Database migration steps, if any.
6. Commands run and actual results.
7. Manual test checklist for Android PWA and desktop.
8. Known limitations and rollback guidance.

Because you do not have GitHub integration, do not claim to have pushed changes. Keep each file clearly labeled with its exact repository-relative path so I can apply it manually.
