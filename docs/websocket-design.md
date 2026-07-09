# WebSocket Design

## Overview

This document explains the WebSocket design for the Real-Time Collaborative Engineering Board.

The backend now includes a WebSocket/STOMP foundation that allows activity events to be broadcast to connected clients.

The current implementation supports backend-side broadcasting and frontend WebSocket/STOMP subscriptions. The React frontend currently uses REST API integration for persisted board state, a global WebSocket subscription for board-list refresh, and board-specific WebSocket subscriptions for selected-board activity updates.

---

# Purpose

The purpose of WebSocket support is to enable real-time collaboration.

In a collaborative board, multiple users may view the same board at the same time.

When one user creates a board, updates a board, deletes a board, creates a column, creates a task, updates a task, moves a task, or deletes a task, other connected clients should eventually receive the update without refreshing the page.

---

# Current Backend WebSocket Foundation

The backend currently includes:

- WebSocketConfig
- ActivityEventBroadcaster
- ActivityEventService integration
- WebSocket broadcaster tests
- runtime verification through the SockJS info endpoint
- React frontend WebSocket/STOMP subscription to the global activity topic and board-specific activity topics
- real-time activity feed updates across browser tabs
- real-time board refresh after activity events
- real-time connection status display
- improved reconnect status handling
- duplicate board activity subscription prevention during reconnects

The backend WebSocket endpoint is:

    /ws

The global activity topic is:

    /topic/activity

The board-specific activity topic format is:

    /topic/boards/{boardId}/activity

Example board-specific topic:

    /topic/boards/1/activity

---

# WebSocket Configuration

The WebSocket configuration is implemented in:

    backend/src/main/java/io/github/cataclysmspiral/engineeringboard/config/WebSocketConfig.java

The configuration enables STOMP messaging over WebSocket.

## WebSocket Endpoint

Browser clients will connect to:

    /ws

SockJS fallback support is enabled.

This means clients can use SockJS-compatible connection behavior if native WebSocket support is unavailable or restricted.

## Message Broker Prefix

The backend enables a simple in-memory broker for destinations starting with:

    /topic

Clients subscribe to /topic destinations to receive broadcast messages.

## Application Destination Prefix

The backend uses this application destination prefix:

    /app

This prefix is reserved for messages sent from clients to server-side message-handling methods.

The current backend does not yet define client-to-server WebSocket message handlers.

The first WebSocket phase focuses on server-to-client broadcasting.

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

When an important action happens, the backend records an ActivityEvent.

The event is then broadcast through WebSocket.

Current flow:

    User performs an action through REST API
        |
        v
    Controller receives HTTP request
        |
        v
    Service performs business logic
        |
        v
    Repository saves domain change
        |
        v
    ActivityEventService records activity event
        |
        v
    ActivityEventRepository saves event to PostgreSQL
        |
        v
    ActivityEventBroadcaster broadcasts event through WebSocket
        |
        v
    Connected clients receive the event

---

# Broadcast Destinations

## Global Activity Topic

All activity events are broadcast to:

    /topic/activity

This topic is useful for:

- global activity dashboards
- debugging real-time event flow
- system-wide activity feeds

## Board-Specific Activity Topic

If an activity event has a board ID, it is also broadcast to:

    /topic/boards/{boardId}/activity

Example:

    /topic/boards/1/activity

This topic is useful for clients viewing one specific board.

A browser displaying board 1 does not need to receive all global activity events. It can subscribe only to:

    /topic/boards/1/activity

This keeps the client-side update flow more focused.

---

# ActivityEventBroadcaster

The broadcaster is implemented in:

    backend/src/main/java/io/github/cataclysmspiral/engineeringboard/service/ActivityEventBroadcaster.java

Its responsibility is to convert an ActivityEvent into an ActivityEventResponse and send it to WebSocket topics.

Current broadcast behavior:

1. Every event is sent to /topic/activity.
2. If the event has a boardId, the event is also sent to /topic/boards/{boardId}/activity.

This means one event may be sent to two destinations:

    /topic/activity
    /topic/boards/1/activity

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

    GET /api/activity

or:

    GET /api/boards/{boardId}/activity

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
board name and description are updated
BOARD_UPDATED event is saved
BOARD_UPDATED event is broadcast
```

WebSocket destinations:

```text
/topic/activity
/topic/boards/{boardId}/activity
```

## Deleting a Board

REST command:

```text
DELETE /api/boards/{id}
```

Backend result:

```text
BOARD_DELETED event is saved before deletion
child tasks are deleted
child columns are deleted
board is deleted
BOARD_DELETED event is broadcast
```

WebSocket destinations:

```text
/topic/activity
/topic/boards/{boardId}/activity
```

The delete event is recorded before the board is deleted so the event can still include the board ID and board name. Existing activity history remains stored because activity events keep ID values instead of entity relationships.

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

The delete case is handled directly from the event payload because the backend records and broadcasts BOARD_DELETED before deleting the board and its child data.

---

## Creating a Task

REST command:

    POST /api/columns/{columnId}/tasks

Backend result:

    task is saved
    TASK_CREATED event is saved
    TASK_CREATED event is broadcast

WebSocket destinations:

    /topic/activity
    /topic/boards/{boardId}/activity

## Moving a Task

REST command:

    PATCH /api/tasks/{taskId}/move

Backend result:

    task column is updated
    task position is updated
    TASK_MOVED event is saved
    TASK_MOVED event is broadcast

WebSocket destinations:

    /topic/activity
    /topic/boards/{boardId}/activity

---

## Updating a Task

REST command:

```text
PATCH /api/tasks/{taskId}
```

Backend result:

- task title and description are updated
- TASK_UPDATED event is saved
- TASK_UPDATED event is broadcast

WebSocket destinations:

```text
/topic/activity
/topic/boards/{boardId}/activity
```

## Deleting a Task

REST command:

```text
DELETE /api/tasks/{taskId}
```

Backend result:

- TASK_DELETED event is saved before deletion
- task is deleted
- TASK_DELETED event is broadcast

WebSocket destinations:

```text
/topic/activity
/topic/boards/{boardId}/activity
```

The delete event is recorded before the task is deleted so the event can still include the task title, task ID, column ID, and board ID.

---

# Current Runtime Verification

The backend WebSocket/SockJS endpoint has been manually verified through:

    GET /ws/info

Example local test command:

    curl -i http://localhost:8080/ws/info

Expected behavior:

    HTTP/1.1 200

The response includes:

    "websocket": true

This confirms that the backend WebSocket endpoint is reachable.

---

# Current Automated Tests

The WebSocket foundation currently includes tests for:

- ActivityEventService
- ActivityEventBroadcaster

## ActivityEventServiceTest

This test verifies that:

- activity events are saved
- saved events are broadcast

## ActivityEventBroadcasterTest

This test verifies that:

- events are sent to /topic/activity
- board-specific events are sent to /topic/boards/{boardId}/activity
- events without board IDs are not sent to board-specific topics

---

# Current Limitations

The current WebSocket implementation includes a backend broadcasting foundation, a global frontend activity subscription for board-list updates, and a board-specific frontend activity subscription for selected-board activity updates.

The following limitations still exist:

- no authentication for WebSocket connections yet
- no board membership authorization yet
- reconnect behavior is improved but still uses the simple STOMP reconnect strategy
- duplicate event handling is basic
- frontend still uses REST refresh after WebSocket notifications
- polling and manual refresh comparison modes are intended for research and are not the default product behavior
- conflict handling for simultaneous task movement is not implemented yet
- no external production-grade message broker yet

The current message broker is Spring’s simple in-memory broker.

This is suitable for the current development phase.

For larger deployments, an external broker may be considered later.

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


The frontend also subscribes to the global activity topic for board-list updates:

```text
/topic/activity
```

The selected board activity feed subscribes to:

```text
/topic/boards/{boardId}/activity
```

WebSocket/STOMP is used for both global board-list updates and board-specific real-time activity notifications:

```text
/ws
/topic/activity
/topic/boards/{boardId}/activity
```

The board list uses the global `/topic/activity` subscription to react to board-level events from other browser sessions.

```text
BOARD_CREATED
BOARD_UPDATED
BOARD_DELETED
```

For BOARD_CREATED and BOARD_UPDATED, the frontend reloads the board list through GET /api/boards.

For BOARD_DELETED, the frontend removes the deleted board immediately from local board-list state using event.boardId. This avoids a stale board remaining visible in another browser tab if the delete event arrives before the board deletion is fully reflected in the board-list API response.

When a real-time activity event is received, the frontend updates the activity feed immediately and refreshes relevant board task or column data through existing REST API clients.

This allows the browser to load boards from PostgreSQL, create new boards, load columns for a selected board, create new columns, load tasks inside columns, create new tasks, edit tasks, delete tasks, move tasks between columns, and display board-specific activity history through the Spring Boot backend.

The current activity feed supports REST loading, WebSocket live updates, HTTP polling comparison mode, and manual refresh baseline mode. REST loads persisted activity history when the selected board opens, WebSocket subscriptions deliver new board activity events in real time across browser tabs, HTTP polling checks board activity every 5 seconds, and manual refresh reloads activity only after explicit user action.

The same activity events are now delivered through WebSocket subscriptions so other browser sessions can receive board activity updates automatically.

Board creation, board update, board deletion, task creation, task movement, task update, and task deletion can record activity events in the backend. The frontend currently receives board-specific activity events through WebSocket subscriptions, updates the activity feed immediately, and refreshes task lists through REST-based refresh behavior so relevant task changes become visible across browser sessions without manual refresh.

The WebSocket design now supports real-time board-specific activity updates in the frontend. Multiple browser sessions can receive activity events without refreshing, while the frontend still uses REST API clients to refresh persisted board state after those events.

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

The React frontend now connects to:

    /ws

The React frontend now subscribes to `/topic/activity` for global board-list updates.

The React frontend also subscribes to `/topic/boards/{boardId}/activity` for the selected board.

Current client behavior:

    User opens board 1
        |
        v
    Frontend loads board data using REST
        |
        v
    Frontend connects to /ws
        |
        v
    Frontend subscribes to /topic/activity for board-list updates
        |
        v
    Frontend subscribes to /topic/boards/1/activity for selected-board activity

        |
        v
    Another user creates, updates, moves, or deletes board-related data
        |
        v
    Backend broadcasts activity event
        |
        v
    Frontend receives event
        |
        v
    Frontend updates UI or refreshes board data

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

WebSocket live mode subscribes to board-specific activity events:

```text
/topic/boards/{boardId}/activity
```

The original synchronization research focused on board-specific activity subscriptions. The current product UI also uses the global activity topic for board-list refresh after board creation, editing, and deletion.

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

The current WebSocket design uses activity events as the bridge between backend state changes and real-time client notifications.

Current implemented flow:

    REST action
        -> database change
        -> activity event saved
        -> activity event broadcast

This design keeps persistent history and real-time updates connected.

It also keeps the project extensible for future features such as:

- authenticated collaboration
- board membership authorization
- user-specific boards
- client-to-server WebSocket handlers
- production-grade external message broker integration
- conflict handling for simultaneous task movement
