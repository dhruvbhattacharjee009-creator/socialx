# SOCIALX Calling — Implementation Specification

Status: Discovery complete; implementation not yet present
Audit date: 2026-12-25

## Existing-state finding

The current source has no calling implementation:
- No `RTCPeerConnection` usage.
- No `navigator.mediaDevices.getUserMedia` usage.
- No call-related API routes.
- No call or call-signal tables in the live Neon production database.
- The direct-message header has no voice/video call controls.

Therefore this is a new feature build, not a repair of an existing call engine. Do not add decorative call buttons that do nothing.

## Initial release scope

Implement one-to-one voice and video calls from direct-message conversations. Group calls are explicitly out of the first release.

### User experience
- Voice call and video call buttons in the direct-message header.
- Outgoing state: calling, ringing, connecting.
- Incoming call prompt with caller identity and voice/video type.
- Accept and decline actions.
- In-call controls: mute microphone, toggle camera, switch camera where supported, end call.
- Connection state: connecting, connected, reconnecting, failed, ended.
- Permission-denied and unavailable-device explanations.
- If the browser is unsupported or not using a secure context, show a useful explanation.
- Prevent a second active call from being started by either participant.
- Handle missed, rejected, cancelled and ended calls.
- Never auto-answer or automatically activate microphone/camera.

## Proposed technical architecture

### Media
- Use browser WebRTC `RTCPeerConnection` for peer-to-peer audio/video.
- Request camera/microphone only after a deliberate user action.
- Stop every local media track when a call ends or is cancelled.
- Use a free public STUN server for initial connectivity discovery.
- Do not promise universal connectivity: without a TURN relay, some restrictive networks and symmetric NATs will fail. A reliable TURN relay needs a separately hosted service and may have cost. Do not silently introduce a paid dependency.

### Signaling
- Use the existing authenticated Next.js API and Neon database for call setup and WebRTC signaling only. Media should not pass through the Next.js API.
- Add short-lived call-session rows and append-only signaling events for offer, answer, ICE candidate, accept, reject, cancel and end.
- Poll signaling at a modest interval with a cursor, stop polling after terminal call state, and clean up expired calls.
- Authorize every operation by checking signed-in identity, direct-conversation membership, participant identity, and block status.
- Validate call type, event type, payload size and state transitions.
- Do not accept arbitrary user IDs from the client as proof of identity.
- Store no media recordings.

### Database migration
Proposed additive tables:
1. `calls`: UUID, conversation ID, caller ID, callee ID, media type, status, created/updated/expiry/ended timestamps.
2. `call_signals`: monotonic event ID, call ID, sender ID, event type, JSON payload, created timestamp.

Indexes should support active-call lookup by callee/status and event polling by call ID/event ID. Expired signaling rows should be removed by a bounded cleanup query or existing scheduled cleanup mechanism.

Do not apply schema changes directly to production without first preparing and testing an additive migration on a temporary Neon branch, then verifying the parent schema and explicitly completing the migration.

## Privacy and safety
- Show a clear microphone/camera permission explanation.
- Camera and microphone remain off until the user presses call/accept.
- No background recording.
- Do not expose ICE credentials or sensitive signaling data in logs.
- Calls are only available to members of the existing direct conversation.
- Respect user blocks and handle a block that occurs during an active call.
- Provide a clear end-call control and stop media tracks on unmount/navigation.

## Implementation sequence
1. Add and test the additive Neon migration on a temporary branch.
2. Add authenticated call creation, incoming-call lookup and signaling API routes.
3. Add a reusable WebRTC call controller with strict cleanup and connection-state handling.
4. Integrate call buttons and active-call UI into the direct-message header.
5. Add incoming-call listener and prompt while the user is signed in.
6. Test two separate browsers/devices, voice and video, permissions, decline, cancel, disconnect, refresh and mobile PWA.
7. Verify STUN-only limitations and document known network restrictions.
8. Deploy only after typecheck/build and manual two-party tests pass.

## Acceptance criteria
- Two signed-in users in the same direct conversation can establish a voice call on supported networks.
- Video call can be accepted and camera can be toggled.
- Incoming prompt identifies caller and call type.
- Reject, cancel and end are reflected on both sides.
- Microphone/camera permissions are requested only after user action.
- Local tracks are stopped after all terminal states.
- Unauthorized users cannot read or alter call sessions/signals.
- Group chats do not display active call controls in v1.
- A network where STUN-only connectivity fails displays a recoverable failure message rather than hanging indefinitely.
- Existing messaging, theme and 72-hour expiry behavior remain unchanged.
