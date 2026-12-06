# Synchronization Experiment Plan

## Purpose

This experiment plan defines how the project now presented as Kolo, originally introduced as the Real-Time Collaborative Engineering Board, compared REST/polling-style synchronization with WebSocket-based synchronization.

The goal is to understand which approach is more suitable for keeping multiple browser sessions updated when board activity happens, such as creating tasks, moving tasks, creating columns, or creating boards.

This document prepared the project for the completed experiment and final research report. The measured results are recorded in `research/EXPERIMENT_RESULTS.md`, and the final report is documented in `research/RESEARCH_REPORT.md`.

---

## Research Question

How does WebSocket-based synchronization compare with HTTP polling for keeping a collaborative engineering workflow board updated across multiple users?

---

## Background

The project currently supports both persisted REST-based data access and WebSocket-based real-time activity notifications.

REST APIs are used to load and modify persisted board state:

```text
GET /api/boards
POST /api/boards
GET /api/boards/{boardId}/columns
POST /api/boards/{boardId}/columns
GET /api/columns/{columnId}/tasks
POST /api/columns/{columnId}/tasks
PATCH /api/tasks/{taskId}/move
GET /api/boards/{boardId}/activity
```

At the time of the synchronization experiment, WebSocket/STOMP used the following endpoint and shared board-specific destination:

```text
/ws
/topic/boards/{boardId}/activity
```

The experiment-time frontend used WebSocket messages to update the activity feed and refresh relevant board state across browser tabs.

This destination records the architecture used during the experiment. It should not be interpreted as the final secured product destination.

---

## Compared Synchronization Approaches

### Approach 1: Manual REST Refresh

In this approach, the Activity Feed uses the built-in `Manual refresh` sync mode. A browser only sees new board activity after the user clicks the refresh button or manually reloads persisted activity through REST.

Expected behavior:

- simple implementation
- no persistent WebSocket connection
- poor real-time collaboration experience
- update delay depends on user action

### Approach 2: HTTP Polling

In this approach, the frontend periodically asks the backend for updated board activity.

Example:

`GET /api/boards/{boardId}/activity` every 5 seconds

Expected behavior:

- easier than WebSocket
- automatic updates without manual refresh
- repeated requests even when no activity happens
- update delay depends on polling interval
- possible extra backend/network load

### Approach 3: WebSocket-Based Activity Updates

In the experiment-time implementation, the frontend subscribed to shared board-specific WebSocket activity events.

Experiment-time destination:

```text
/topic/boards/{boardId}/activity
```

Expected behavior:

- the backend sends activity events when changes happen;
- browser sessions update without manual refresh;
- the approach provides a better collaborative experience;
- the implementation requires connection lifecycle handling;
- the implementation requires reconnect and duplicate-event handling.

The experiment evaluates push-based synchronization behavior. Authentication and cross-account authorization were outside the original experiment scope.

---

## Hypothesis

WebSocket-based synchronization will provide a better collaborative experience than manual refresh or HTTP polling because updates can be delivered to connected browser sessions immediately after backend activity events are recorded.

However, WebSocket synchronization is expected to be more complex to implement because the frontend must handle connection status, reconnect behavior, duplicate events, and state refresh after real-time notifications.

---

## What Will Be Measured

The experiment will compare the synchronization approaches using the following criteria.

### 1. Update Delay

How long it takes for a second browser tab to show an update after an action happens in the first browser tab.

Example action:

```text
Tab 1 moves a task from "To Do" to "Review"
```

Measured result:

```text
Time until Tab 2 shows the activity event and updated task position
```

### 2. Number of Requests

How many HTTP requests are sent during a fixed test period.

Example period:

```text
1 minute with 2 browser tabs open
```

This is important because polling can create repeated requests even when no data changes.

### 3. User Experience

Whether the second browser tab updates automatically and whether the user needs to refresh.

Observed behavior:

```text
manual refresh required
automatic activity update
automatic task/column refresh
```

### 4. Implementation Complexity

How much frontend/backend logic is needed to support the synchronization approach.

Examples:

- REST refresh is simple.
- Polling needs intervals and cleanup.
- WebSocket needs STOMP/SockJS setup, connection states, reconnect handling, and duplicate event protection.

### 5. Reliability During Reconnect

How the approach behaves when the backend temporarily stops and starts again.

For WebSocket:

```text
Live -> Connecting -> Live
```

---

## Test Environment

The experiment will use the local development environment.

```text
React frontend:                  http://localhost:5173
Spring Boot backend:             http://localhost:8080
Docker PostgreSQL:               localhost:5433
WebSocket endpoint:              http://localhost:8080/ws
Experiment-time board topic:     /topic/boards/{boardId}/activity
```

The topic shown above records the implementation used when the experiment was performed. The secured product architecture was added afterward.

Docker PostgreSQL is used for database consistency.

---

## Test Data

The existing board named `calculating` can be used for testing because it already contains columns and tasks.

Example board structure:

```text
Board: calculating

Columns:
- To Do
- In Progress
- Done
- Review
```

Test actions can include:

- creating a task
- moving a task between columns
- creating a column
- creating a board

---

## Experiment Procedure

### Test A: Manual REST Refresh

1. Open the app in two browser tabs.
2. Select the same board in both tabs.
3. In Tab 2, set the Activity Feed sync mode to `Manual refresh`.
4. In Tab 1, move a task to another column.
5. Observe that Tab 2 does not update automatically.
6. In Tab 2, click `Refresh activity`.
7. Record when the update becomes visible.

Expected result:

```text
Tab 2 does not update until the user clicks Refresh activity or manually reloads persisted activity.
```

### Test B: HTTP Polling

This test can now be performed using the built-in HTTP polling mode in the Activity Feed.

Test procedure:

1. Open the app in two browser tabs.
2. Set the Activity Feed sync mode to `HTTP polling`.
3. Observe the 5-second polling interval, polling request count, and last-checked time.
4. In Tab 1, create or move a task.
5. Measure how long Tab 2 takes to show the update.
6. Count how many polling requests are made during the test window.

Expected result:

```text
Tab 2 updates automatically, but delay depends on polling interval.
Repeated HTTP requests happen even when no activity occurs.
```

### Test C: WebSocket Synchronization

1. Open the app in two browser tabs.
2. Select the same board in both tabs.
3. Confirm both tabs show the activity connection status as `Live`.
4. In Tab 1, create or move a task.
5. Observe Tab 2.
6. Record whether the activity feed updates immediately.
7. Record whether the board task state updates without manual refresh.
8. Stop and restart the backend to observe reconnect behavior.

Expected result:

```text
Tab 2 receives the activity event without manual refresh.
Tab 2 refreshes relevant board state automatically.
Connection status changes from Live to Connecting and back to Live after backend restart.
```

---

## Result Table Template

| Scenario | Synchronization Method | Update Delay | Requests Sent | Manual Refresh Needed | Notes |
|---|---|---:|---:|---|---|
| Task moved | Manual refresh | TBD | TBD | Yes | Update visible only after refresh |
| Task moved | HTTP polling | TBD | TBD | No | Delay depends on polling interval |
| Task moved | WebSocket | TBD | TBD | No | Activity event arrives immediately |

---

## Expected Findings

Expected outcome:

- Manual refresh is simple but unsuitable for collaboration.
- Polling improves automatic updates but creates repeated HTTP requests.
- WebSocket provides the best collaborative experience for board activity because updates are pushed to connected clients.
- WebSocket requires additional engineering work for connection lifecycle, reconnect behavior, and duplicate event handling.

---

## Known Limitations

The experiment will be performed in a local development environment, not a production deployment.

Experiment-time limitations:

- the synchronization experiment did not test authenticated multi-user sessions;
- the experiment used shared board-specific WebSocket topics;
- board membership authorization was not implemented;
- no production-grade external message broker was used;
- formal measurements were recorded in the local development environment;
- timing measurements may be approximate unless browser performance tools or custom timestamps are added;
- WebSocket notifications used REST clients to reload persisted board state.

Post-experiment implementation update:

- profile, search, board, membership, column, task, and Activity APIs are JWT-protected
- board lists include boards owned by or shared with the authenticated account
- board editing, deletion, and membership administration are owner-only
- board lookup, column workflows, task workflows, and board-specific Activity allow the owner or an approved member
- persisted Activity identifies the account that performed each operation
- historical Activity resolves the actor's current display name
- STOMP connections require JWT authentication
- shared Activity topics were replaced by participant-targeted `/user/queue/...` destinations
- membership addition and removal persist `MEMBER_ADDED` and `MEMBER_REMOVED` Activity
- membership changes publish targeted board-list notifications
- removed accounts lose backend access immediately
- revoked board cards and selected-board state are cleaned automatically
- same-account and shared-member real-time updates were verified
- unrelated-account REST and WebSocket isolation was verified
- same-column Move up and Move down ordering uses contiguous task positions
- the final environment uses three-service Docker Compose startup and deterministic demo data

These items describe Kolo's evolution after the experiment and are not part of the original experimental evidence.

---

## Success Criteria

This experiment preparation is successful when:

- the comparison criteria are clear
- test scenarios are defined
- result table format is ready
- REST, polling, and WebSocket approaches are clearly separated
- the project is ready for actual measurement work

---

## Post-Experiment Security and Collaboration Evolution

After the synchronization experiment was completed, the application retained the WebSocket push model while adding a secured collaboration architecture.

Current private destinations:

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
- participant-targeted private WebSocket delivery
- automatic revoked-board and selected-board cleanup
- same-account and shared-member synchronization
- same-column Move up and Move down task ordering
- normalized contiguous task positions
- full-stack Docker Compose startup
- deterministic Docker demo data
- unrelated-account isolation

The account-specific queue supports board-list and membership-change synchronization. The board-specific queue supports Activity and board-state synchronization for authorized participants.

This later product evolution does not alter the original experiment results. The experiment compared manual refresh, periodic HTTP polling, and backend-pushed WebSocket synchronization using the experiment-time shared topic.

The current architecture preserves the same push-based synchronization principle while applying stronger authentication, authorization, attribution, ordering, persistence, and delivery rules.

## Current Outcome

The planned synchronization experiment has been completed for the documented local-development scope.

Measured results are recorded in:

```text
research/EXPERIMENT_RESULTS.md
```

Completed outputs:

- manual refresh baseline result recorded
- HTTP polling result recorded
- WebSocket live-update result recorded
- WebSocket reconnect result recorded
- combined experiment results documented in `research/EXPERIMENT_RESULTS.md`
- final interpretation documented in `research/RESEARCH_REPORT.md`
- all eight required screenshots documented in `research/evidence/README.md`

The original experiment evidence demonstrates synchronization behavior only. It does not demonstrate the later authentication, membership, Activity attribution, participant-targeted delivery, profile, search, normalized-ordering, Docker, or demo capabilities.

The later Kolo implementation was verified separately through automated tests, multi-account acceptance testing, and Docker runtime verification.

Further investigation beyond the completed Kolo portfolio scope could examine:

- deployed-environment timing measurements
- larger authenticated multi-user synchronization scenarios
- more precise timestamp-based delay measurements
- concurrent-update conflict experiments
- external-broker behavior in a multi-instance deployment
- synchronization behavior across horizontally scaled backend instances
- long-duration reconnect and message-loss experiments
