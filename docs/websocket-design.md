# WebSocket Design

## Overview

This document explains the authenticated WebSocket/STOMP design for the Real-Time Collaborative Engineering Board.

The backend records actor-attributed activity events and delivers relevant notifications through private user destinations to authorized board participants.

The React frontend uses JWT-protected REST APIs as the source of persisted board state and private WebSocket user destinations for real-time notifications:

```text
/user/queue/activity
/user/queue/boards/{boardId}/activity
```

Multiple tabs authenticated as the same account receive relevant updates. Approved members receive events for shared boards, while unrelated accounts do not receive those board or activity events.

Membership addition and removal use targeted account-specific notifications so the affected account can reload its owned and shared board list.

---

# Purpose

The purpose of WebSocket support is to provide low-latency notifications while preserving the authorization boundaries enforced by the REST API.

When an authenticated owner or approved member changes shared board data, relevant sessions belonging to authorized participants should receive the update without requiring a manual refresh.

Membership changes should also notify the affected account when board access is granted or revoked.

An unrelated account must not receive the board event or membership notification.

REST remains the authoritative source of persisted state. WebSocket messages notify authenticated clients that accessible state has changed and should be updated or reloaded through protected REST requests.

---

# Current Backend WebSocket Implementation

The backend currently includes:

- `WebSocketConfig`
- `WebSocketAuthenticationInterceptor`
- `ActivityEventBroadcaster`
- `ActivityEventService` integration
- `BoardMembershipChangedEvent`
- `BoardMembershipChangedListener`
- `BoardAccessService`
- JWT authentication for STOMP `CONNECT` frames
- authenticated WebSocket principals
- participant-targeted private user destinations
- account-specific membership-change notifications
- focused WebSocket authentication tests
- participant-targeted broadcaster tests
- membership-listener tests
- runtime verification through the frontend
- same-account cross-tab real-time updates
- shared-member real-time updates
- unrelated-account event isolation
- real-time connection-status display
- reconnect handling
- duplicate-subscription prevention during reconnect

The WebSocket/SockJS endpoint is:

```text
/ws
```

The account-specific board-list destination is:

```text
/user/queue/activity
```

The board-specific participant destination format is:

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
The current activity workflow does not use shared `/topic/...` destinations. Relevant activity and membership notifications are delivered through targeted Spring user destinations backed by `/queue`.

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

The authenticated principal name matches the normalized account email used by `ActivityEventBroadcaster.convertAndSendToUser(...)` and membership-change delivery.

---

# Current Activity Event Flow

The activity-event system is the foundation for persisted history and board-specific real-time updates.

Current persisted activity event types include:

- `BOARD_CREATED`
- `BOARD_UPDATED`
- `BOARD_DELETED`
- `COLUMN_CREATED`
- `COLUMN_UPDATED`
- `COLUMN_DELETED`
- `TASK_CREATED`
- `TASK_UPDATED`
- `TASK_MOVED`
- `TASK_DELETED`

When an authenticated owner or approved member performs an important board operation, the backend records an actor-attributed `ActivityEvent`.

Current flow:

```text
Authenticated account performs an action through a protected REST API
    |
    v
JwtAuthenticationFilter validates the bearer token
    |
    v
CurrentUserService resolves the UserAccount
    |
    v
BoardAccessService applies the required authorization rule
    |
    v
Service layer performs the business operation
    |
    v
Repository saves the domain change
    |
    v
ActivityEventService assigns the current account as event actor
    |
    v
ActivityEventRepository saves the event in PostgreSQL
    |
    v
ActivityEventBroadcaster resolves authorized board participants
    |
    v
Targeted private user destinations receive the notification
```

The activity actor can be the authoritative board owner or an approved member.

`MEMBER_ADDED` and `MEMBER_REMOVED` are separate targeted membership-change notifications. They synchronize the affected account's board list but are not yet persisted in board activity history.

---

# Participant-Targeted User Destinations

## Account-Specific Activity Queue

Relevant board-list and membership notifications are sent through each affected account's logical queue:

```text
/user/queue/activity
```

This destination supports:

- owned-board list synchronization
- shared-board list synchronization
- same-account cross-tab updates
- targeted `MEMBER_ADDED` notifications
- targeted `MEMBER_REMOVED` notifications

This queue is not a system-wide activity feed. Spring resolves the logical user destination separately for each authenticated principal.

An unrelated account cannot subscribe to another account's logical destination and receive that account's notifications.

## Board-Specific Participant Queue

When a persisted activity event has a board ID, authorized board participants receive the event through:

```text
/user/queue/boards/{boardId}/activity
```

Example:

```text
/user/queue/boards/1/activity
```

This destination supports:

- selected-board activity-feed updates
- board, column, and task state refresh
- owner-and-member collaboration across browser sessions

The backend verifies owner-or-member access again when persisted state is loaded through REST. Receiving a WebSocket notification never replaces REST authorization.

A removed member loses backend access immediately. Automatic removal of the stale selected-board shell and board card remains a known frontend issue.

---

# ActivityEventBroadcaster

The broadcaster is implemented in:

```text
backend/src/main/java/io/github/cataclysmspiral/engineeringboard/service/ActivityEventBroadcaster.java
```

The broadcaster:

1. converts an `ActivityEvent` into an `ActivityEventResponse`
2. includes the event actor ID and actor display name in the response
3. resolves the authoritative board owner
4. resolves the board's approved members
5. removes duplicate participant accounts
6. sends the relevant notification to each participant with `convertAndSendToUser(...)`
7. sends board-specific events to each participant's board queue
8. avoids shared `/topic/...` broadcasting

Representative participant delivery:

```text
for each authorized participant:
    convertAndSendToUser(
        participantEmail,
        "/queue/activity",
        response
    )
```

When `boardId` is present:

```text
for each authorized participant:

    convertAndSendToUser(
        participantEmail,
        "/queue/boards/{boardId}/activity",
        response
    )
```

The frontend subscribes with the `/user` prefix, while the broadcaster sends to destinations beginning with `/queue`. Spring resolves each authenticated user destination internally.

Board deletion events retain the participant recipients required for delivery even though the board is removed after the activity event is recorded.

## Membership-Change Delivery

Membership synchronization uses application events separate from persisted `ActivityEvent` records.

Current addition flow:

```text
Board owner adds a registered member
    |
    v
BoardMembershipService saves the BoardMember row
    |
    v
BoardMembershipChangedEvent publishes MEMBER_ADDED
    |
    v
BoardMembershipChangedListener receives the committed change
    |
    v
The affected account receives /user/queue/activity
    |
    v
Frontend reloads GET /api/boards
    |
    v
The newly shared board appears
```

Current removal flow:

```text
Board owner removes a member
    |
    v
BoardMembershipService deletes the BoardMember row
    |
    v
BoardMembershipChangedEvent publishes MEMBER_REMOVED
    |
    v
BoardMembershipChangedListener receives the committed change
    |
    v
The removed account receives /user/queue/activity
    |
    v
Frontend reloads GET /api/boards
    |
    v
Backend rejects subsequent access to the revoked board
```

The membership listener uses targeted global delivery because the affected account's board list must change.

Membership addition and removal are not yet persisted as board activity-history events. Operation-success feedback is also handled separately in the frontend.

---

# ActivityEventService Integration

`ActivityEventService` is responsible for recording actor-attributed activity events.

The current behavior is:

```text
recordEvent(...)
    |
    v
CurrentUserService resolves the authenticated account
    |
    v
ActivityEventService creates the ActivityEvent with that account as actor
    |
    v
ActivityEventRepository saves the event
    |
    v
The saved event receives its database ID and creation timestamp
    |
    v
ActivityEventBroadcaster resolves authorized board participants
    |
    v
The saved event is delivered through targeted private user destinations
    |
    v
ActivityEventService returns the saved event
```

This order is intentional.

The event is saved before it is broadcast. Real-time clients therefore receive an event that already exists in persistent storage and can be retrieved through the protected activity REST APIs.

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
authoritative board owner is verified
board name and description are updated
BOARD_UPDATED is saved with the authenticated account as actor
authorized board participants are resolved
event is sent through targeted private user queues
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
authoritative board owner is verified
BOARD_DELETED is saved with the authenticated account as actor
authorized participant recipients are retained before deletion
child tasks are deleted
child columns are deleted
board is deleted
event is sent through targeted private user queues
```

WebSocket destinations:

```text
/user/queue/activity
/user/queue/boards/{boardId}/activity
```

The delete event is recorded before the board is deleted so the event can retain the actor, board ID, board name, participant recipients, and historical message. Existing activity history remains available because each event has a mandatory actor and retains related scalar IDs independently of the deleted board.

## Board List Real-Time Refresh

REST command used after create/update events:

```text
GET /api/boards
```

WebSocket and membership notifications:

1. `BOARD_CREATED`
2. `BOARD_UPDATED`
3. `BOARD_DELETED`
4. `MEMBER_ADDED`
5. `MEMBER_REMOVED`

Frontend behavior:

1. `BOARD_CREATED` -> reload the owned-and-shared board list through REST
2. `BOARD_UPDATED` -> reload the owned-and-shared board list through REST
3. `BOARD_DELETED` -> remove the board immediately using `event.boardId`
4. `MEMBER_ADDED` -> reload the affected account's board list
5. `MEMBER_REMOVED` -> reload the affected account's board list

The delete case can be handled directly from the event payload because the backend records `BOARD_DELETED` before deleting the board and its child data. Authorized participant recipients are retained for delivery.

Membership notifications target only the account gaining or losing access. They are not yet persisted as board activity-history events.

---

## Creating a Task

REST command:

```http
POST /api/columns/{columnId}/tasks
```

Backend result:

```text
owner-or-member access to the parent board is verified
task is saved
TASK_CREATED is saved with the authenticated account as actor
authorized board participants are resolved
event is sent through targeted private user queues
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
owner-or-member access to the existing task is verified
owner-or-member access to the target column is verified
task column is updated
task position is updated
TASK_MOVED is saved with the authenticated account as actor
authorized board participants are resolved
event is sent through targeted private user queues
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

- owner-or-member access to the task's board is verified
- task title and description are updated
- `TASK_UPDATED` is saved with the authenticated account as actor
- authorized board participants are resolved
- the event is sent through targeted private user queues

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

- owner-or-member access to the task's board is verified
- `TASK_DELETED` is saved with the authenticated account as actor before deletion
- authorized board participants are retained for delivery
- the task is deleted
- the event is sent through targeted private user queues

WebSocket destinations:

```text
/user/queue/activity
/user/queue/boards/{boardId}/activity
```

The delete event is recorded before the task is deleted so the event can retain its actor, task title, task ID, column ID, board ID, participant recipients, and historical message.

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
Tests run: 136
Failures: 0
Errors: 0
Skipped: 0
BUILD SUCCESS
```

WebSocket behavior is covered by focused authentication, activity-service, participant-targeted broadcaster, membership-listener, authorization, controller, and application-context tests.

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

- activity events are assigned to the authenticated account as actor
- actor identity is preserved in activity responses
- events are saved before delivery
- global activity history includes activity available through owned and shared boards
- board-specific activity verifies owner-or-member access
- missing or inaccessible board activity is rejected
- the activity repository is not queried after board-access verification fails

## ActivityEventBroadcasterTest

This test verifies that:

- relevant events are delivered to authorized board participants
- the authoritative owner receives applicable notifications
- approved members receive applicable shared-board notifications
- duplicate participant recipients are removed
- board-specific events are sent to each participant's `/queue/boards/{boardId}/activity` destination
- normalized account email addresses are used as target principals
- events without a board ID are not sent to a board-specific queue
- unrelated accounts do not receive board events
- shared `/topic/...` broadcasting is not used

## BoardMembershipChangedListenerTest

This test verifies that:

- `MEMBER_ADDED` targets the account receiving access
- `MEMBER_REMOVED` targets the account losing access
- membership notifications use `/queue/activity`
- notifications are delivered after the membership transaction is committed
- membership changes remain separate from persisted board activity history

## Runtime Browser Verification

Three-account browser acceptance testing distinguished:

```text
Account A: authoritative board owner
Account B: approved board member
Account C: unrelated account
```

Runtime testing verified:

- multiple tabs authenticated as the same account receive relevant updates
- an approved member receives a newly shared board without manual refresh
- owner and member operations synchronize across authorized sessions
- participant activity identifies the account that performed the operation
- unrelated accounts do not receive shared-board activity or membership notifications
- private and shared boards remain inaccessible to unrelated accounts
- removing a member revokes backend access immediately
- real-time connection status remains `Live` during the tested collaboration workflows
- no browser console errors occur during the multi-account isolation workflow

A known frontend issue remains after membership removal. The removed account can retain a stale selected-board shell and board card until manual refresh, although subsequent backend requests are rejected.

---

# Current Limitations

The current WebSocket implementation includes authenticated STOMP connections, participant-targeted private destinations, same-account cross-tab delivery, shared-member collaboration, and unrelated-account isolation.

The following limitations remain:

- membership addition and removal are not yet persisted as board activity-history events
- a removed member can retain a stale board card and selected-board shell until manual refresh
- reconnect behavior uses the STOMP client's existing reconnect strategy
- duplicate-event handling remains basic
- the frontend reloads persisted state through REST after many WebSocket notifications
- polling and manual refresh modes are research comparison features rather than default product behavior
- simultaneous task-movement conflict handling is not implemented
- same-column task-position rebalancing is not implemented
- the backend uses Spring's simple in-memory message broker
- horizontal multi-instance message delivery is not implemented
- client-to-server STOMP message handlers are not implemented

The simple in-memory broker is suitable for the current single-instance development phase. A production-scale deployment may later require an external broker and a shared user-destination strategy.

---

# Current Frontend Integration Status

The React frontend now combines REST API integration with WebSocket/STOMP activity updates.

REST is used to load and mutate persisted board state:

```text
GET    /api/boards
POST   /api/boards
GET    /api/boards/{id}
PATCH  /api/boards/{id}
DELETE /api/boards/{id}

GET    /api/boards/{boardId}/members
POST   /api/boards/{boardId}/members
DELETE /api/boards/{boardId}/members/{userAccountId}

GET    /api/boards/{boardId}/columns
POST   /api/boards/{boardId}/columns
PATCH  /api/columns/{columnId}
DELETE /api/columns/{columnId}

GET    /api/columns/{columnId}/tasks
POST   /api/columns/{columnId}/tasks
PATCH  /api/tasks/{taskId}
PATCH  /api/tasks/{taskId}/move
DELETE /api/tasks/{taskId}

GET /api/activity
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

The board list uses `/user/queue/activity` to react to relevant board and membership notifications.

```text
BOARD_CREATED
BOARD_UPDATED
BOARD_DELETED
MEMBER_ADDED
MEMBER_REMOVED
```

For `BOARD_CREATED`, `BOARD_UPDATED`, `MEMBER_ADDED`, and `MEMBER_REMOVED`, the frontend reloads the owned-and-shared board list through `GET /api/boards`.

For `BOARD_DELETED`, the frontend can remove the deleted board immediately from local state using `event.boardId`.

When a real-time activity event is received, the frontend updates the activity feed and refreshes relevant board, column, or task state through protected REST clients.

The frontend supports owned and shared board lists, owner membership controls, complete column and task workflows, and actor-attributed board activity history.

The activity feed supports REST loading, WebSocket live updates, HTTP polling comparison mode, and manual refresh baseline mode.

Participant-targeted activity events are delivered through authenticated private user subscriptions. Same-account tabs and approved board members receive relevant updates, while unrelated accounts remain isolated.

Board, column, and task operations record actor-attributed persisted events. Membership addition and removal use separate targeted notifications and are not yet persisted in board activity history.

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
Authorized owner or member opens board 1
    |
    v
Frontend loads accessible board data through protected REST
    |
    v
Frontend reads and validates the persisted auth session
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
An authorized participant changes board data
    |
    v
Backend records an actor-attributed activity event
    |
    v
ActivityEventBroadcaster resolves authorized participants
    |
    v
Backend sends the event through targeted private user destinations
    |
    v
Authorized frontend sessions receive the event
    |
    v
Frontend updates the UI or reloads state through protected REST
```

Approved members receive relevant events for shared boards. An unrelated account does not receive the event.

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

Browser retesting verified that login now renders the authenticated application immediately without requiring a manual refresh.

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

WebSocket live mode subscribes to authenticated private user destinations:

```text
/user/queue/activity
/user/queue/boards/{boardId}/activity
```

The original synchronization experiment was completed before shared-board membership and participant-targeted delivery were implemented.

The current product architecture preserves the original push-based synchronization behavior while adding JWT-authenticated STOMP connections, actor attribution, owner-or-member collaboration, membership-change synchronization, and unrelated-account isolation.

These later security and collaboration capabilities represent post-experiment product evolution rather than changes to the original experiment results.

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

The current WebSocket design uses actor-attributed activity events and targeted membership-change notifications as the bridge between authenticated backend state changes and private real-time client notifications.

Current persisted-activity flow:

```text
JWT-protected REST action
    -> owner-only or owner-or-member authorization
    -> domain change saved in PostgreSQL
    -> actor-attributed activity event persisted
    -> authorized board participants resolved
    -> event sent with convertAndSendToUser(...)
    -> relevant participant sessions receive the notification
    -> unrelated-account sessions remain isolated
```

Current membership-change flow:

```text
Owner-managed membership action
    -> BoardMember relationship added or removed
    -> BoardMembershipChangedEvent published
    -> BoardMembershipChangedListener targets the affected account
    -> /user/queue/activity notification delivered
    -> frontend reloads the owned-and-shared board list
```

This design keeps persisted activity history, REST authorization, membership synchronization, and real-time delivery aligned.

Implemented collaboration foundations include:

- authenticated REST commands
- authenticated STOMP connections
- authoritative board ownership
- shared-board membership
- owned and shared board lists
- owner-only board and membership administration
- owner-or-member column and task collaboration
- mandatory activity actor attribution
- participant-targeted private user destinations
- targeted membership addition and removal notifications
- same-account cross-tab updates
- shared-member real-time updates
- unrelated-account event isolation

Remaining WebSocket-related work includes:

- automatically removing a revoked shared board from the affected account's board list
- automatically closing stale selected-board state after membership revocation
- persisting membership additions and removals in board activity history
- adding regression coverage for revoked-board cleanup
- stronger duplicate-event handling
- conflict handling for simultaneous task movement
- client-to-server WebSocket handlers where they provide clear value
- production-grade external broker integration for horizontal scaling
