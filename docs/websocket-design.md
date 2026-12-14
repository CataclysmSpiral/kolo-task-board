# Kolo WebSocket Design

## Overview

Kolo uses authenticated WebSocket/STOMP communication to synchronize collaborative board activity across browser sessions.

The real-time architecture combines:

- SockJS browser connections;
- STOMP messaging;
- JWT authentication during STOMP `CONNECT`;
- Spring private user destinations;
- participant-targeted Activity delivery;
- persisted Activity history;
- protected REST reloads;
- automatic reconnect behavior;
- manual refresh and HTTP polling modes for synchronization research.

The main production interaction is:

```text
User performs a protected operation
    |
    v
Spring Boot validates authorization
    |
    v
PostgreSQL state is updated
    |
    v
Activity event is persisted
    |
    v
Authorized recipients are resolved
    |
    v
Private STOMP messages are delivered
    |
    v
Connected React clients refresh authoritative REST state
```

The database and protected REST APIs remain the authoritative source of application state. WebSocket payloads notify authorized clients that persisted state changed.

---

# Design Goals

The Kolo WebSocket architecture is designed to provide:

1. authenticated real-time connections;
2. participant-targeted delivery;
3. unrelated-account isolation;
4. durable Activity history;
5. same-account cross-tab synchronization;
6. shared-member synchronization;
7. immediate access-change awareness;
8. reliable REST-based state reconciliation;
9. automatic reconnect behavior;
10. comparable manual, polling, and WebSocket research modes.

---

# WebSocket Technology

Kolo uses:

```text
SockJS
STOMP
Spring WebSocket message broker
```

The backend endpoint is:

```text
/ws
```

The frontend connects through the same browser origin:

```text
http://localhost:5173/ws
```

In Docker, Nginx forwards `/ws/` requests to:

```text
http://backend:8080
```

The backend also remains directly available on:

```text
http://localhost:8080
```

---

# Backend WebSocket Configuration

`WebSocketConfig` enables Spring's STOMP message-broker support.

The configuration provides:

```text
Endpoint:                 /ws
SockJS fallback:          enabled
Simple broker prefixes:   /topic and /queue
Application prefix:       /app
User destination prefix:  /user
```

## Endpoint Registration

The backend registers:

```text
/ws
```

SockJS is enabled through:

```text
withSockJS()
```

SockJS provides a compatible transport layer when a browser or local environment cannot establish a native WebSocket connection directly.

## Allowed Origins

The current backend WebSocket endpoint uses:

```text
setAllowedOriginPatterns("*")
```

The normal Docker browser path still uses the Nginx same-origin frontend. A public production deployment should replace the wildcard pattern with explicit trusted origins.

## Broker Prefixes

The backend enables the in-memory simple broker for:

```text
/topic
/queue
```

Kolo's authenticated runtime uses private user destinations rather than shared public topics.

The current client subscriptions are:

```text
/user/queue/activity
/user/queue/boards/{boardId}/activity
```

## Application Prefix

The configured client-to-server application prefix is:

```text
/app
```

Kolo currently uses REST for domain commands. There are no required client-to-server STOMP command handlers in the current portfolio scope.

## User Destination Prefix

The configured user prefix is:

```text
/user
```

Spring resolves a private subscription such as:

```text
/user/queue/activity
```

into session-specific destinations associated with the authenticated principal.

This allows multiple sessions for one account to receive relevant private messages without exposing those messages through a shared topic.

---

# WebSocket Authentication

## JWT During STOMP `CONNECT`

The frontend sends the stored JWT in the native STOMP `CONNECT` headers:

```http
Authorization: Bearer <token>
```

The browser's normal HTTP authentication state is not assumed to authenticate the STOMP session automatically. `WebSocketAuthenticationInterceptor` explicitly validates the token.

## Authentication Flow

```text
STOMP CONNECT frame
    |
    v
Read Authorization header
    |
    v
Require Bearer prefix
    |
    v
Extract JWT
    |
    v
Resolve email from JWT subject
    |
    v
Load UserAccount by normalized email
    |
    v
Validate token for the account
    |
    v
Create authenticated Principal
```

The principal name is the account's normalized email address. Spring uses that principal name for private user-destination routing.

## Rejected Connections

The connection is rejected when:

- the authorization header is missing;
- the header does not start with `Bearer `;
- the bearer token is blank;
- the JWT is malformed;
- the JWT is expired;
- the JWT is invalid;
- the referenced account no longer exists;
- token validation fails for the account.

## Non-`CONNECT` Frames

The interceptor authenticates the STOMP `CONNECT` frame. Later frames use the principal established for the connection.

Frames such as `SUBSCRIBE` pass through without repeating JWT extraction.

---

# Private User Destinations

Kolo uses two private destination patterns.

## Account-Specific Global Queue

```text
/user/queue/activity
```

This queue is used for account-level synchronization.

Examples include:

- board creation;
- board update;
- board deletion;
- membership addition;
- membership removal;
- accessible board-list refresh;
- same-account cross-tab updates.

## Board-Specific Queue

```text
/user/queue/boards/{boardId}/activity
```

This queue is used for selected-board synchronization.

Examples include:

- board updates;
- column creation;
- column updates;
- column deletion;
- task creation;
- task updates;
- task movement;
- task ordering;
- task deletion;
- membership Activity;
- selected-board Activity refresh.

## Why Both Queues Exist

The global queue allows the application shell to react to changes that affect the accessible board collection.

The board-specific queue allows the selected workspace to receive focused Activity and state-refresh notifications.

This separation prevents the selected-board subscription from becoming responsible for all application-level synchronization.

---

# Participant-Targeted Delivery

## Recipient Calculation

For a board-scoped event, `ActivityEventBroadcaster` resolves recipients from current persisted access:

```text
authoritative board owner
+
current additional board members
```

Recipient email addresses are:

- trimmed;
- normalized to lowercase;
- collected in insertion order;
- deduplicated.

## Board Event Delivery

Each authorized recipient receives:

```text
/user/queue/activity
```

and, when the event has a board ID:

```text
/user/queue/boards/{boardId}/activity
```

The Spring call uses:

```text
convertAndSendToUser
```

with the normalized account email.

## Current Membership Resolution

Current board membership is resolved each time a board event is broadcast.

This means:

- newly added members can receive future events;
- removed members do not receive future board-specific events;
- unrelated accounts are excluded;
- duplicate recipient email data does not produce duplicate delivery.

## Multiple Sessions

Private user destinations deliver to active sessions associated with the same principal.

Therefore:

- multiple tabs for one account can synchronize;
- another authenticated session for the same account can receive the same relevant notification;
- one account does not receive another account's private messages.

---

# Boardless and Deleted-Board Events

Some Activity events may have:

```text
boardId = null
```

Other events, such as `BOARD_DELETED`, may retain a scalar board ID after the board row no longer exists.

## Boardless Event

When no board ID exists, the broadcaster sends the event only to the actor's global queue:

```text
/user/queue/activity
```

No board-specific destination is used.

## Deleted-Board Event

When the event includes a board ID but the board no longer exists:

1. current participants cannot be resolved from the deleted board;
2. the event is delivered to the actor;
3. the payload retains the deleted board ID;
4. the frontend can remove the board directly.

This behavior is important for `BOARD_DELETED`.

The frontend cannot reload a deleted board, so the frontend removes the board using `event.boardId`.

---

# Activity Persistence Before Broadcast

Kolo persists Activity before broadcasting the Activity.

The normal Activity flow is:

```text
Domain operation succeeds
    |
    v
Create ActivityEvent
    |
    v
Save ActivityEvent in PostgreSQL
    |
    v
Create ActivityEventResponse
    |
    v
Resolve authorized recipients
    |
    v
Broadcast through private destinations
```

## Reliable History

Saving first ensures that a delivered event has durable history.

If a browser refreshes after receiving the event, the event is available through the protected REST Activity endpoint.

## Stable IDs and Timestamps

Persistence assigns:

- Activity ID;
- creation timestamp;
- actor relationship;
- durable event data.

The WebSocket payload therefore matches data that can be retrieved through REST.

## REST Reconciliation

Once the browser receives a real-time event, the frontend can reload:

- board list;
- selected board;
- columns;
- tasks;
- members;
- Activity.

Because the event is already persisted, the REST state and Activity history are consistent with the notification.

---

# Activity Event Data

Each Activity payload includes:

- event ID;
- actor account ID;
- actor display name;
- event type;
- human-readable message;
- optional board ID;
- optional column ID;
- optional task ID;
- timestamp.

## Current Actor Display Name

The Activity event stores an actor-account relationship.

When a response is created, `actorDisplayName` comes from the current actor account.

A later display-name change therefore updates the visible name in historical Activity without rewriting every Activity row.

---

# Persisted Event Types

Kolo persists and can broadcast:

```text
BOARD_CREATED
BOARD_UPDATED
BOARD_DELETED
COLUMN_CREATED
COLUMN_UPDATED
COLUMN_DELETED
TASK_CREATED
TASK_UPDATED
TASK_MOVED
TASK_DELETED
MEMBER_ADDED
MEMBER_REMOVED
```

All these event types belong to the durable Activity model. Membership events are not synchronization-only messages.

---

# Membership Change Architecture

Membership changes need special delivery behavior because the account's authorization changes during the operation.

Kolo uses:

- `BoardMembershipService`;
- `BoardMembershipChangedEvent`;
- `BoardMembershipChangedListener`;
- `ActivityEventService`;
- `ActivityEventBroadcaster`.

## Why Membership Uses an Application Event

Membership persistence occurs within a database transaction.

The frontend must not refresh access before the transaction commits.

`BoardMembershipService` therefore publishes a `BoardMembershipChangedEvent`.

`BoardMembershipChangedListener` processes the event with:

```text
Transaction phase: AFTER_COMMIT
Propagation:       REQUIRES_NEW
```

The listener records and broadcasts membership Activity only after the membership transaction has committed.

This prevents subscribers from reloading board access before the new database state becomes visible.

---

# Member Addition Flow

A successful member-add operation follows this sequence:

```text
Owner submits registered account email
    |
    v
BoardMembershipService validates owner access
    |
    v
Email is normalized
    |
    v
Registered account is resolved
    |
    v
Owner and duplicate membership checks pass
    |
    v
BoardMember row is saved
    |
    v
BoardMembershipChangedEvent is published
    |
    v
Membership transaction commits
    |
    v
BoardMembershipChangedListener records MEMBER_ADDED
    |
    v
Normal participant broadcast runs
```

After commit, the new member is part of the current participant set.

The normal broadcast therefore reaches:

- the board owner;
- existing members;
- the newly added member.

Each current participant receives:

```text
/user/queue/activity
/user/queue/boards/{boardId}/activity
```

The newly added account can then reload the global board list and access the shared board.

No additional global-only notification is required for member addition.

---

# Member Removal Flow

A successful member-removal operation follows this sequence:

```text
Owner removes member
    |
    v
BoardMembershipService validates owner access
    |
    v
BoardMember row is deleted
    |
    v
BoardMembershipChangedEvent is published
    |
    v
Membership transaction commits
    |
    v
BoardMembershipChangedListener records MEMBER_REMOVED
    |
    v
Normal participant broadcast reaches owner and remaining members
    |
    v
Additional global-only notification reaches removed account
```

## Normal Broadcast

When `MEMBER_REMOVED` is recorded, the removed account is no longer a current board participant.

The standard participant broadcast reaches:

- the owner;
- remaining members.

The removed account does not receive the board-specific destination.

## Additional Global-Only Delivery

The listener calls:

```text
broadcastGlobalToUser(...)
```

for the removed account.

The removed account receives:

```text
/user/queue/activity
```

but not:

```text
/user/queue/boards/{boardId}/activity
```

This preserves revocation while still informing the removed account that accessible-board state changed.

## Frontend Revocation Cleanup

When the removed account receives the global `MEMBER_REMOVED` event:

1. the frontend reloads accessible boards;
2. the revoked board disappears from the board list;
3. the frontend clears selected-board state if the revoked board was selected;
4. protected backend requests for that board are rejected;
5. future board-specific Activity is not delivered.

The stale revoked-board problem is resolved in the current implementation.

---

# REST and WebSocket Relationship

Kolo does not treat the Activity payload as a complete domain-state replacement.

The design uses:

```text
WebSocket = change notification
REST      = authoritative state retrieval
```

## Benefits

This approach:

- keeps PostgreSQL-backed service state authoritative;
- avoids duplicating complex domain logic in the browser;
- reduces client-side reconciliation risk;
- supports reconnect recovery;
- supports manual refresh and polling comparison;
- keeps event payloads focused and stable.

---

# Board Creation Flow

```text
Authenticated account creates board through REST
    |
    v
Board is persisted with authenticated owner
    |
    v
BOARD_CREATED is persisted
    |
    v
Global private Activity is sent
    |
    v
Frontend reloads accessible boards
```

The new board appears for the owner without requiring a manual page refresh.

---

# Board Update Flow

```text
Owner updates board through REST
    |
    v
Ownership is verified
    |
    v
Board changes are persisted
    |
    v
BOARD_UPDATED is persisted
    |
    v
Current participants receive private Activity
    |
    v
Board list and selected-board state reload
```

Shared members receive the update because current board membership is used for recipient resolution.

---

# Board Deletion Flow

```text
Owner deletes board through REST
    |
    v
BOARD_DELETED is persisted before deletion
    |
    v
Board and child data are deleted
    |
    v
Deleted-board event falls back to actor delivery
    |
    v
Frontend removes board using event.boardId
```

The board cannot be reloaded after deletion.

The event payload carries the board ID so the frontend can remove the board directly.

---

# Column Event Flow

Column operations require owner-or-member access.

## Column Creation

```text
Column persisted
    |
    v
COLUMN_CREATED persisted
    |
    v
Participants notified
    |
    v
Selected board reloads
```

## Column Update

Column updates can change:

- name;
- position;
- both name and position.

`COLUMN_UPDATED` Activity describes the actual old and new values.

Authorized participants receive the event and reload the board state.

## Column Deletion

```text
COLUMN_DELETED persisted
    |
    v
Contained tasks explicitly deleted
    |
    v
Column deleted
    |
    v
Participants notified
    |
    v
Selected board reloads
```

---

# Task Event Flow

Task operations require owner-or-member access.

## Task Creation

```text
Task persisted
    |
    v
TASK_CREATED persisted
    |
    v
Participants notified
    |
    v
Task state reloads
```

## Task Update

```text
Task updated
    |
    v
TASK_UPDATED persisted
    |
    v
Participants notified
    |
    v
Task state reloads
```

## Task Deletion

```text
Task deleted
    |
    v
Remaining positions normalized
    |
    v
TASK_DELETED persisted
    |
    v
Participants notified
    |
    v
Task state reloads
```

---

# Unified Task Movement Flow

All task movement interactions use:

```text
PATCH /api/tasks/{taskId}/move
```

The endpoint supports:

- same-column Move up;
- same-column Move down;
- cross-column drag-and-drop;
- move-to-column dropdown actions.

## Same-Column Movement

```text
Movement request
    |
    v
Current task and target column access verified
    |
    v
Task removed from current ordering
    |
    v
Requested position clamped
    |
    v
Task inserted at destination
    |
    v
Column positions normalized
    |
    v
TASK_MOVED persisted
    |
    v
Participants notified
```

## Cross-Column Movement

```text
Movement request
    |
    v
Source-task and target-column access verified
    |
    v
Task removed from source ordering
    |
    v
Source column normalized
    |
    v
Target position clamped
    |
    v
Task inserted into target column
    |
    v
Target column normalized
    |
    v
TASK_MOVED persisted
    |
    v
Participants notified
```

## No-Op Movement

Moving a task to its current column and position is a no-op.

A no-op:

- does not write task data;
- does not persist `TASK_MOVED`;
- does not broadcast a movement event;
- returns the existing task response.

## Activity Position Presentation

Task positions are zero-based in the API and database.

Human-readable Activity uses one-based positions.

Example:

```text
Task "Moved task" was moved from position 3 to position 1 in column "To Do".
```

---

# Frontend Real-Time Client

The frontend real-time client is implemented in:

```text
frontend/src/api/realtimeActivity.ts
```

The client uses:

```text
@stomp/stompjs
sockjs-client
```

## Session Requirement

A stored authenticated session is required before creating the STOMP client.

If no session exists, the client throws:

```text
An authenticated session is required for real-time updates
```

## Connect Headers

The client sends:

```http
Authorization: <tokenType> <token>
```

The normal token type is:

```text
Bearer
```

## SockJS Factory

The client creates the transport with:

```text
${API_BASE_URL}/ws
```

In Docker, `API_BASE_URL` is empty, producing the same-origin path:

```text
/ws
```

## Reconnect Delay

The configured reconnect delay is:

```text
5000 milliseconds
```

After an unexpected close, STOMP attempts reconnection after five seconds.

---

# Frontend Subscription Lifecycle

## Board Subscription

`subscribeToBoardActivity(...)` subscribes to:

```text
/user/queue/boards/{boardId}/activity
```

When the client reconnects:

1. `onConnect` runs again;
2. any previous subscription reference is unsubscribed;
3. one new board subscription is created.

This prevents duplicate board subscriptions after reconnect.

## Global Subscription

`subscribeToGlobalActivity(...)` subscribes to:

```text
/user/queue/activity
```

The global subscription handles board-list and membership-change notifications.

## Cleanup

Each subscription helper returns a cleanup function.

Cleanup:

- marks the disconnect as intentional;
- unsubscribes the current STOMP subscription;
- deactivates the STOMP client.

## Intentional and Unexpected Disconnects

Intentional disconnect:

```text
status -> disconnected
```

Unexpected socket close:

```text
status -> connecting
```

The connecting state reflects that automatic reconnect is pending.

---

# Connection Status

The frontend models:

```text
connecting
connected
disconnected
error
```

The Activity UI presents readable states such as:

```text
Live
Connecting
Offline
Connection issue
```

Status changes are driven by:

- activation;
- successful STOMP connection;
- disconnect;
- STOMP error;
- WebSocket error;
- WebSocket close;
- synchronization-mode changes.

---

# Activity Feed Integration

`ActivityFeed` supports three synchronization modes:

```text
websocket
polling
manual
```

The selected mode affects both runtime behavior and the visible synchronization status.

## Event Deduplication

The Activity Feed maintains a set of known Activity IDs.

When a real-time event arrives:

1. the event ID is checked;
2. an already-known event is ignored;
3. a new event is added;
4. the event is inserted at the beginning of the feed;
5. a short newly-received highlight is applied;
6. relevant board state can be refreshed.

This prevents duplicate visual Activity entries when REST and WebSocket updates overlap.

## Relative Time Updates

The Activity Feed periodically updates relative time labels without reloading Activity data.

---

# WebSocket Synchronization Mode

In WebSocket mode:

1. existing board Activity is loaded through REST;
2. the board-specific STOMP subscription is activated;
3. newly delivered events are inserted immediately;
4. the parent workspace receives the event callback;
5. relevant protected state is refreshed;
6. connection status remains visible.

This is the default real-time collaboration mode.

---

# HTTP Polling Comparison Mode

Polling mode exists for research comparison.

The current interval is:

```text
5000 milliseconds
```

In polling mode:

1. the WebSocket board subscription is disabled;
2. the frontend calls the board Activity REST endpoint every five seconds;
3. newly observed Activity IDs are detected;
4. relevant board state is refreshed;
5. polling request count is displayed;
6. the last polling-check time is displayed.

Polling usually introduces a delay of up to one polling interval.

Polling also creates repeated HTTP requests when no state changed.

---

# Manual Refresh Baseline Mode

Manual mode provides the no-automatic-synchronization baseline.

In manual mode:

- the WebSocket subscription is disabled;
- periodic polling is disabled;
- Activity changes appear only after the user activates refresh;
- the refresh action uses the protected board Activity REST endpoint.

Manual mode provides:

- minimal background traffic;
- no automatic propagation;
- direct dependence on user action.

---

# Research Comparison

The Activity Feed allows direct comparison of:

```text
Manual refresh
HTTP polling
WebSocket live updates
WebSocket reconnect behavior
```

## Manual Refresh

Characteristics:

- no automatic update;
- explicit user action;
- low idle request overhead;
- highest interaction cost.

## HTTP Polling

Characteristics:

- fixed five-second interval;
- repeated REST requests;
- update delay bounded by the polling interval;
- requests continue even when no data changes.

## WebSocket

Characteristics:

- persistent authenticated connection;
- near-immediate change notification;
- lower idle request repetition;
- reconnect behavior after interruption;
- targeted participant delivery.

## Research Scope

The original synchronization experiment was completed before the final secured Kolo architecture.

Experiment-time procedures and observations remain preserved in the research files.

The current Kolo implementation adds:

- JWT-authenticated STOMP connections;
- ownership and membership authorization;
- participant-targeted private queues;
- persisted membership Activity;
- automatic revocation cleanup;
- normalized task ordering;
- Docker and Nginx proxying.

The historical experiment must not be rewritten as though all later features existed at measurement time.

---

# Historical Frontend Integration Issues

## SockJS and Vite `global`

An earlier SockJS integration produced a browser error because part of the dependency expected a Node-style `global` variable.

The frontend fixed this by defining the expected global alias in the browser entry path before the SockJS client initializes.

The fix allowed the browser bundle to use SockJS in the Vite environment.

## Authentication Timing

Another integration issue occurred when a WebSocket subscription was attempted before an authenticated session was available.

The final architecture connects only after authentication is established.

The real-time client reads the stored authenticated session and refuses to connect without one.

## Duplicate Subscription Prevention

Reconnect behavior can cause duplicate event handling if old subscription references are retained.

The final client unsubscribes the previous board subscription before creating a new one inside `onConnect`.

## Revoked Selection Cleanup

Earlier membership revocation behavior removed backend access but could leave a stale frontend board shell until refresh.

The current frontend reloads accessible boards after `MEMBER_REMOVED` and clears selected-board state when the revoked board is no longer accessible.

---

# Automated Verification

## Backend Baseline

The verified backend suite contains:

```text
168 tests
0 failures
0 errors
0 skipped
```

## WebSocket Authentication Tests

`WebSocketAuthenticationInterceptorTest` verifies:

- valid bearer-token authentication;
- authenticated principal email;
- missing authorization rejection;
- blank bearer-token rejection;
- missing account rejection;
- invalid token rejection;
- malformed token rejection;
- non-`CONNECT` frames pass through.

## Activity Broadcaster Tests

`ActivityEventBroadcasterTest` verifies:

- delivery to owner and current members;
- global and board-specific destinations;
- boardless event delivery;
- deleted-board actor fallback;
- normalized recipient emails;
- deduplicated recipients;
- removed-member exclusion;
- global-only revocation notification.

## Activity Service Tests

`ActivityEventServiceTest` verifies:

- save before broadcast;
- actor association;
- accessible global Activity;
- all actors for an accessible board;
- board-specific access checks;
- hidden Activity for missing or inaccessible boards.

## Membership Listener Tests

`BoardMembershipChangedListenerTest` verifies:

- member addition records Activity;
- member addition does not need extra global-only delivery;
- member removal records Activity;
- member removal sends an additional global-only notification to the removed account.

## Service and Controller Coverage

The broader backend suite verifies WebSocket-triggering behavior for:

- board creation;
- board update;
- board deletion;
- column creation;
- column update;
- column deletion;
- task creation;
- task update;
- task movement;
- task ordering;
- task deletion;
- member addition;
- member removal.

---

# Runtime Acceptance Verification

Manual and automated acceptance testing has verified:

- JWT-authenticated WebSocket connection;
- owner event delivery;
- member event delivery;
- same-account multi-session updates;
- shared-member real-time updates;
- unrelated-account isolation;
- task movement synchronization;
- same-column ordering synchronization;
- Activity actor attribution;
- membership addition Activity;
- membership removal Activity;
- removed-account global notification;
- absence of future board-specific delivery after revocation;
- automatic revoked-board removal;
- automatic selected-board cleanup;
- reconnect behavior;
- desktop, tablet, and mobile presentation;
- Docker Nginx `/ws` proxy behavior.

The deterministic Docker demo provides a repeatable two-session verification path through:

```text
Demo Owner
Demo Collaborator
Kolo Release Workspace
```

---

# Failure and Recovery Behavior

## Invalid JWT

An invalid JWT prevents the STOMP connection from being authenticated.

No private subscription is established.

## Backend Unavailable

The client reports an error or connecting state.

Automatic reconnect remains scheduled through the STOMP reconnect delay.

## Network Interruption

An unexpected WebSocket close changes status to:

```text
connecting
```

The client attempts reconnection after five seconds.

## Intentional Cleanup

Changing board, changing synchronization mode, logging out, or unmounting a component runs the subscription cleanup.

The client unsubscribes and deactivates.

## Missed Events

REST remains authoritative.

After reconnect, board and Activity state can be reloaded through protected REST endpoints.

Durable Activity history prevents the WebSocket channel from being the only record of a domain action.

---

# Security Properties

The current design provides:

- JWT validation before private WebSocket use;
- principal-based private destinations;
- current-membership recipient calculation;
- unrelated-account exclusion;
- immediate backend revocation;
- global-only notification for removed accounts;
- no board-specific notification after removal;
- protected REST reconciliation;
- not-found behavior for inaccessible board data.

The current WebSocket endpoint allows wildcard origin patterns in the backend configuration.

The normal Docker browser path remains same-origin through Nginx.

A public production deployment should restrict allowed origin patterns explicitly.

---

# Current Design Boundaries

Kolo's WebSocket design is complete for the current portfolio scope.

The verified runtime uses:

```text
one Spring Boot backend instance
Spring in-memory simple broker
one PostgreSQL instance
private user destinations
```

Current boundaries include:

- no external message broker such as RabbitMQ or ActiveMQ;
- no horizontal multi-instance WebSocket session distribution;
- no broker relay;
- no cross-node user-destination registry;
- no client-to-server STOMP domain command handlers;
- no message replay protocol beyond durable REST Activity history;
- no optimistic-locking conflict response for simultaneous writes;
- basic Activity-ID deduplication rather than a distributed event identifier;
- wildcard backend WebSocket origin patterns for local development;
- no public TLS deployment.

These boundaries do not block the verified Kolo collaboration workflow. They describe infrastructure that would be required for a horizontally scaled public production deployment.

---

# Design Summary

Kolo uses a persistence-first, participant-targeted real-time architecture.

The final design is:

```text
Authenticated REST command
    |
    v
Authorization and domain validation
    |
    v
PostgreSQL state change
    |
    v
Persisted actor-attributed Activity
    |
    v
Current participant resolution
    |
    v
Private STOMP delivery
    |
    v
Protected REST state refresh
```

Membership changes extend this flow with after-commit processing:

```text
Membership transaction
    |
    v
Transaction commits
    |
    v
Persist membership Activity
    |
    v
Notify current participants
    |
    v
Notify removed account globally when required
    |
    v
Reload accessible boards and clear revoked selection
```

The result provides:

- durable history;
- authenticated real-time delivery;
- owner and member collaboration;
- immediate revocation;
- unrelated-account isolation;
- reconnect recovery;
- same-account synchronization;
- research comparison between manual refresh, polling, and WebSocket modes;
- a reproducible Docker demonstration path.
