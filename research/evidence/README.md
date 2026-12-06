# Research Evidence

This folder stores visual evidence for the synchronization experiment conducted during the development of Kolo, a real-time collaborative task board. The project was originally introduced as the Real-Time Collaborative Engineering Board when the experiment was performed.

The screenshots in this folder support the experiment results documented in:

```text
research/EXPERIMENT_RESULTS.md
research/RESEARCH_REPORT.md
```

The goal is to keep research evidence separate from general project documentation screenshots.

## Evidence Scope

These screenshots preserve the application state used during the original synchronization experiment.

The screenshots demonstrate:

- manual-refresh behavior;
- HTTP polling behavior and metrics;
- WebSocket live updates across browser tabs;
- WebSocket reconnect behavior.

The original experiment was completed before the secured collaboration architecture was introduced. At experiment time, WebSocket activity used a shared board-specific topic:

```text
/topic/boards/{boardId}/activity
```

The secured collaboration architecture was implemented after the experiment. The current product uses JWT-authenticated STOMP connections and participant-targeted private user destinations:

```text
/user/queue/activity
/user/queue/boards/{boardId}/activity
```

The account-specific queue supports board-list and membership-change synchronization. The board-specific queue supports actor-attributed activity and board-state synchronization for authorized owners and members.

This later architecture preserves the experiment's backend-pushed synchronization principle without changing the historical experiment results.

The existing screenshots remain valid evidence for the synchronization comparison because the tested distinction remains unchanged:

```text
Manual refresh
    -> user-triggered synchronization

HTTP polling
    -> interval-triggered synchronization

WebSocket
    -> backend-pushed synchronization
```

The screenshots should not be interpreted as evidence of:

- JWT authentication
- the final Kolo Login and Registration experience
- authoritative board ownership
- owner-managed board membership
- owner-or-member collaboration authorization
- actor-attributed Activity history
- persisted `MEMBER_ADDED` and `MEMBER_REMOVED` Activity
- participant-targeted private WebSocket delivery
- unrelated-account REST or WebSocket isolation
- automatic revoked-board cleanup
- account profile and display-name updates
- current display names in historical Activity
- authenticated workspace search
- same-column Move up and Move down task ordering
- normalized contiguous task positions
- frontend session-expiration handling
- semantic operation feedback
- full-stack Docker Compose startup
- the deterministic Docker demo environment

Those capabilities were implemented after the original synchronization experiment and verified separately through automated tests and multi-account acceptance testing.

The current Kolo product uses an authoritative owner, approved members, persisted membership Activity, participant-targeted delivery, and unrelated-account isolation. These later capabilities must not be presented as though they existed during the original experiment.

---

## Folder Structure

```text
research/evidence/
├── README.md
└── screenshots/
```

Screenshots should be placed inside:

```text
research/evidence/screenshots/
```

---

## Screenshot List

Use clear, descriptive filenames.

Current screenshots:

```text
test-a-manual-refresh-mode.png
test-a-two-tab-manual-refresh-after-click.png
test-b-http-polling-metrics.png
test-b-two-tab-polling-update.png
test-c-websocket-live-mode.png
test-c-two-tab-websocket-live-update.png
test-d-websocket-connecting.png
test-d-websocket-live-after-reconnect.png
```

---

## Screenshot Purpose

### Test A: Manual Refresh Baseline

These screenshots should show that the Activity Feed can be placed in `Manual refresh` mode and that updates only appear after the user clicks `Refresh activity`.

Screenshots:

```text
test-a-manual-refresh-mode.png
test-a-two-tab-manual-refresh-after-click.png
```

Evidence supported:

```text
Manual refresh is reliable but user-triggered.
Another browser session does not update automatically.
```

---

### Test B: HTTP Polling

These screenshots should show the Activity Feed in `HTTP polling` mode, including:

- `Polling 5s` status badge
- polling request count
- last-checked timestamp

Screenshots:

```text
test-b-http-polling-metrics.png
test-b-two-tab-polling-update.png
```

Evidence supported:

```text
HTTP polling updates automatically without manual refresh.
Polling sends repeated requests every 5 seconds.
Update delay depends on the polling interval.
```

---

### Test C: WebSocket Live Updates

These screenshots should show the Activity Feed in `WebSocket live` mode with the `Live` status badge.

Screenshots:

```text
test-c-websocket-live-mode.png
test-c-two-tab-websocket-live-update.png
```

Evidence supported:

```text
WebSocket live mode receives backend-pushed activity events.
Another browser session updates almost instantly.
Manual refresh is not needed.
```

---

### Test D: WebSocket Reconnect Behavior

These screenshots should show the connection status changing during backend stop/start testing.

Screenshots:

```text
test-d-websocket-connecting.png
test-d-websocket-live-after-reconnect.png
```

Evidence supported:

```text
When the backend stops, the frontend shows Connecting.
When the backend restarts, the frontend returns to Live.
Real-time updates still work after reconnect.
```

---

## Screenshot Naming Rules

Use lowercase filenames.

Use hyphens instead of spaces.

Good examples:

```text
test-b-http-polling-metrics.png
test-d-websocket-live-after-reconnect.png
```

Avoid vague names:

```text
screenshot1.png
image.png
test.png
```

---

## How Screenshots Should Be Used

Screenshots are supporting evidence for the completed synchronization experiment.

The main research explanation remains in:

```text
research/RESEARCH_REPORT.md
```

The detailed experiment observations remain in:

```text
research/EXPERIMENT_RESULTS.md
```

Screenshots should not replace written results. Screenshots support and verify the written observations by showing the Activity Feed synchronization modes, polling metrics, manual refresh behavior, WebSocket live state, and reconnect states.

---

## Current Evidence Status

All eight required synchronization-experiment screenshots are present:

- [x] Test A manual refresh mode — `screenshots/test-a-manual-refresh-mode.png`
- [x] Test A after clicking Refresh activity — `screenshots/test-a-two-tab-manual-refresh-after-click.png`
- [x] Test B HTTP polling metrics — `screenshots/test-b-http-polling-metrics.png`
- [x] Test B after polling update — `screenshots/test-b-two-tab-polling-update.png`
- [x] Test C WebSocket live mode — `screenshots/test-c-websocket-live-mode.png`
- [x] Test C WebSocket live update — `screenshots/test-c-two-tab-websocket-live-update.png`
- [x] Test D WebSocket Connecting state — `screenshots/test-d-websocket-connecting.png`
- [x] Test D WebSocket Live after reconnect — `screenshots/test-d-websocket-live-after-reconnect.png`

These files document synchronization behavior only. They are not evidence for later authentication, membership, Activity attribution, access control, workspace search, profile updates, normalized task ordering, full-stack Docker, or deterministic demo milestones.

---

## Notes

The current screenshot evidence set covers Test A, Test B, Test C, and Test D from the original synchronization experiment.

The evidence set intentionally preserves experiment-time application behavior. Existing screenshots must not be renamed or presented as proof of later authentication, ownership, membership, actor-attribution, or participant-targeted delivery.

If separate post-experiment evidence is added, use clearly named files that distinguish it from the original synchronization experiment, for example:

```text
kolo-login-registration.png
kolo-demo-access-dialog.png
security-three-account-isolation.png
membership-add-activity-and-board-sync.png
membership-remove-activity-and-revocation-cleanup.png
shared-member-realtime-column-update.png
activity-current-display-name.png
workspace-search-access-isolation.png
task-move-up-down-ordering.png
docker-three-service-health.png
session-expiration-cleanup.png
```

Post-experiment evidence should document the authoritative owner, approved member, and unrelated account separately. Membership-removal evidence should distinguish immediate backend access revocation, the persisted `MEMBER_REMOVED` Activity event, affected-account board-list synchronization, and automatic selected-board cleanup.

If additional synchronization screenshots are added, update this README checklist.

If screenshot filenames change, update this file so future readers can understand exactly what each screenshot demonstrates.
