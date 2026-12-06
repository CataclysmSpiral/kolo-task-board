# Synchronization Experiment Results

## Purpose

This document records the results of the REST-versus-WebSocket synchronization experiment conducted during the development of Kolo, originally introduced as the Real-Time Collaborative Engineering Board.

The experiment compares how different synchronization approaches keep multiple browser sessions updated when board activity happens.

The compared approaches are:

1. Manual refresh baseline
2. HTTP polling
3. WebSocket-based activity updates

This document is connected to:

```text
research/RESEARCH_PLAN.md
research/EXPERIMENT_PLAN.md
```

---

## Research Question

How does WebSocket-based synchronization compare with HTTP polling for keeping a collaborative engineering workflow board updated across multiple users?

---

## Current Implementation State Before Testing

The project currently supports:

- board listing and creation through REST
- column listing and creation through REST
- task listing and creation through REST
- task movement through REST
- board-specific activity history through REST
- board-specific WebSocket activity updates
- real-time activity feed updates across browser tabs
- real-time board/task refresh after activity events
- optional HTTP polling mode in the Activity Feed
- polling request count metric
- last-checked polling timestamp metric
- real-time connection status labels:
  - `Live`
  - `Connecting`
  - `Offline`
  - `Connection issue`

---

## Test Environment

The experiment is performed in the local development environment.

```text
React frontend:       http://localhost:5173
Spring Boot backend:  http://localhost:8080
Docker PostgreSQL:    localhost:5433
WebSocket endpoint:   http://localhost:8080/ws
Board topic:          /topic/boards/{boardId}/activity
```

Docker PostgreSQL is used for database consistency.

---

## Test Board

The test board used for the experiment:

```text
Board: calculating
```

Known workflow columns:

```text
To Do
In Progress
Done
Review
```

Test actions include:

- moving a task between columns
- creating a task
- observing the activity feed
- observing task position changes across browser tabs

---

## Measurement Criteria

The experiment records the following criteria.

### 1. Update Delay

How long it takes for Tab 2 to show an update after an action happens in Tab 1.

### 2. Request Behavior

How many HTTP requests are made during the observation period.

### 3. Manual Refresh Requirement

Whether Tab 2 requires a manual browser refresh to show the latest data.

### 4. User Experience

Whether the update feels automatic and suitable for collaboration.

### 5. Implementation Complexity

How much frontend/backend logic is needed for the synchronization approach.

### 6. Reconnect Behavior

How well the synchronization approach behaves when the backend temporarily stops and restarts.

---

## Test A: Manual REST Refresh

### Procedure

1. Open the application in two browser tabs.
2. Select the same board in both tabs.
3. In Tab 2, set Activity Feed sync mode to `Manual refresh`.
4. In Tab 1, move a task to another column.
5. Observe that Tab 2 does not update automatically.
6. In Tab 2, click `Refresh activity`.
7. Record when the update becomes visible.

### Expected Result

```text
Tab 2 does not update until the user clicks Refresh activity or manually reloads persisted activity.
```

### Actual Result

```text
Tab 2 did not update automatically while Activity Feed sync mode was set to Manual refresh.
After clicking Refresh activity in Tab 2, the latest persisted activity became visible.
```

### Observations

```text
Manual refresh mode provides a clear baseline for the experiment.
No automatic WebSocket or polling update was applied in Tab 2.
The user had to explicitly click Refresh activity to reload persisted activity through REST.
This confirms that manual refresh is simple and reliable, but not suitable for real-time collaboration by itself.
```

### Result Summary

| Scenario | Synchronization Method | Update Delay | Manual Refresh Needed | Notes |
|---|---|---:|---|---|
| Task moved | Manual refresh baseline | User-triggered | Yes | Tab 2 updated only after clicking Refresh activity |

---

## Test B: HTTP Polling

### Procedure

1. Open the application in two browser tabs.
2. Select the same board in both tabs.
3. In Tab 2, set Activity Feed sync mode to `HTTP polling`.
4. Observe that the polling request counter increases every 5 seconds.
5. Observe that the last-checked timestamp updates every 5 seconds.
6. Record the polling request count before the test action.
7. In Tab 1, move or create a task.
8. Observe when Tab 2 updates.
9. Record the polling request count after the update.
10. Record whether manual refresh was needed.

### Expected Result

```text
Tab 2 updates automatically after a polling check.
The update delay depends on where the user action occurs inside the 5-second polling interval.
Polling requests continue even when no activity occurs.
```

### Actual Result

```text
Tab 2 was set to HTTP polling mode.
The task "Review task card styling" was moved from "Review" to "Done" in Tab 1.
Tab 2 updated automatically after approximately 3 seconds.
Manual refresh was not needed.
The polling request count increased from 57 to 58 during the update.
```

### Observations

```text
HTTP polling worked as expected.
The Activity Feed checked for board activity every 5 seconds.
The polling request counter increased by 1 on each polling interval.
The last-checked timestamp updated every 5 seconds.
The update appeared after the next polling check.
In this test, the visible delay was approximately 3 seconds.
This confirms that polling can update another browser tab automatically, but the update timing depends on the polling interval.
```

### Important Note

Polling may sometimes appear almost instant if a polling request happens shortly after the user action.

Example:

```text
Polling interval: every 5 seconds
User action: shortly before next polling request
Visible delay: very small
```

This does not mean polling is event-driven. It means the next scheduled polling request happened soon after the change.

### Result Summary

| Scenario | Synchronization Method | Update Delay | Polling Requests | Manual Refresh Needed | Notes |
|---|---|---:|---:|---|---|
| Task moved | HTTP polling | ~3 seconds | 57 -> 58 | No | Updated automatically after polling check |

---

## Test C: WebSocket-Based Activity Updates

### Procedure

1. Open the application in two browser tabs.
2. Select the same board in both tabs.
3. In both tabs, set Activity Feed sync mode to `WebSocket live`.
4. Confirm both tabs show `Live`.
5. In Tab 1, move or create a task.
6. Observe Tab 2.
7. Record whether activity feed updates immediately.
8. Record whether task/column state updates without manual refresh.

### Expected Result

```text
Tab 2 receives the activity event without manual refresh.
Tab 2 refreshes relevant board state automatically.
The activity feed and task board update across browser tabs.
```

### Actual Result

```text
Tab 2 was set to WebSocket live mode.
The task "Create task from browser" was moved from "Done" to "Review" in Tab 1.
Tab 2 updated almost instantly.
Manual refresh was not needed.
The activity feed updated automatically.
The board/task UI updated automatically.
```

### Observations

```text
WebSocket live mode worked as expected.
The activity feed received the board activity event almost instantly.
The task card physically moved in Tab 2 without manual refresh.
This confirms that WebSocket live mode provides the strongest collaborative experience among the tested modes so far.
```

### Result Summary

| Scenario | Synchronization Method | Update Delay | Manual Refresh Needed | Notes |
|---|---|---:|---|---|
| Task moved | WebSocket live | Almost instant | No | Activity feed and task board updated automatically |

---

## Test D: WebSocket Reconnect Behavior

### Procedure

1. Open the application and select a board.
2. Confirm the Activity Feed status shows `Live`.
3. Stop the backend server.
4. Observe the Activity Feed connection state.
5. Restart the backend server.
6. Observe whether the Activity Feed returns to `Live`.
7. Perform a two-tab update test after reconnect.

### Expected Result

```text
When the backend stops, the Activity Feed shows Connecting.
When the backend starts again, the Activity Feed returns to Live.
After reconnect, cross-tab real-time updates still work.
```

### Actual Result

```text
When the backend was stopped, both browser tabs changed from Live to Connecting.
When the backend was restarted, both browser tabs returned to Live automatically without manual refresh.
After reconnect, the task "Create task from browser" was moved from "Review" to "Done" in Tab 1.
Tab 2 updated almost instantly after the reconnect.
Manual refresh was not needed.
The activity feed updated automatically.
The board/task UI updated automatically.
Both browser tabs kept the Live connection badge after reconnect.
```

### Observations

```text
WebSocket reconnect behavior worked as expected.
The frontend showed Connecting when the backend stopped.
The frontend returned to Live automatically after the backend restarted.
No manual browser refresh was needed to restore the WebSocket connection.
After reconnect, cross-tab real-time activity updates still worked.
This confirms that the current reconnect behavior is suitable for the local experiment scenario.
```

### Result Summary

| Scenario | Connection Behavior | Result | Notes |
|---|---|---|---|
| Backend stopped | Live -> Connecting | Passed | Both tabs showed Connecting |
| Backend restarted | Connecting -> Live | Passed | Both tabs returned to Live automatically |
| Update after reconnect | Real-time update still works | Passed | Tab 2 updated activity and task state almost instantly |

---

## Combined Result Table

| Test | Synchronization Method | Update Delay | Requests/Connection Behavior | Manual Refresh Needed | User Experience |
|---|---|---:|---|---|---|
| A | Manual refresh baseline | User-triggered | User-triggered REST request | Yes | Reliable but not automatic |
| B | HTTP polling | ~3 seconds | Repeated HTTP requests every 5 seconds; request count increased 57 -> 58 | No | Automatic, but delay depends on polling interval |
| C | WebSocket live | Almost instant | Persistent WebSocket connection and pushed events | No | Automatic real-time update across browser tabs |
| D | WebSocket reconnect | Almost instant after reconnect | Live -> Connecting -> Live | No | Reconnected automatically and real-time updates still worked |

---

## Preliminary Interpretation

Based on the completed tests:

- Manual refresh baseline behavior is simple and reliable, but not suitable for collaborative real-time use because another browser session does not update until the user explicitly refreshes activity.
- HTTP polling can update automatically without manual refresh, but the visible delay depends on the polling interval and when the user action happens inside that interval.
- HTTP polling creates repeated requests even when no activity happens.
- WebSocket live updates provided the best collaborative experience in the completed tests so far because the backend pushed activity events to the second browser tab almost instantly.
- WebSocket requires more engineering work, including connection status handling, reconnect behavior, and duplicate event protection.
- REST remains useful as the reliable source for persisted state.
- WebSocket is useful for notifying clients when state has changed.

---

## Screenshot Evidence

Screenshot evidence for the completed experiment is stored in:

```text
research/evidence/screenshots/
```

The screenshot evidence is documented in:

```text
research/evidence/README.md
```

The screenshots support the recorded observations for:

- Test A manual refresh baseline
- Test B HTTP polling
- Test C WebSocket live updates
- Test D WebSocket reconnect behavior

The screenshots show the synchronization modes, polling metrics, manual refresh behavior, WebSocket live state, and reconnect states.

---

## Known Limitations

The experiment is performed locally, not in a deployed production environment.

Experiment-time limitations:

- the experiment was performed before authenticated multi-user board access was added;
- the WebSocket test used a shared board-specific topic;
- board membership authorization was not implemented;
- no external production-grade WebSocket message broker was used;
- timing measurements may be approximate;
- HTTP polling used a 5-second interval;
- WebSocket events triggered REST refreshes for persisted board state.

Post-experiment implementation update:

- profile, search, board, membership, column, task, and Activity routes require JWT authentication
- board lists include boards owned by or shared with the authenticated account
- board editing, deletion, and membership administration are owner-only
- board lookup, column workflows, task workflows, and board-specific Activity allow the owner or an approved member
- persisted Activity identifies the account that performed each operation
- historical Activity resolves the actor's current display name
- STOMP `CONNECT` frames require JWT authentication
- participant-targeted private user destinations replaced shared Activity topics
- membership addition and removal persist `MEMBER_ADDED` and `MEMBER_REMOVED` Activity
- membership changes publish targeted board-list notifications
- removed accounts lose backend access immediately
- revoked board cards and selected-board state are cleaned automatically
- same-account and shared-member real-time updates were verified
- unrelated-account REST and WebSocket isolation was verified
- same-column Move up and Move down ordering uses contiguous task positions
- the final environment uses three-service Docker Compose startup and deterministic demo data

These capabilities were implemented after the experiment and are not part of the original synchronization measurements or screenshot evidence.

---

## Post-Experiment Security and Collaboration Evolution

The original experiment measured synchronization behavior using the shared board-specific topic available at that time:

```text
/topic/boards/{boardId}/activity
```

After the experiment, the application moved to JWT-authenticated, participant-targeted private destinations:

```text
/user/queue/activity
/user/queue/boards/{boardId}/activity
```

The current Kolo product adds:

- responsive Login and Registration
- JWT-authenticated REST and STOMP communication
- account profile and display-name updates
- current display names in historical Activity
- authenticated workspace search
- authoritative board ownership
- owner-managed shared-board membership
- owner-or-member collaboration access
- actor-attributed Activity history
- persisted `MEMBER_ADDED` and `MEMBER_REMOVED` Activity
- participant-targeted private delivery
- automatic revoked-board and selected-board cleanup
- same-account and shared-member synchronization
- same-column Move up and Move down task ordering
- normalized contiguous task positions
- full-stack Docker Compose startup
- deterministic Docker demo data
- unrelated-account isolation

The account-specific queue supports board-list and membership-change synchronization. The board-specific queue supports Activity and board-state synchronization for authorized participants.

Three-account acceptance testing distinguished:

```text
Account A: authoritative board owner
Account B: approved board member
Account C: unrelated account
```

The testing verified that owner and member operations synchronize across authorized sessions, while the unrelated account remains isolated.

Membership removal revokes backend access immediately, persists `MEMBER_REMOVED` Activity, sends a global notification to the removed account, reloads the affected account's accessible boards, removes the revoked board card, and clears selected-board state.

This later product evolution does not invalidate the synchronization comparison. WebSocket delivery remains backend-pushed, HTTP polling remains interval-based, and manual refresh remains user-triggered.

---

## Conclusion

Final conclusion:

```text
The completed experiment shows that manual refresh is reliable but not suitable for collaborative real-time use because another browser session does not update until the user explicitly refreshes activity.

HTTP polling improves the experience by updating automatically without manual refresh, but updates depend on the polling interval and repeated HTTP requests continue even when no activity occurs.

WebSocket live mode provided the strongest collaborative experience in this local experiment. Activity events and board/task updates appeared almost instantly across browser tabs, and reconnect behavior worked after the backend was stopped and restarted.

REST remains useful as the reliable source for persisted state, while WebSocket is more suitable for notifying connected clients when board activity changes.
```

---

## Current Outcome

The synchronization experiment is complete for the documented local-development scope.

The original measurements and screenshots remain preserved as experiment evidence. They demonstrate manual refresh, HTTP polling, WebSocket live updates, and reconnect behavior.

The evidence does not demonstrate the later authentication, ownership, membership, Activity attribution, participant-targeted delivery, profile, workspace-search, normalized-ordering, session-expiration, operation-feedback, Docker, or demo capabilities.

Completed outputs:

- manual refresh baseline result recorded
- HTTP polling result recorded
- WebSocket live-update result recorded
- WebSocket reconnect result recorded
- combined result table completed
- all eight required screenshots added in `research/evidence/screenshots/`
- evidence scope documented in `research/evidence/README.md`
- final research report documented in `research/RESEARCH_REPORT.md`

Post-experiment Kolo functionality was verified separately through automated tests, multi-account acceptance testing, and Docker runtime verification.

Further investigation beyond the completed Kolo portfolio scope could examine:

- deployed-environment timing measurements
- more precise timestamp-based measurements
- larger authenticated multi-user synchronization scenarios
- concurrent-update conflict experiments
- external-broker behavior in a multi-instance deployment
- synchronization behavior across horizontally scaled backend instances
- long-duration reconnect and message-loss experiments
