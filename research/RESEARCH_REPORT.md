# Research Report: REST Polling vs WebSocket Synchronization

## Project

Real-Time Collaborative Engineering Board

## Research Topic

Comparing manual refresh, HTTP polling, and WebSocket-based synchronization for keeping a collaborative engineering workflow board updated across multiple browser sessions.

---

## 1. Introduction

The Real-Time Collaborative Engineering Board is a full-stack web application designed to support board-based engineering workflows. Users can create boards, create workflow columns, create tasks, move tasks between columns, and view activity history.

A key goal of the project is to support collaboration. In a collaborative board, changes made in one browser session should become visible in another browser session without requiring users to manually reload the page.

To investigate this, the project compares three synchronization approaches:

1. Manual refresh baseline
2. HTTP polling
3. WebSocket-based activity updates

The purpose of this research is to understand how these approaches differ in update behavior, user experience, request behavior, and implementation complexity.

---

## 2. Research Question

How does WebSocket-based synchronization compare with HTTP polling for keeping a collaborative engineering workflow board updated across multiple users?

---

## 3. Research Context

The project uses a Spring Boot backend, PostgreSQL database, and React TypeScript frontend.

The backend exposes REST APIs for persisted board data and activity history. It also provides a WebSocket/STOMP endpoint for real-time activity updates.

REST APIs are used for persisted state:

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

This destination records the experiment-time architecture. The secured owner-specific WebSocket architecture was implemented after the experiment.

The frontend Activity Feed supports three synchronization modes:

```text
Manual refresh
HTTP polling
WebSocket live
```

These modes make it possible to compare different synchronization strategies inside the same application.

---

## 4. Compared Synchronization Approaches

### 4.1 Manual Refresh Baseline

Manual refresh mode is the simplest synchronization approach.

In this mode, the browser does not receive automatic updates. The user must explicitly click `Refresh activity` to reload persisted activity through the REST API.

This mode provides a baseline for comparison because it shows what happens when synchronization depends entirely on user action.

Expected characteristics:

- simple implementation
- reliable REST-based reload
- no automatic updates
- poor collaboration experience
- user must manually refresh to see changes

---

### 4.2 HTTP Polling

HTTP polling mode automatically checks for board activity every 5 seconds.

In this mode, the frontend periodically sends:

```text
GET /api/boards/{boardId}/activity
```

The Activity Feed displays:

- polling request count
- last-checked timestamp
- `Polling 5s` status badge

Expected characteristics:

- automatic updates without manual refresh
- easier to implement than WebSocket
- repeated HTTP requests even when no activity occurs
- update delay depends on polling interval
- can sometimes appear almost instant if a polling request happens shortly after a user action

---

### 4.3 WebSocket Live Updates

During the experiment, WebSocket live mode subscribed to shared board-specific activity events.

The frontend connected to:

```text
/ws
```

Experiment-time subscription:

```text
/topic/boards/{boardId}/activity
```

When backend activity occurred, the backend broadcast an event. The frontend received the event, updated the Activity Feed, and refreshed relevant board and task state through the existing REST API clients.

This section documents the synchronization mechanism tested during the experiment. JWT-authenticated STOMP connections and private user destinations were implemented afterward.

Expected characteristics:

- automatic updates
- near-instant activity notification
- better collaborative experience
- more complex implementation
- requires connection state handling
- requires reconnect behavior
- requires duplicate event protection

---

## 5. Implementation Summary

The application already had REST-based board, column, task, and activity APIs before the synchronization experiment was performed.

The following frontend synchronization features were implemented for the experiment:

### Manual refresh mode

Manual refresh mode disables automatic synchronization for the Activity Feed. The user must click `Refresh activity` to reload persisted activity.

### HTTP polling mode

HTTP polling mode checks board activity every 5 seconds. It displays polling request count and last-checked time so polling behavior is visible during testing.

### WebSocket live mode

WebSocket live mode subscribes to board-specific activity events. It updates the Activity Feed and refreshes board/task UI when backend activity events are received.

### Reconnect behavior

The WebSocket connection status is displayed with user-friendly states:

```text
Live
Connecting
Offline
Connection issue
```

When the backend stops, the frontend shows `Connecting`. When the backend restarts, the frontend returns to `Live` without manual browser refresh.

---

## 6. Experiment Method

The experiment used two browser tabs connected to the same local application.

Test environment:

```text
React frontend:                  http://localhost:5173
Spring Boot backend:             http://localhost:8080
Docker PostgreSQL:               localhost:5433
WebSocket endpoint:              http://localhost:8080/ws
Experiment-time board topic:     /topic/boards/{boardId}/activity
```

Test board:

```text
Board: calculating
```

The experiment focused on moving tasks between columns and observing how quickly another browser tab showed the update.

The experiment measured:

- update delay
- whether manual refresh was needed
- request/connection behavior
- whether Activity Feed updated
- whether board/task UI updated
- reconnect behavior

---

## 7. Experiment Results

### 7.1 Test A: Manual Refresh Baseline

Procedure:

1. Open the application in two browser tabs.
2. Select the same board in both tabs.
3. In Tab 2, set Activity Feed sync mode to `Manual refresh`.
4. In Tab 1, move a task to another column.
5. Observe Tab 2.
6. In Tab 2, click `Refresh activity`.

Result:

```text
Tab 2 did not update automatically while Activity Feed sync mode was set to Manual refresh.
After clicking Refresh activity in Tab 2, the latest persisted activity became visible.
```

Observation:

```text
Manual refresh mode provides a clear baseline.
No automatic WebSocket or polling update was applied in Tab 2.
The user had to explicitly click Refresh activity.
Manual refresh is simple and reliable, but not suitable for real-time collaboration by itself.
```

Summary:

| Scenario | Synchronization Method | Update Delay | Manual Refresh Needed | Notes |
|---|---|---:|---|---|
| Task moved | Manual refresh baseline | User-triggered | Yes | Tab 2 updated only after clicking Refresh activity |

---

### 7.2 Test B: HTTP Polling

Procedure:

1. Open the application in two browser tabs.
2. Select the same board in both tabs.
3. In Tab 2, set Activity Feed sync mode to `HTTP polling`.
4. Observe that polling request count increases every 5 seconds.
5. Observe that last-checked timestamp updates every 5 seconds.
6. Record the polling request count before the test action.
7. In Tab 1, move a task.
8. Observe when Tab 2 updates.
9. Record the polling request count after the update.

Action:

```text
Moved task "Review task card styling" from "Review" to "Done".
```

Result:

```text
Tab 2 was set to HTTP polling mode.
Tab 2 updated automatically after approximately 3 seconds.
Manual refresh was not needed.
The polling request count increased from 57 to 58 during the update.
```

Observation:

```text
HTTP polling worked as expected.
The Activity Feed checked for board activity every 5 seconds.
The polling request counter increased by 1 on each polling interval.
The last-checked timestamp updated every 5 seconds.
The update appeared after the next polling check.
The visible delay was approximately 3 seconds.
```

Important note:

```text
Polling may sometimes appear almost instant if a polling request happens shortly after the user action.
This does not mean polling is event-driven.
It means the next scheduled polling request happened soon after the change.
```

Summary:

| Scenario | Synchronization Method | Update Delay | Polling Requests | Manual Refresh Needed | Notes |
|---|---|---:|---:|---|---|
| Task moved | HTTP polling | ~3 seconds | 57 -> 58 | No | Updated automatically after polling check |

---

### 7.3 Test C: WebSocket Live Updates

Procedure:

1. Open the application in two browser tabs.
2. Select the same board in both tabs.
3. In both tabs, set Activity Feed sync mode to `WebSocket live`.
4. Confirm both tabs show `Live`.
5. In Tab 1, move a task.
6. Observe Tab 2.

Action:

```text
Moved task "Create task from browser" from "Done" to "Review".
```

Result:

```text
Tab 2 was set to WebSocket live mode.
Tab 2 updated almost instantly.
Manual refresh was not needed.
The activity feed updated automatically.
The board/task UI updated automatically.
```

Observation:

```text
WebSocket live mode worked as expected.
The activity feed received the board activity event almost instantly.
The task card physically moved in Tab 2 without manual refresh.
WebSocket live mode provided the strongest collaborative experience among the tested modes.
```

Summary:

| Scenario | Synchronization Method | Update Delay | Manual Refresh Needed | Notes |
|---|---|---:|---|---|
| Task moved | WebSocket live | Almost instant | No | Activity feed and task board updated automatically |

---

### 7.4 Test D: WebSocket Reconnect Behavior

Procedure:

1. Open the application and select a board.
2. Confirm Activity Feed status shows `Live`.
3. Stop the backend server.
4. Observe the Activity Feed connection state.
5. Restart the backend server.
6. Observe whether the Activity Feed returns to `Live`.
7. Perform a two-tab update test after reconnect.

Result:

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

Observation:

```text
WebSocket reconnect behavior worked as expected.
The frontend showed Connecting when the backend stopped.
The frontend returned to Live automatically after the backend restarted.
No manual browser refresh was needed to restore the WebSocket connection.
After reconnect, cross-tab real-time activity updates still worked.
```

Summary:

| Scenario | Connection Behavior | Result | Notes |
|---|---|---|---|
| Backend stopped | Live -> Connecting | Passed | Both tabs showed Connecting |
| Backend restarted | Connecting -> Live | Passed | Both tabs returned to Live automatically |
| Update after reconnect | Real-time update still works | Passed | Tab 2 updated activity and task state almost instantly |

---

## 8. Combined Results

| Test | Synchronization Method | Update Delay | Requests/Connection Behavior | Manual Refresh Needed | User Experience |
|---|---|---:|---|---|---|
| A | Manual refresh baseline | User-triggered | User-triggered REST request | Yes | Reliable but not automatic |
| B | HTTP polling | ~3 seconds | Repeated HTTP requests every 5 seconds; request count increased 57 -> 58 | No | Automatic, but delay depends on polling interval |
| C | WebSocket live | Almost instant | Persistent WebSocket connection and pushed events | No | Automatic real-time update across browser tabs |
| D | WebSocket reconnect | Almost instant after reconnect | Live -> Connecting -> Live | No | Reconnected automatically and real-time updates still worked |

---

## 9. Discussion

The experiment shows clear differences between the synchronization approaches.

Manual refresh baseline behavior is simple and reliable because it uses the existing REST API to reload persisted activity. However, it does not support a good collaborative experience because another browser session does not update until the user explicitly refreshes activity.

HTTP polling improves the experience because it updates automatically without manual refresh. However, polling depends on the interval. In this project, polling checks every 5 seconds. The observed update delay was approximately 3 seconds, but the delay can vary depending on when the user action happens inside the polling interval. Polling also continues to send requests even when no activity occurs.

WebSocket live mode provided the best collaborative experience in this local experiment. Activity events were pushed to the second browser tab almost instantly. The Activity Feed updated automatically, and the task board UI refreshed without manual browser refresh.

The WebSocket approach required more implementation work. The frontend needed STOMP/SockJS dependencies, a WebSocket client, connection status handling, reconnect behavior, duplicate subscription protection, and integration with existing REST refresh logic.

This confirms an important architectural decision: REST should remain the reliable source for persisted state, while WebSocket should be used to notify connected clients when relevant board activity occurs.

---

## 10. Screenshot Evidence

Screenshot evidence for the experiment is stored in:

```text
research/evidence/screenshots/
```

The screenshot evidence is documented in:

```text
research/evidence/README.md
```

The screenshots show:

- manual refresh baseline mode
- manual refresh after clicking Refresh activity
- HTTP polling metrics
- HTTP polling update behavior
- WebSocket live mode
- WebSocket live update behavior
- WebSocket Connecting state after backend stop
- WebSocket Live state after backend restart

These screenshots support the written observations in `research/EXPERIMENT_RESULTS.md`.

---

## 11. Limitations

This experiment was performed in a local development environment.

Experiment-time limitations:

- the experiment was performed before authenticated multi-user board access was added;
- the WebSocket experiment used a shared board-specific topic;
- board membership authorization was not implemented;
- no production-grade external message broker was used;
- timing measurements are approximate;
- HTTP polling used a 5-second interval;
- WebSocket events triggered REST refreshes for persisted board state;
- results may differ in a deployed network environment.

Post-experiment implementation update:

- board, column, task, and activity APIs now require JWT authentication;
- board lists are user-specific;
- board, column, task, and activity access is owner-scoped;
- STOMP `CONNECT` frames now require JWT authentication;
- shared activity topics were replaced by private user destinations;
- same-account live updates and cross-account event isolation were verified;
- board membership remains future work.

---

## 12. Post-Experiment Security Evolution

The original experiment measured push-based WebSocket synchronization with the shared destination available at that time:

```text
/topic/boards/{boardId}/activity
```

After the experiment, the application retained the push-based architecture while introducing authenticated owner-specific delivery:

```text
/user/queue/activity
/user/queue/boards/{boardId}/activity
```

The frontend now sends a JWT in the STOMP `CONNECT` headers:

```http
Authorization: Bearer <token>
```

The backend validates the token, establishes the account email as the WebSocket principal, and uses owner-targeted user delivery.

Two-account runtime verification confirmed:

```text
Same-account tabs receive live updates
Different accounts do not receive each other's events
Private boards remain isolated
Real-time status remains Live
No browser console errors occur
```

This later security work does not change the original synchronization conclusion. WebSocket delivery remains push-based, polling remains interval-based, and manual refresh remains user-triggered.

---

## 13. Conclusion

The completed experiment shows that WebSocket-based synchronization is more suitable than manual refresh or HTTP polling for collaborative board activity updates in this project.

Manual refresh is reliable but user-triggered. It does not provide automatic collaboration behavior.

HTTP polling updates automatically, but delay depends on the polling interval and repeated HTTP requests continue even when no activity occurs.

WebSocket live mode updates other browser sessions almost instantly when backend activity events are broadcast. It also recovered successfully after the backend was stopped and restarted during the reconnect test.

Therefore, the project should continue to use REST APIs for persisted board state and WebSocket/STOMP activity subscriptions for real-time collaboration updates.

---

## 14. Future Work

The following improvements were completed after the experiment:

- frontend registration and login integration;
- JWT-protected board, column, task, and activity APIs;
- user-specific board lists;
- mandatory board and activity ownership;
- authenticated STOMP connections;
- private owner-specific WebSocket destinations;
- two-account REST and WebSocket isolation testing.

Remaining future work includes:

- board membership and shared-board authorization;
- owner-managed membership controls;
- delivering shared-board events to every authorized participant;
- synchronization testing in a deployed environment;
- more precise timestamp-based delay measurements;
- investigation of a production-grade external message broker;
- larger authenticated multi-user synchronization scenarios.
