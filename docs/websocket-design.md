# WebSocket Design

## Overview

This document explains the authenticated WebSocket/STOMP design for the Real-Time Collaborative Engineering Board.

The backend records owner-scoped activity events and delivers them only to WebSocket sessions authenticated as the event owner.

The React frontend uses JWT-protected REST APIs for persisted board state and private WebSocket user destinations for real-time notifications:

```text
/user/queue/activity
/user/queue/boards/{boardId}/activity
```

Multiple tabs authenticated as the same account receive live updates. Sessions authenticated as different accounts do not receive each other's board or activity events.

---

# Purpose

The purpose of WebSocket support is to provide low-latency notifications while preserving the same authorization boundary used by the REST API.

When an authenticated user creates, updates, or deletes owned board data, other browser tabs authenticated as the same account should receive the update without refreshing the page.

A different account must not receive that event.

REST remains the source of persisted state. WebSocket messages notify authorized clients that owner-accessible state has changed.

---

# Current Backend WebSocket Implementation

The backend currently includes:

- `WebSocketConfig`;
- `WebSocketAuthenticationInterceptor`;
- `ActivityEventBroadcaster`;
- `ActivityEventService` integration;
- JWT authentication for STOMP `CONNECT` frames;
- authenticated WebSocket principals;
- owner-targeted user destinations;
- focused WebSocket authentication tests;
- owner-targeted broadcaster tests;
- runtime verification through the frontend;
- same-account cross-tab real-time updates;
- cross-account event isolation;
- real-time connection-status display;
- reconnect handling;
- duplicate-subscription prevention during reconnect.

The WebSocket/SockJS endpoint is:

```text
/ws
```

The owner-specific board-list destination is:

```text
/user/queue/activity
```

The owner-specific board destination format is:

```text
/user/queue/boards/{boardId}/activity
```

Example:

```text
/user/queue/boards/1/activity
```

---

# WebSocket Configuration

The WebSocket configuration is implemented in:

```text
backend/src/main/java/io/github/cataclysmspiral/engineeringboard/config/WebSocketConfig.java
```

The configuration enables STOMP messaging over WebSocket and registers the JWT authentication interceptor on the inbound client channel.

## WebSocket Endpoint

Browser clients connect to:

```text
/ws
```

SockJS fallback support remains enabled.

## Message Broker Prefixes

The simple in-memory broker supports:

```text
/topic
/queue
```

The current activity workflow does not use shared `/topic/...` destinations. Owner-specific activity is delivered through Spring user destinations backed by `/queue`.

## User Destination Prefix

The configured user-destination prefix is:

```text
/user
```

Frontend subscriptions therefore use:

```text
/user/queue/activity
/user/queue/boards/{boardId}/activity
```

Spring resolves these logical user destinations to sessions associated with the authenticated WebSocket principal.

## Application Destination Prefix

The application destination prefix remains:

```text
/app
```

This prefix is reserved for future client-to-server message-handling methods. The current product workflow uses JWT-protected REST APIs for commands and WebSocket user destinations for server-to-client notifications.

## Inbound Authentication Interceptor

`WebSocketConfig` registers:

```text
WebSocketAuthenticationInterceptor
```

The interceptor processes STOMP `CONNECT` frames before they reach the broker.

---

# WebSocket Authentication

The frontend loads the persisted authentication session before activating the STOMP client.

The JWT is sent in the STOMP `CONNECT` headers:

```http
Authorization: Bearer <token>
```

`WebSocketAuthenticationInterceptor` performs the following steps:

```text
STOMP CONNECT arrives
    |
    v
Read the native Authorization header
    |
    v
Require the Bearer prefix and a non-blank token
    |
    v
JwtService extracts the normalized email
    |
    v
UserAccountRepository loads the account
    |
    v
JwtService validates the token against the account
    |
    v
UsernamePasswordAuthenticationToken is created
    |
    v
The account email becomes the WebSocket principal name
```

The connection is rejected when:

- the authorization header is missing;
- the header does not use the bearer scheme;
- the token is blank;
- the JWT is malformed;
- the JWT is invalid or expired;
- the token references an account that no longer exists.

Non-`CONNECT` STOMP frames continue without repeating the authentication process. Spring reuses the principal established during the connection.

The authenticated principal name matches the owner email used by `ActivityEventBroadcaster.convertAndSendToUser(...)`.

---

# Current Activity Event Flow

The activity event system is the foundation for real-time updates.

Current event types include:

- BOARD_CREATED
- BOARD_UPDATED
- BOARD_DELETED
- COLUMN_CREATED
- TASK_CREATED
- TASK_UPDATED
- TASK_MOVED
- TASK_DELETED

When an authenticated user performs an important action, the backend records an owner-scoped `ActivityEvent`.

Current flow:

```text
Authenticated user performs an action through a protected REST API
    |
    v
JwtAuthenticationFilter validates the bearer token
    |
    v
CurrentUserService resolves the UserAccount
    |
    v
Owner-aware service performs business logic
    |
    v
Repository saves the domain change
    |
    v
ActivityEventService assigns the current user as event owner
    |
    v
ActivityEventRepository saves the event in PostgreSQL
    |
    v
ActivityEventBroadcaster targets the owner's principal name
    |
    v
Only WebSocket sessions authenticated as that owner receive the event
```

---

# Owner-Specific User Destinations

## Owner Activity Queue

Every owner-scoped activity event is sent to the event owner's logical queue:

```text
/user/queue/activity
```

This destination supports board-list updates for sessions authenticated as the same owner.

This queue is not a system-wide activity feed. Another account cannot subscribe to the first account's logical user destination and receive that account's events.

## Owner Board-Specific Queue

When an activity event has a board ID, the event is also sent to:

```text
/user/queue/boards/{boardId}/activity
```

Example:

```text
/user/queue/boards/1/activity
```

This destination supports the selected board's activity feed and relevant board-state refresh behavior.

The backend still verifies ownership through the REST API when persisted state is loaded. Receiving a WebSocket notification does not replace REST authorization.

---

# ActivityEventBroadcaster

The broadcaster is implemented in:

```text
backend/src/main/java/io/github/cataclysmspiral/engineeringboard/service/ActivityEventBroadcaster.java
```

The broadcaster:

1. converts an `ActivityEvent` into an `ActivityEventResponse`;
2. reads the event owner's normalized email;
3. targets the owner with `convertAndSendToUser(...)`;
4. sends every event to the owner's activity queue;
5. additionally sends board events to the owner's board-specific queue.

Current global owner-delivery behavior:

```text
convertAndSendToUser(
    ownerEmail,
    "/queue/activity",
    response
)
```

When `boardId` is present:

```text
convertAndSendToUser(
    ownerEmail,
    "/queue/boards/{boardId}/activity",
    response
)
```

The frontend subscribes with the `/user` prefix, while the broadcaster sends to destinations beginning with `/queue`. Spring resolves the authenticated user destination internally.

---

# ActivityEventService Integration

ActivityEventService is responsible for recording events.

The current behavior is:

    recordEvent(...)
        |
        v
    create ActivityEvent object
        |
        v
    save event using ActivityEventRepository
        |
        v
    broadcast saved event using ActivityEventBroadcaster
        |
        v
    return saved event

This order is intentional.

The event is saved first, then broadcast.

This ensures that real-time clients receive an event that already exists in persistent storage.

---

# Why Save Before Broadcast?

The backend saves the event before broadcasting it for three reasons.

## 1. Reliable Event History

If a client receives an event, the event should already exist in the database.

This allows the client to refresh and retrieve the same event later through:

```http
GET /api/activity
```

or:

```http
GET /api/boards/{boardId}/activity
```

## 2. Consistent IDs and Timestamps

The saved event has a database ID and createdAt timestamp.

These values are useful for:

- ordering events
- displaying activity history
- debugging event flow
- avoiding duplicate confusion later

## 3. Future Recovery

If a WebSocket client disconnects, it can later reload activity history from the REST API.

The database becomes the durable source of activity history.

---

# Current REST + WebSocket Relationship

The current system uses REST APIs for commands and WebSockets for notifications.

Examples:

## Updating a Board

REST command:

```text
PATCH /api/boards/{id}
```

Backend result:

```text
authenticated owner is verified
board name and description are updated
owner-scoped BOARD_UPDATED event is saved
event is sent to the owner's private user queues
```

WebSocket destinations:

```text
/user/queue/activity
/user/queue/boards/{boardId}/activity
```

## Deleting a Board

REST command:

```text
DELETE /api/boards/{id}
```

Backend result:

```text
authenticated owner is verified
owner-scoped BOARD_DELETED event is saved before deletion
child tasks are deleted
child columns are deleted
board is deleted
event is sent to the owner's private user queues
```

WebSocket destinations:

```text
/user/queue/activity
/user/queue/boards/{boardId}/activity
```

The delete event is recorded before the board is deleted so the event can retain the owner, board ID, board name, and historical message. Existing activity history remains available because each event has a mandatory owner and retains related scalar IDs independently of the deleted board.

## Board List Real-Time Refresh

REST command used after create/update events:

```text
GET /api/boards
```

WebSocket events:

1. BOARD_CREATED
2. BOARD_UPDATED
3. BOARD_DELETED

Frontend behavior:

1. BOARD_CREATED -> reload board list through REST
2. BOARD_UPDATED -> reload board list through REST
3. BOARD_DELETED -> remove board immediately using event.boardId

The delete case is handled directly from the event payload because the backend records the owner-scoped `BOARD_DELETED` event before deleting the board and its child data. The event is delivered only to sessions authenticated as that owner.

---

## Creating a Task

REST command:

```http
POST /api/columns/{columnId}/tasks
```

Backend result:

```text
authenticated ownership of the parent board is verified
task is saved
owner-scoped TASK_CREATED event is saved
event is sent to the owner's private user queues
```

WebSocket destinations:

```text
/user/queue/activity
/user/queue/boards/{boardId}/activity
```

## Moving a Task

REST command:

```http
PATCH /api/tasks/{taskId}/move
```

Backend result:

```text
ownership of the existing task is verified
ownership of the target column is verified
task column is updated
task position is updated
owner-scoped TASK_MOVED event is saved
event is sent to the owner's private user queues
```

WebSocket destinations:

```text
/user/queue/activity
/user/queue/boards/{boardId}/activity
```

---

## Updating a Task

REST command:

```text
PATCH /api/tasks/{taskId}
```

Backend result:

- ownership of the task's board is verified;
- task title and description are updated;
- owner-scoped `TASK_UPDATED` event is saved;
- the event is sent to the owner's private user queues.

WebSocket destinations:

```text
/user/queue/activity
/user/queue/boards/{boardId}/activity
```

## Deleting a Task

REST command:

```text
DELETE /api/tasks/{taskId}
```

Backend result:

- ownership of the task's board is verified;
- owner-scoped `TASK_DELETED` event is saved before deletion;
- the task is deleted;
- the event is sent to the owner's private user queues.

WebSocket destinations:

```text
/user/queue/activity
/user/queue/boards/{boardId}/activity
```

The delete event is recorded before the task is deleted so the event can retain its owner, task title, task ID, column ID, board ID, and historical message.

---

# Current Runtime Verification

The backend WebSocket/SockJS endpoint has been manually verified through:

```http
GET /ws/info
```

Example local test command:

```bash
curl -i http://localhost:8080/ws/info
```

Expected behavior:

```http
HTTP/1.1 200
```

The response includes:

```json
{
  "websocket": true
}
```

This confirms that the backend WebSocket endpoint is reachable.

---

# Current Automated Tests

The complete backend suite currently passes:

```text
Tests run: 81
Failures: 0
Errors: 0
Skipped: 0
BUILD SUCCESS
```

WebSocket behavior is covered by focused authentication, activity-service, broadcaster, and application-context tests.

## WebSocketAuthenticationInterceptorTest

Seven focused interceptor tests verify:

- a valid bearer token authenticates a STOMP `CONNECT` frame;
- the authenticated principal name uses the normalized account email;
- a missing authorization header is rejected;
- a blank bearer token is rejected;
- a token for a missing account is rejected;
- an invalid or malformed token is rejected;
- non-`CONNECT` frames continue without repeating authentication.

## ActivityEventServiceTest

This test verifies that:

- activity events are assigned to the authenticated owner;
- events are saved before delivery;
- global activity history is owner-scoped;
- board-specific activity verifies board ownership;
- missing or inaccessible board activity is rejected;
- the activity repository is not queried after board-ownership verification fails.

## ActivityEventBroadcasterTest

This test verifies that:

- every event is sent to the owner's `/queue/activity` destination;
- board-specific events are also sent to the owner's `/queue/boards/{boardId}/activity` destination;
- the owner's normalized email is used as the target principal;
- events without a board ID are not sent to a board-specific queue;
- shared `/topic/...` broadcasting is not used.

## Runtime Browser Verification

Manual testing with two separate accounts verified:

- multiple tabs authenticated as the same account receive live updates;
- a second account does not receive the original account's activity;
- the original account does not receive the second account's activity;
- private boards remain hidden across accounts;
- real-time status remains `Live`;
- no browser console errors occur during the isolation workflow.

---

# Current Limitations

The current WebSocket implementation includes authenticated STOMP connections, private owner-specific destinations, same-account cross-tab delivery, and cross-account event isolation.

The following limitations remain:

- board membership and shared-board authorization are not implemented yet;
- reconnect behavior uses the STOMP client's existing reconnect strategy;
- duplicate-event handling remains basic;
- the frontend reloads persisted state through REST after many WebSocket notifications;
- polling and manual refresh modes are research comparison features rather than default product behavior;
- simultaneous task-movement conflict handling is not implemented;
- same-column task-position rebalancing is not implemented;
- the backend uses Spring's simple in-memory message broker;
- horizontal multi-instance message delivery is not implemented;
- client-to-server STOMP message handlers are not implemented.

The simple in-memory broker is suitable for the current single-instance development phase. A production-scale deployment may later require an external broker and a shared user-destination strategy.

---

# Current Frontend Integration Status

The React frontend now combines REST API integration with WebSocket/STOMP activity updates.

REST is used to load persisted board state:

```text
GET /api/boards
POST /api/boards
PATCH /api/boards/{id}
DELETE /api/boards/{id}
GET /api/boards/{boardId}/columns
POST /api/boards/{boardId}/columns
GET /api/columns/{columnId}/tasks
POST /api/columns/{columnId}/tasks
PATCH /api/tasks/{taskId}
PATCH /api/tasks/{taskId}/move
DELETE /api/tasks/{taskId}
GET /api/boards/{boardId}/activity
```

The frontend subscribes to the authenticated user activity queue for board-list updates:

```text
/user/queue/activity
```

The selected board activity feed subscribes to:

```text
/user/queue/boards/{boardId}/activity
```

Authenticated WebSocket/STOMP communication uses:

```text
/ws
/user/queue/activity
/user/queue/boards/{boardId}/activity
```

The frontend sends the stored JWT in the STOMP `CONNECT` headers before subscribing.

The board list uses `/user/queue/activity` to react to owner-scoped board events from other tabs authenticated as the same account.

```text
BOARD_CREATED
BOARD_UPDATED
BOARD_DELETED
```

For BOARD_CREATED and BOARD_UPDATED, the frontend reloads the board list through GET /api/boards.

For `BOARD_DELETED`, the frontend removes the deleted board immediately from local board-list state using `event.boardId`. This avoids stale state in another tab authenticated as the same account. The deletion event is not delivered to sessions authenticated as another account.

When a real-time activity event is received, the frontend updates the activity feed immediately and refreshes relevant board task or column data through existing REST API clients.

This allows the browser to load boards from PostgreSQL, create new boards, load columns for a selected board, create new columns, load tasks inside columns, create new tasks, edit tasks, delete tasks, move tasks between columns, and display board-specific activity history through the Spring Boot backend.

The current activity feed supports REST loading, WebSocket live updates, HTTP polling comparison mode, and manual refresh baseline mode. REST loads persisted activity history when the selected board opens, WebSocket subscriptions deliver new board activity events in real time across browser tabs, HTTP polling checks board activity every 5 seconds, and manual refresh reloads activity only after explicit user action.

Owner-scoped activity events are delivered through authenticated private user subscriptions so other tabs using the same account receive updates automatically.

Board creation, board update, board deletion, task creation, task movement, task update, and task deletion record owner-scoped events. The frontend receives board-specific events through its private user queue, updates the activity feed immediately, and reloads persisted state through protected REST clients.

The WebSocket design supports real-time activity across sessions authenticated as the same account while preventing delivery to sessions authenticated as a different account.

For research comparison, the activity feed now also includes an HTTP polling mode. In polling mode, the frontend requests board activity every 5 seconds through the existing REST activity endpoint and displays polling request count plus last-checked time.

---

# Polling Comparison Mode

The Activity Feed includes an optional HTTP polling mode for synchronization research.

Polling mode behavior:

```text
User selects HTTP polling mode
    |
    v
Frontend starts a 5-second interval
    |
    v
Frontend requests GET /api/boards/{boardId}/activity through REST
    |
    v
New events are detected by comparing activity event IDs
    |
    v
Activity feed and relevant board state refresh
```

Polling mode displays:

- polling request count
- last-checked time
- `Polling 5s` status badge

This makes polling behavior visible during the REST-versus-WebSocket comparison. Polling can sometimes appear nearly instant if a polling request happens shortly after a user action, but updates are still tied to periodic HTTP checks rather than backend-pushed WebSocket events.

# Manual Refresh Baseline Mode

The Activity Feed also includes a manual refresh mode for synchronization research.

Manual refresh mode behavior:

```text
User selects Manual refresh mode
    |
    v
Automatic WebSocket and polling updates are disabled for the activity feed
    |
    v
Another browser creates, updates, moves, or deletes board-related data
    |
    v
The selected browser does not update automatically
    |
    v
User clicks Refresh activity
    |
    v
Frontend requests GET /api/boards/{boardId}/activity
    |
    v
New events are detected and relevant board state refreshes
```

Manual refresh mode provides the baseline behavior for the experiment. It shows what happens when the browser only reloads persisted activity after explicit user action.

This makes the synchronization comparison clearer:

- manual refresh shows user-triggered updates
- HTTP polling shows periodic REST checks
- WebSocket live mode shows backend-pushed activity events

# Current Frontend WebSocket Flow

The React frontend connects to:

```text
/ws
```

Before activating the STOMP client, the frontend reads the persisted authentication session.

The frontend sends the JWT in the STOMP `CONNECT` headers:

```http
Authorization: Bearer <token>
```

The frontend subscribes to:

```text
/user/queue/activity
/user/queue/boards/{boardId}/activity
```

Current client behavior:

```text
Authenticated user opens board 1
    |
    v
Frontend loads board data through protected REST
    |
    v
Frontend reads the persisted auth session
    |
    v
Frontend connects to /ws with the JWT
    |
    v
WebSocketAuthenticationInterceptor authenticates the STOMP principal
    |
    v
Frontend subscribes to /user/queue/activity
    |
    v
Frontend subscribes to /user/queue/boards/1/activity
    |
    v
The same account changes board data in another browser tab
    |
    v
Backend records an owner-scoped activity event
    |
    v
Backend sends the event to the owner's private queues
    |
    v
Frontend receives the event
    |
    v
Frontend updates the UI or reloads state through protected REST
```

A session authenticated as another account does not receive the event.

---

# Frontend WebSocket Integration Issue Fixed

During frontend WebSocket integration, the app initially rendered a blank page with this browser console error:

```text
Uncaught ReferenceError: global is not defined
```

The root cause was that `sockjs-client` expected a Node-style `global` variable, while the browser/Vite environment uses `globalThis`.

The issue was fixed in `frontend/vite.config.ts`:

```ts
define: {
  global: 'globalThis',
}
```

After this fix, the app rendered normally again, the activity connection badge showed `connected`, and activity events were received instantly across browser tabs.

The first WebSocket frontend implementation was later improved with clearer connection lifecycle behavior. The activity feed now shows user-friendly connection labels: `Live`, `Connecting`, `Offline`, and `Connection issue`.

Unexpected WebSocket closes are treated as reconnecting states, while intentional component cleanup is treated as disconnected behavior. The subscription logic also unsubscribes any previous board activity subscription before creating a new one after reconnecting, reducing the risk of duplicate subscriptions.

A second blank-screen issue was discovered after authenticated STOMP connections were introduced. After successful login, React could render the board components before the auth-session synchronization effect had written the JWT to localStorage. The WebSocket client then failed because no persisted authentication session was available.

The fix writes the authenticated session to localStorage immediately inside `handleAuthenticated(...)` before setting authenticated React state. This ensures that the JWT is available before board and WebSocket effects execute.

Browser retesting verified that login now renders the complete application immediately without requiring a manual refresh.

# Completed Research Connection

This WebSocket design supported the completed synchronization research.

The completed research compared:

- manual refresh baseline behavior
- HTTP polling
- WebSocket live updates
- WebSocket reconnect behavior

The activity event system made this comparison practical because all synchronization approaches could observe the same persisted activity history.

## Manual Refresh Baseline

Manual refresh mode reloads persisted activity only after explicit user action:

```text
GET /api/boards/{boardId}/activity
```

## Polling Approach

HTTP polling mode repeatedly calls the board activity endpoint every 5 seconds:

```text
GET /api/boards/{boardId}/activity
```

## WebSocket Approach

WebSocket live mode now subscribes to authenticated owner-specific activity destinations:

```text
/user/queue/activity
/user/queue/boards/{boardId}/activity
```

The original synchronization experiment was performed before the final owner-specific security layer. The current product architecture preserves the same push-based synchronization behavior while adding JWT-authenticated STOMP connections and cross-account event isolation.

The completed research compared:

- update delay
- repeated request behavior
- manual refresh requirement
- reconnect behavior
- implementation complexity
- user experience

The final research report is documented in:

```text
research/RESEARCH_REPORT.md
```

Experiment results are documented in:

```text
research/EXPERIMENT_RESULTS.md
```

Screenshot evidence is documented in:

```text
research/evidence/README.md
```

---

# Design Summary

The current WebSocket design uses owner-scoped activity events as the bridge between authenticated backend state changes and private real-time client notifications.

Current implemented flow:

```text
JWT-protected REST action
    -> owner-aware database change
    -> owner-scoped activity event saved
    -> event sent with convertAndSendToUser(...)
    -> same-account browser sessions receive the notification
    -> different-account sessions remain isolated
```

This design keeps persisted activity history, REST authorization, and real-time delivery aligned.

Implemented collaboration foundations include:

- authenticated REST commands;
- authenticated STOMP connections;
- user-specific boards;
- mandatory board and activity ownership;
- private owner-specific user destinations;
- same-account cross-tab updates;
- cross-account event isolation.

Future WebSocket-related work includes:

- board membership authorization;
- delivery to all authorized board participants;
- client-to-server WebSocket handlers where useful;
- production-grade external broker integration;
- conflict handling for simultaneous task movement;
- stronger duplicate-event handling.
