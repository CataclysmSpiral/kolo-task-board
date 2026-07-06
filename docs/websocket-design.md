# WebSocket Design

## Overview

This document explains the WebSocket design for the Real-Time Collaborative Engineering Board.

The backend now includes a WebSocket/STOMP foundation that allows activity events to be broadcast to connected clients.

The current implementation supports backend-side broadcasting. The React frontend currently uses REST API integration for board listing, board creation, column listing, column creation, task listing, task creation, task movement, and board-specific activity history. Frontend WebSocket integration is planned for a later phase.

---

# Purpose

The purpose of WebSocket support is to enable real-time collaboration.

In a collaborative board, multiple users may view the same board at the same time.

When one user creates a board, creates a column, creates a task, or moves a task, other connected clients should eventually receive the update without refreshing the page.

---

# Current Backend WebSocket Foundation

The backend currently includes:

- WebSocketConfig
- ActivityEventBroadcaster
- ActivityEventService integration
- WebSocket broadcaster tests
- runtime verification through the SockJS info endpoint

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
- COLUMN_CREATED
- TASK_CREATED
- TASK_MOVED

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

The current WebSocket implementation is a backend foundation.

The following parts are not implemented yet:

- React frontend WebSocket client
- user authentication for WebSocket connections
- board membership authorization
- reconnect handling
- duplicate event handling
- client-side state synchronization
- conflict handling for simultaneous task movement
- production-grade external message broker

The current message broker is Spring’s simple in-memory broker.

This is suitable for the current development phase.

For larger deployments, an external broker may be considered later.

---

# Current Frontend Integration Status

The React frontend has started with REST API integration before WebSocket integration.

Current frontend behavior:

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

This allows the browser to load boards from PostgreSQL, create new boards, load columns for a selected board, create new columns, load tasks inside columns, create new tasks, move tasks between columns, and display board-specific activity history through the Spring Boot backend.

The current activity feed uses REST-based loading and refresh behavior. This gives users visible activity history before the frontend WebSocket client is implemented.

Later, the same activity events can be delivered through WebSocket subscriptions so other browser sessions can receive board updates automatically.

Task movement already records `TASK_MOVED` activity events in the backend. The current frontend updates task lists through REST-based refresh behavior after movement. Later, WebSocket subscriptions can be used so other browser sessions receive task movement updates automatically.

The WebSocket design remains focused on future real-time activity updates. Later, the frontend will subscribe to board-specific activity topics so multiple browser sessions can receive updates without refreshing.

---

# Planned Frontend WebSocket Flow

Later, the React frontend will connect to:

    /ws

The frontend will subscribe to board-specific activity topics.

Example:

    /topic/boards/1/activity

Planned client behavior:

    User opens board 1
        |
        v
    Frontend loads board data using REST
        |
        v
    Frontend connects to /ws
        |
        v
    Frontend subscribes to /topic/boards/1/activity
        |
        v
    Another user creates or moves a task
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

# Planned Research Connection

This WebSocket design supports the project’s research plan.

The research compares:

- HTTP polling
- WebSocket-based updates

The activity event system makes this comparison easier because both approaches can observe the same event history.

## Polling Approach

A polling client may repeatedly call:

    GET /api/boards/{boardId}/activity

## WebSocket Approach

A WebSocket client may subscribe to:

    /topic/boards/{boardId}/activity

Both approaches can be compared using:

- update delay
- number of network requests
- backend workload
- implementation complexity
- user experience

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

- frontend live updates
- WebSocket-powered activity feed updates
- authenticated collaboration
- board-specific subscriptions
- research-based synchronization comparison
