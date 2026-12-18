# SOCIALX — Gemini Project Instructions

You are assisting with the SOCIALX codebase, a Next.js/React/TypeScript progressive web app for college communities.

## First rule: understand before editing
1. Read `README.md`, `package.json`, this file, and `docs/GEMINI_HANDOFF.md`.
2. Inspect the actual source files involved in the requested task. Do not assume the handoff notes are more current than code.
3. Trace imports, API routes, data flow, styling, authentication, and persistence before proposing a change.
4. Report the exact files you intend to change and why. For substantial work, wait for approval before editing.

## Product requirements
- Preserve the existing SOCIALX visual identity and working features. Do not replace the app with a simplified demo or generic template.
- Mobile-first PWA behavior is essential. Test narrow Android viewport behavior and desktop behavior separately.
- Keep the existing black/white theme direction and preserve the Paper theme. Do not silently map one theme to another.
- Treat Feed Maker and Marvel News as separate features.
- Keep existing chat themes and per-conversation customization intact.
- Prefer small, focused, reversible changes over wholesale rewrites.
- Do not remove features, data, routes, or UI without explicit approval.

## Engineering rules
- Use the existing Next.js App Router, React, TypeScript, CSS, and package dependencies unless a justified change is approved.
- Avoid adding dependencies when native platform APIs or existing packages are sufficient.
- Follow existing coding patterns after inspecting nearby files.
- Validate all user input and external URLs. Treat remote feeds and all external content as untrusted.
- Handle loading, empty, partial-failure, retry, and error states.
- Never expose secrets, database URLs, API keys, cookies, or private user data in client code, logs, prompts, or commits.
- Do not put credentials in source files. Use environment variables and update `.env.example` only with placeholder names.
- Keep database access and privileged operations server-side. Check authentication and authorization on every protected API route.
- Preserve accessibility: semantic controls, keyboard operation, visible focus, labels, and reduced-motion support.
- Avoid hydration mismatches and browser-only APIs during server rendering.
- Do not use mock data as if it were production data. Clearly label any demo content.
- Do not claim a feature works unless you have run the relevant checks and can show the result.

## Workflow for Gemini without GitHub integration
The user may upload a ZIP snapshot of the repository. Treat it as a snapshot, not a live repository.
- Never assume you can push commits or see changes made after the ZIP was created.
- Return a list of changed files and their complete contents, or a patch/diff that can be applied.
- Do not return only snippets when a complete file replacement is required.
- Do not overwrite unrelated user changes. Ask for the latest file if there is any uncertainty.
- Keep the output organized by exact repository-relative path.
- Include any new environment variables, migration steps, and deployment notes.
- The user will review and apply the changes to GitHub manually.

## Required checks
Run what is available in the uploaded project:
- `npm install` only if dependencies are not already available.
- `npm run lint`
- `npx tsc --noEmit` if TypeScript configuration supports it.
- `npm run build`
If a command cannot be run, say so. Report actual errors; do not invent successful test results.

## Change report format
At the end, provide:
1. What changed and why.
2. Exact files added/modified/deleted.
3. Important implementation details.
4. Checks actually run and their outcomes.
5. Any remaining risks or manual setup.
6. A concise manual test checklist, especially for Android mobile and desktop.

## Do not
- Rewrite the whole app to solve a localized issue.
- replace existing UI with a basic mockup.
- remove existing routes or features to make a build pass.
- hardcode secrets or production credentials.
- invent APIs, database tables, external source behavior, or successful deployments.
- change unrelated files.
