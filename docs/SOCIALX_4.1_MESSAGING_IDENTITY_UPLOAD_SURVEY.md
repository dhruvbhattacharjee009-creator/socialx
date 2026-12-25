# SOCIALX 4.1 — Messaging, Identity & Creator Experience

Status: proposal and implementation specification. No production schema changes are applied by this document.

## Product identity

**SOCIALX — Your people. Your projects. Your next move.**

Keep the existing SOCIALX name and recognizable X mark. Establish a consistent product language:
- Editorial, confident typography; compact labels; generous content spacing.
- Black/white core surfaces with the existing Paper theme preserved.
- One signature electric-violet accent with restrained aqua status color.
- A recognizable "X pulse" motion: a short, subtle crossing-line animation used for loading, successful publishing and connection states. Respect reduced-motion settings.
- Creator-first media cards and conversation-first chat surfaces.
- Avoid copying Instagram's logo, exact screen layouts, proprietary iconography or branding. Borrow familiar interaction conventions, not its identity.

## 1. Voice messages

### User experience
- Hold-to-record with a clear recording timer and waveform.
- Lock recording to continue hands-free; release to finish; cancel by sliding away.
- Preview before sending; playback with play/pause, seek, duration and playback speed.
- Show upload progress, retry and failure state.
- Accessible fallback controls for keyboard, screen reader and touch.
- Ask for microphone permission only after the user starts recording. Explain denial and provide a settings path; never record in the background.

### Technical design
- Browser capture via MediaRecorder; negotiate a supported MIME type (prefer audio/webm; codecs=opus, with browser fallback).
- Upload voice blobs using the existing signed S3-compatible upload flow. Add a dedicated voice purpose and audio MIME allowlist with a conservative size/duration limit.
- Store message kind, media URL, duration and content-type metadata; keep text messages backward-compatible.
- Validate membership and media ownership server-side before attaching an uploaded object to a message.
- Existing 72-hour message expiry should apply to voice messages and their media lifecycle.
- Never trust client-provided duration, file type or storage key without validation.

## 2. Group chat settings 2.0

- Group name, description and group image.
- Admin and moderator roles; creator becomes initial admin.
- Admin controls: approve/remove members, promote/demote moderators, edit group details, manage invite links.
- Member controls: mute notifications, leave group, report/block where applicable.
- Configurable member permissions: who can add members, edit group details and send messages.
- Pinned messages, shared media gallery and message search.
- Clear system events for joins, leaves and admin changes.
- Confirmation for destructive actions and an audit trail for role/permission changes.

### Data model additions (migration required)
- Add role and per-conversation notification preference to conversation_members.
- Add group description/image and permission settings to conversations.
- Add invite token records with expiry, creator, usage limits and revocation.
- Add pinned-message records referencing existing messages.
- Add message kind/media metadata for voice messages.
- Enforce admin checks in every server route; hiding buttons is not authorization.

## 3. Instagram-familiar, SOCIALX-original media composer

- Multi-select photos and videos (with clear limits shown before upload).
- Preview carousel/grid; reorder and remove selected items.
- Per-item crop/aspect ratio controls and a consistent preview.
- Caption, accessibility alt text, optional location and tagging (only after permission/consent).
- Draft retained locally until publish or discard; no surprise auto-publishing.
- Parallel uploads with bounded concurrency, per-item progress, retry and cancel.
- Publish only after all selected uploads complete; clean up orphaned uploads where possible.
- Responsive mobile-first picker and desktop drag/drop as an enhancement.
- Preserve the existing single-media post API for old clients during migration.

### Data model additions
Use a post_media child table with post_id, media_url, media_type, position, alt_text, width, height and created_at. Keep posts.media_url/media_type as legacy compatibility fields until all clients are migrated.

## 4. In-app user research survey

### Reach and invitation
- Current read-only aggregate count on 2026-12-25: 6 registered accounts.
- Invite every currently registered account through an in-app announcement and inbox/notification entry; do not send unsolicited external messages.
- Show a dismissible invitation and a survey entry in the app's What's New / feedback area.
- Voluntary participation only. No response tracking through private messages, no scraping, no silent collection.
- One response per account per survey version, with an edit window before close.
- Publish a short results summary to users after review; suppress small-segment breakdowns that could identify respondents.

### Survey draft (5–7 minutes)
1. Which part of SOCIALX do you use most? (Feed / Messages / Moments / Circles / Projects / Explore / Other)
2. How often do you open SOCIALX? (Daily / Several times a week / Weekly / Rarely)
3. What is the biggest thing that currently makes SOCIALX frustrating? (Free text)
4. How important are voice messages? (Essential / Useful / Not needed)
5. Which group-chat upgrades matter most? (Admin roles / Invite links / Pinned messages / Polls / Shared media / Member controls / Mute / Other; choose up to 3)
6. What is missing from group chats today? (Free text)
7. How do you usually upload content? (One photo / Multiple photos / Video / Mixed carousel / Mostly text)
8. Which upload improvements would help most? (Multi-select, crop, reorder, drafts, upload progress, retry, alt text, tags, other)
9. What should make SOCIALX feel distinct from other social apps? (Free text)
10. What should we improve first? (Voice messages / Group chats / Uploading / Feed / Profiles / Performance / Other)
11. How likely are you to recommend SOCIALX to a classmate? (0–10)
12. Anything else? (Optional)

### Survey data and safeguards
- Create survey_definitions and survey_responses tables in a reviewed migration.
- Store only account ID, survey version, structured answers, optional free text and timestamps. Do not collect email, phone, contact list, device fingerprint or chat contents as survey fields.
- Make sensitive free-text prompts optional and display a short privacy notice.
- Restrict raw responses to authorized maintainers; expose only aggregate results in the app.
- Add export and deletion workflow; set a documented retention period.
- Do not claim the survey reached everyone until invitations were delivered; report invited, opened and submitted counts separately.

## 5. Delivery sequence

1. **Identity & survey foundation:** lock tokens, create survey schema/API/UI, run survey to the current user base, review feedback.
2. **Upload experience:** multi-select composer and post_media compatibility migration; test mobile Android and desktop.
3. **Voice messages:** audio upload support, message metadata, recorder/player and expiry cleanup.
4. **Group controls:** membership roles, permissions, invites, pinned messages and gallery.
5. **Calling follow-through:** WebRTC signaling, incoming-call UX, permission states, network recovery and device-to-device tests. STUN-only calling is best-effort; reliable connectivity across restrictive networks may require TURN relay infrastructure and must not be promised as universally free.
6. **Release gate:** CI, migration rehearsal on a Neon branch, API authorization tests, two-device tests, upload failure/retry tests, Android installed-PWA checks, accessibility and privacy review.

## Non-negotiable release rules
- Keep the project ₹0 by default; disclose any optional paid relay/storage costs before enabling them.
- Never reset or destructively alter production data.
- Every migration must be additive, rehearsed on a Neon branch and have a rollback plan.
- No feature is "done" until CI passes and real-device tests are recorded.
- Keep existing messaging, media, 72-hour expiry, safety controls and theme behavior working.
