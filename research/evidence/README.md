# Research Evidence

This folder stores visual evidence for the synchronization experiment in the Real-Time Collaborative Engineering Board project.

The screenshots in this folder support the experiment results documented in:

```text
research/EXPERIMENT_RESULTS.md
research/RESEARCH_REPORT.md
```

The goal is to keep research evidence separate from general project documentation screenshots.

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

## Recommended Screenshot List

Use clear, descriptive filenames.

Recommended screenshots:

```text
test-a-manual-refresh-mode.png
test-a-after-refresh-activity.png
test-b-http-polling-metrics.png
test-b-after-polling-update.png
test-c-websocket-live-mode.png
test-c-websocket-live-update.png
test-d-websocket-connecting.png
test-d-websocket-live-after-reconnect.png
```

---

## Screenshot Purpose

### Test A: Manual Refresh Baseline

These screenshots should show that the Activity Feed can be placed in `Manual refresh` mode and that updates only appear after the user clicks `Refresh activity`.

Suggested screenshots:

```text
test-a-manual-refresh-mode.png
test-a-after-refresh-activity.png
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

Suggested screenshots:

```text
test-b-http-polling-metrics.png
test-b-after-polling-update.png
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

Suggested screenshots:

```text
test-c-websocket-live-mode.png
test-c-websocket-live-update.png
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

Suggested screenshots:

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

Screenshots are supporting evidence.

The main research explanation remains in:

```text
research/RESEARCH_REPORT.md
```

The detailed experiment observations remain in:

```text
research/EXPERIMENT_RESULTS.md
```

Screenshots should not replace written results. Screenshots should support and verify the written observations.

---

## Current Evidence Status

Current required screenshots:

- [ ] Test A manual refresh mode
- [ ] Test A after clicking Refresh activity
- [ ] Test B HTTP polling metrics
- [ ] Test B after polling update
- [ ] Test C WebSocket live mode
- [ ] Test C WebSocket live update
- [ ] Test D WebSocket Connecting state
- [ ] Test D WebSocket Live after reconnect

---

## Notes

If screenshots are added later, also update this README checklist.

If screenshot filenames change, update this file so future readers can understand what each screenshot proves.
