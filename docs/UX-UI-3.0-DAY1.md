# SOCIALX UI 3.0 — Day 1 UX Audit & Design System

Status: Day 1 completed; Day 2 implementation committed  
Scope: Audit and design foundation only. Existing product behavior and backend APIs must be preserved.

## Product objective

Make SOCIALX understandable and comfortable on a small Android screen within the first minute. The product should feel like a social app first, while retaining its distinctive Build in Public, student communities, projects, and collaboration identity.

## Repository baseline inspected

- `app/page.tsx` is the main client-side application surface and owns many product states and flows.
- `app/globals.css` is a large global stylesheet with existing charcoal, lime, and teal tokens.
- Explore is already separated into `app/components/ExploreHub.tsx`.
- Profile experience is already separated into `app/components/ProfileExperience.tsx`.
- Messaging, composer, settings and several other surfaces are currently rendered from the main page.
- The project uses Next.js, React, TypeScript, lucide-react and the existing Neon-backed APIs.

## Day 1 UX audit

| Surface | Current observation | UX 3.0 direction |
|---|---|---|
| Global navigation | Desktop sidebar contains both “Explore Circles” and “Circles” entries that open the same Explore surface; mobile uses a five-item bar. | Remove duplicate destinations and make labels/actions consistent across layouts. |
| Home/feed | Multiple actions and feature entry points compete for attention. | Prioritize Stories/Moments, feed content and one clear create entry point. |
| Create | Post, Moment and Project creation are separate flows. | Use one create hub with three clear choices, then focused short flows. |
| Explore | Dedicated component with People, Projects and Circles tabs; search and creation controls share the same surface. | Keep the three discovery categories, simplify the hierarchy and make results more visual. |
| DMs | Inbox and conversation are shown in a two-panel modal; mobile needs a clear list-to-chat transition. | Treat inbox and chat as two explicit mobile screens with a clear back action. |
| Profile | Dedicated profile component with Posts, Projects and About tabs. | Preserve the tabs; clarify identity, follow actions and project highlights. |
| Settings/privacy | Important controls are in a modal and may be difficult to discover. | Group privacy, account and storage controls in a predictable settings destination. |
| Feedback states | Toasts, empty states and loading states exist in places but need a consistent system. | Standardize success, error, loading, empty and disabled states. |

## Core interaction principles

1. Main navigation has five destinations: Home, Explore, Create, DMs and Profile.
2. A primary action should be visually obvious; secondary actions should not compete with it.
3. Common actions should generally take one or two taps.
4. Avoid asking users to fill long forms for ordinary social actions.
5. Use progressive disclosure: show advanced options only when relevant.
6. Keep mobile navigation stable across all sections.
7. Every modal/screen must have an obvious close or back action and preserve context where practical.
8. Preserve keyboard accessibility, visible focus, readable contrast and touch targets.
9. Never make an interaction look clickable if it has no working action.
10. Keep existing APIs and server-side permission checks; UI changes must not weaken security.

## Design system v1

### Brand

- Base background: charcoal/near-black `#10110F`
- Primary surface: `#171916`
- Raised surface: `#1D201C`
- Border: `#292D27`
- Primary text: `#F2F4ED`
- Secondary text: `#92988C`
- Accent lime: `#C7F36B`
- Accent teal: `#55D5C2`
- Display typeface: Space Grotesk
- Interface typeface: DM Sans

### Layout and spacing

Use a consistent 4px spacing base. Initial scale: 4, 8, 12, 16, 20, 24, 32, 40, 48px. Use a readable single-column content flow on narrow screens. Avoid forcing desktop multi-column layouts onto phones.

### Shape and elevation

- Small controls: 10–12px radius.
- Cards and panels: 14–18px radius.
- Large sheets/modals: 20–24px radius.
- Prefer subtle borders and surface contrast over heavy shadows.
- Use motion for feedback and state transitions, not decoration.

### Components to standardize

- Primary, secondary, quiet and destructive buttons.
- Icon buttons with accessible labels.
- Text fields, search fields and short-form inputs.
- Navigation items and active states.
- Feed cards, story/moment avatars and profile headers.
- Tabs, chips and badges.
- Sheets/modals, toast notifications and confirmation prompts.
- Skeletons, empty states, error states and offline indicators.

## Responsive behavior

- Small phones: one content column; bottom navigation remains visible; chat list and chat view are separate states.
- Larger phones/tablets: use available width without stretching text lines excessively.
- Desktop: retain a sidebar/content layout where useful, but keep the same destination model and action names.
- Respect safe areas and the on-screen keyboard.

## Accessibility and usability acceptance checks

- Main destinations can be reached without guessing.
- Buttons have clear labels or accessible names.
- Inputs have visible labels and helpful error messages.
- Touch targets are comfortably tappable.
- Loading and empty states explain what is happening and what to do next.
- Back/close actions work consistently.
- No existing social feature disappears during the redesign.

## Day 1 exit criteria

- [x] Inspect the main app, global stylesheet, Explore and Profile components.
- [x] Record the initial UX findings.
- [x] Establish the first design tokens and interaction principles.
- [x] Map every existing navigation action to a destination.
- [x] Agree the Home screen hierarchy before changing its JSX.
- [x] Begin implementation of the shared navigation and shell in Day 2.

## Day 2 implementation notes

- Consolidated duplicate sidebar destinations into Home, Explore, Create project, DMs and Settings.
- Added a Discover / Following feed switch. Following is filtered server-side to followed accounts plus the signed-in user's own posts.
- Simplified the home composer into one Create entry with Post, Moment and Project update shortcuts.
- Applied Paper SOCIALX as the current default visual theme: warm ivory, charcoal text and muted green accents.
- Existing social creation flows and backend permissions are preserved.

## Day 2 verification checklist

- [x] Commit navigation and Home experience changes.
- [x] Add server-side Following feed filter.
- [x] Apply Paper theme foundation.
- [ ] Confirm production build and deployment.
- [ ] Test feed tabs and navigation on a narrow Android viewport.

## Next development sequence

1. Finish the route/action map and screen inventory.
2. Implement the shared responsive navigation shell.
3. Redesign Home/feed and quick-create flow.
4. Redesign Explore, DMs and Profile.
5. Align Circles, Projects, Moments, notifications and settings.
6. Test on narrow Android viewports and verify all existing actions.


## Day 3 — Explore 3.0 progress

Status: Implementation started; deployment and device verification pending.

- Reworked Explore's category experience while preserving the existing People, Projects and Circles data/API contracts.
- Added quick People filters: Everyone and Following.
- Added dynamic Project category chips based on available project categories.
- Made search placeholders contextual to the active Explore category.
- Improved empty-search states with a clear-search action.
- Preserved follow, message, project detail, Circle join/create, report and block actions.
- Added Paper-theme styling for compact, tappable filter chips.
- Corrected a stray escaped newline in the Explore component source.

### Day 3 acceptance checklist

- [x] Add quick People filters.
- [x] Add dynamic Project category filters.
- [x] Make search contextual to the active category.
- [x] Improve empty and no-match states.
- [x] Preserve existing safety and social actions.
- [ ] Verify TypeScript and production build.
- [ ] Deploy the latest main commit successfully.
- [ ] Test Explore on a 360px-wide Android viewport and with two accounts.

### Remaining sequence

1. Finish and verify Explore 3.0.
2. Build DMs 2.0 as a clearer mobile-first inbox/chat experience.
3. Redesign Profile 3.0.
4. Unify Create, Circles and Moments flows.
5. Complete theme consistency, accessibility and end-to-end testing.


## Profile 3.0 and DMs 2.0

- Replaced the long profile form with a live preview, focused identity section, expandable photo and education/link sections, and a clear save action.
- Styled the profile viewer to match the Paper SOCIALX theme, with familiar avatar, cover, stats, Posts/Projects/About tabs and a visual post grid.
- Rebuilt the inbox with clearer conversation search, person search, a stronger new-message action and conversation previews.
- Mobile DMs now use a full-screen inbox-to-chat transition with a visible back action; desktop keeps the side-by-side layout.
- Added per-message expiry information and explicit “Unsend for everyone” action while preserving existing APIs, authorization, 72-hour expiry and read receipts.

### Verification pending
- [ ] Production TypeScript/build check and deployment READY.
- [ ] Test profile save, image upload, tabs and follow action.
- [ ] Test DM search, new message, send, Seen and unsend with two accounts.
- [ ] Verify mobile keyboard and safe-area layout on Android.


## UI 3.0 — Appearance and settings pass

- Added a dedicated Settings experience with all six themes: Paper, Midnight, Mint, Focus, Sunset and Ocean.
- Theme selection is available on mobile and desktop from Settings, and is persisted locally on the device.
- Added a Reduce motion preference with persistent local setting and CSS motion reduction.
- Kept message Seen receipts and blocked-member management inside Settings.
- Added active destination feedback to mobile navigation for Home, Explore, DMs and Profile.
- Applied theme tokens across the app shell, feed cards, navigation, settings, profile and messaging surfaces. Further per-component contrast QA is still required for every theme.

### Next implementation priorities

1. Add saved posts and reposts with attributed source context.
2. Finish Create hub and dedicated Moments/Circles flows.
3. Add feed preferences and friend-activity privacy controls.
4. Build a permission-checked moderation review workflow for reports.
5. Run end-to-end auth, uploads, messaging expiry, Seen, unsend and two-account QA on mobile.


## Moments reliability pass

- Added owner-only deletion for X Moments, including cleanup of associated views and reactions.
- Added a Delete moment action to the owner's Moment viewer.
- Fixed initial Moment loading after authentication: the loader no longer checks a stale pre-login React state closure before calling the authenticated API.
- Remaining: verify create/view/react/delete and 24-hour cleanup with two accounts.
