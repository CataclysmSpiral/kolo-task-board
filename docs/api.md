# API Documentation

## Overview

This document describes the REST API for the Real-Time Collaborative Engineering Board backend.

The backend currently supports:

- Health checking
- Backend user registration
- Backend user login
- JWT bearer token generation after successful authentication
- Board management
- Board editing
- Board deletion
- Board column management
- Task management
- Task movement between columns
- Task editing
- Task deletion
- Activity history

The API is implemented using Java Spring Boot and stores data in PostgreSQL.

---

## Base URL

For local development:

    http://localhost:8080

---

## CORS Note

The backend includes CORS configuration for local frontend development.

During development, the React frontend runs at:

    http://localhost:5173

The Spring Boot backend runs at:

    http://localhost:8080

The backend currently allows the local frontend origin to call API routes matching `/api/**`.

The CORS configuration is implemented in:

    backend/src/main/java/io/github/cataclysmspiral/engineeringboard/config/CorsConfig.java

---

## Frontend Usage Note

The React TypeScript frontend now consumes part of this REST API directly from the browser.

Current frontend API usage:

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
GET /api/activity
GET /api/boards/{boardId}/activity
```

The frontend uses `GET /api/boards` to display persisted boards from PostgreSQL.

The frontend uses `POST /api/boards` to create new boards from the browser.

The frontend uses `PATCH /api/boards/{id}` to edit board names and descriptions from the browser.

The frontend uses `DELETE /api/boards/{id}` to delete boards from the browser.

The frontend uses `GET /api/boards/{boardId}/columns` to display columns for the selected board.

The frontend uses `POST /api/boards/{boardId}/columns` to create new columns from the browser.

The frontend uses `GET /api/columns/{columnId}/tasks` to display tasks inside the correct column.

The frontend uses `POST /api/columns/{columnId}/tasks` to create new tasks from the browser.

The frontend uses `PATCH /api/tasks/{taskId}` to edit task titles and descriptions from the browser.

The frontend uses `PATCH /api/tasks/{taskId}/move` to move tasks between columns from the browser through both drag-and-drop and the Move to dropdown fallback.

The frontend uses `DELETE /api/tasks/{taskId}` to delete tasks from the browser.

The frontend uses `GET /api/boards/{boardId}/activity` to display board-specific activity history in the selected board view.

The global activity endpoint `GET /api/activity` remains available for future global activity dashboard features.

The frontend also connects to the backend WebSocket/STOMP endpoint for real-time board activity updates and real-time board-list refresh.

Current frontend WebSocket usage:

```text
/ws
/topic/activity
/topic/boards/{boardId}/activity
```

The frontend connects to `/ws` and subscribes to `/topic/activity` for global board-list updates.

The frontend also subscribes to `/topic/boards/{boardId}/activity` when a board is selected.

When another browser session creates, edits, or deletes a board, the backend broadcasts a board-level activity event through the global activity topic.

The board list handles board-level real-time events as follows:

```text
BOARD_CREATED -> reload board list through GET /api/boards
BOARD_UPDATED -> reload board list through GET /api/boards
BOARD_DELETED -> remove the board immediately from frontend state using event.boardId
```

The BOARD_DELETED event is handled directly from the event payload because the backend records and broadcasts the delete event before the board deletion is fully reflected in the board-list API response. Removing the board immediately prevents another browser tab from showing stale board data until manual refresh.

When another browser session creates, updates, moves, or deletes board-related task data, the backend broadcasts a board-specific activity event. The frontend receives that event, updates the activity feed immediately, and refreshes relevant board task or column data through the existing REST API clients.

This means the REST API remains the reliable source for persisted state, while WebSocket events provide real-time notifications.

This confirms that the board, board editing, board deletion, column, task creation, task editing, task deletion, task movement, activity, global board-list WebSocket refresh, and board-specific WebSocket activity integrations are now connected to the frontend application.

---

## Error Response Format

The API returns structured JSON error responses for not-found resources, authentication failures, duplicate-resource conflicts, and validation errors.

Example HTTP 404 response:

    {
      "status": 404,
      "error": "Not Found",
      "message": "Board not found with ID: 999",
      "path": "/api/boards/999",
      "timestamp": "2026-07-03T12:30:57.813144Z"
    }

Current structured not-found responses are used by:

- GET /api/boards/{id}
- PATCH /api/boards/{id}
- DELETE /api/boards/{id}
- POST /api/boards/{boardId}/columns
- POST /api/columns/{columnId}/tasks
- PATCH /api/tasks/{taskId}
- PATCH /api/tasks/{taskId}/move
- DELETE /api/tasks/{taskId}

Current structured authentication and conflict responses are used by:

- POST /api/auth/login
- POST /api/auth/register

The error response fields are:

- status: HTTP status code
- error: HTTP reason phrase
- message: human-readable explanation
- path: request path that caused the error
- timestamp: time when the error response was created

Validation errors also use the structured error response format.

Example HTTP 400 validation response:

    {
      "status": 400,
      "error": "Bad Request",
      "message": "Validation failed",
      "path": "/api/boards",
      "timestamp": "2026-07-03T17:18:33.072925Z",
      "fieldErrors": {
        "name": "Board name is required"
      }
    }

Validation error responses include a fieldErrors object.

Each key is the invalid field name.

Each value is the validation message for that field.

Invalid login credentials return a structured HTTP 401 response.

Example HTTP 401 response:

    {
      "status": 401,
      "error": "Unauthorized",
      "message": "Invalid email or password",
      "path": "/api/auth/login",
      "timestamp": "2026-07-10T15:30:00Z"
    }

Duplicate registration attempts return a structured HTTP 409 response.

Example HTTP 409 response:

    {
      "status": 409,
      "error": "Conflict",
      "message": "Email is already registered",
      "path": "/api/auth/register",
      "timestamp": "2026-07-10T15:31:00Z"
    }

# Health API

## GET /api/health

Checks whether the backend is running.

Example request:

    curl -i http://localhost:8080/api/health

Example response:

    {
      "status": "UP",
      "service": "taskboard-backend"
    }

---

# Authentication API

The backend now supports register and login endpoints.

These endpoints are implemented in the backend and return JWT bearer tokens after successful authentication.

Important current scope note:

```text
Backend register/login endpoints are implemented.
Frontend register/login UI is implemented.
The frontend stores the auth session locally and syncs login/logout across browser tabs.
Existing board, column, task, and activity APIs are not JWT-protected yet.
User-specific boards and ownership access control are planned next.
```

---

## POST /api/auth/register

Registers a new user account.

Example request:

    curl -i -X POST http://localhost:8080/api/auth/register \
      -H "Content-Type: application/json" \
      -d '{"displayName":"Portfolio Student","email":"student@example.com","password":"strong-password"}'

Request body:

    {
      "displayName": "Portfolio Student",
      "email": "student@example.com",
      "password": "strong-password"
    }

Successful response:

    {
      "token": "eyJhbGciOiJIUzI1NiJ9...",
      "tokenType": "Bearer",
      "user": {
        "id": 1,
        "displayName": "Portfolio Student",
        "email": "student@example.com",
        "createdAt": "2026-07-10T10:00:00Z",
        "updatedAt": "2026-07-10T10:00:00Z"
      }
    }

Registration behavior:

- The submitted email is normalized before being stored.
- The password is hashed with BCrypt before being stored.
- Plain-text passwords are never returned by the API.
- The response includes safe user information only.
- The response includes a JWT bearer token.

If the email is already registered, the API returns:

    HTTP/1.1 409 Conflict

---

## POST /api/auth/login

Authenticates an existing user account.

Example request:

    curl -i -X POST http://localhost:8080/api/auth/login \
      -H "Content-Type: application/json" \
      -d '{"email":"student@example.com","password":"strong-password"}'

Request body:

    {
      "email": "student@example.com",
      "password": "strong-password"
    }

Successful response:

    {
      "token": "eyJhbGciOiJIUzI1NiJ9...",
      "tokenType": "Bearer",
      "user": {
        "id": 1,
        "displayName": "Portfolio Student",
        "email": "student@example.com",
        "createdAt": "2026-07-10T10:00:00Z",
        "updatedAt": "2026-07-10T10:00:00Z"
      }
    }

Login behavior:

- The submitted email is normalized before lookup.
- The submitted password is compared against the stored BCrypt hash.
- The API returns a generic login failure message so it does not reveal whether the email or password was incorrect.
- The response includes a JWT bearer token after successful authentication.

If credentials are invalid, the API returns:

    HTTP/1.1 401 Unauthorized

---

# Board API

## GET /api/boards

Returns all boards.

Example request:

    curl -i http://localhost:8080/api/boards

Example response:

    [
      {
        "id": 1,
        "name": "Engineering Workflow Board",
        "description": "Tasks for managing a software engineering project",
        "createdAt": "2026-07-01T17:14:33.397992Z",
        "updatedAt": "2026-07-01T17:14:33.397992Z"
      }
    ]

---

## GET /api/boards/{id}

Returns one board by ID.

Example request:

    curl -i http://localhost:8080/api/boards/1

Successful response:

    {
      "id": 1,
      "name": "Engineering Workflow Board",
      "description": "Tasks for managing a software engineering project",
      "createdAt": "2026-07-01T17:14:33.397992Z",
      "updatedAt": "2026-07-01T17:14:33.397992Z"
    }

If the board does not exist, the API returns:

    HTTP/1.1 404

---

## POST /api/boards

Creates a new board.

Example request:

    curl -i -X POST http://localhost:8080/api/boards \
      -H "Content-Type: application/json" \
      -d '{"name":"Engineering Workflow Demo","description":"A board created to test activity event history"}'

Request body:

    {
      "name": "Engineering Workflow Demo",
      "description": "A board created to test activity event history"
    }

Example response:

    {
      "id": 3,
      "name": "Engineering Workflow Demo",
      "description": "A board created to test activity event history",
      "createdAt": "2026-07-02T16:33:17.854844Z",
      "updatedAt": "2026-07-02T16:33:17.854844Z"
    }

Creating a board records this activity event:

    BOARD_CREATED

---

## PATCH /api/boards/{id}

Updates an existing board name and description.

Example request:

```bash
curl -i -X PATCH http://localhost:8080/api/boards/1 \
  -H "Content-Type: application/json" \
  -d '{"name":"Updated Engineering Board","description":"Updated board description"}'
```

Request body:

```json
{
  "name": "Updated Engineering Board",
  "description": "Updated board description"
}
```

Example response:

```json
{
  "id": 1,
  "name": "Updated Engineering Board",
  "description": "Updated board description",
  "createdAt": "2026-07-02T10:00:00Z",
  "updatedAt": "2026-07-09T17:45:00Z"
}
```

Updating a board records this activity event:

```text
BOARD_UPDATED
```

If the board does not exist, the API returns:

```text
HTTP/1.1 404
```

---

## DELETE /api/boards/{id}

Deletes an existing board.

Deleting a board also deletes its columns and tasks. Existing activity events remain stored because activity events keep ID values instead of entity relationships.

Example request:

```bash
curl -i -X DELETE http://localhost:8080/api/boards/1
```

Successful response:

```text
HTTP/1.1 204 No Content
```

Deleting a board records this activity event before deletion:

```text
BOARD_DELETED
```

If the board does not exist, the API returns:

```text
HTTP/1.1 404
```

---

# Board Column API

## GET /api/boards/{boardId}/columns

Returns all columns for a board, ordered by position.

Example request:

    curl -i http://localhost:8080/api/boards/1/columns

Example response:

    [
      {
        "id": 1,
        "boardId": 1,
        "name": "To Do",
        "position": 0,
        "createdAt": "2026-07-02T14:05:22.831411Z",
        "updatedAt": "2026-07-02T14:05:22.831411Z"
      },
      {
        "id": 2,
        "boardId": 1,
        "name": "In Progress",
        "position": 1,
        "createdAt": "2026-07-02T14:07:37.247790Z",
        "updatedAt": "2026-07-02T14:07:37.247790Z"
      }
    ]

---

## POST /api/boards/{boardId}/columns

Creates a new column inside a board.

Example request:

    curl -i -X POST http://localhost:8080/api/boards/1/columns \
      -H "Content-Type: application/json" \
      -d '{"name":"To Do","position":0}'

Request body:

    {
      "name": "To Do",
      "position": 0
    }

Example response:

    {
      "id": 1,
      "boardId": 1,
      "name": "To Do",
      "position": 0,
      "createdAt": "2026-07-02T14:05:22.831411Z",
      "updatedAt": "2026-07-02T14:05:22.831411Z"
    }

Creating a column records this activity event:

    COLUMN_CREATED

---

# Task API

## GET /api/columns/{columnId}/tasks

Returns all tasks inside a column, ordered by position.

Example request:

    curl -i http://localhost:8080/api/columns/1/tasks

Example response:

    [
      {
        "id": 1,
        "columnId": 1,
        "title": "Create backend API",
        "description": "Build REST endpoints for boards, columns, and tasks",
        "position": 0,
        "createdAt": "2026-07-02T15:34:27.541911Z",
        "updatedAt": "2026-07-02T15:34:27.541911Z"
      }
    ]

---

## POST /api/columns/{columnId}/tasks

Creates a new task inside a column.

Example request:

    curl -i -X POST http://localhost:8080/api/columns/1/tasks \
      -H "Content-Type: application/json" \
      -d '{"title":"Create backend API","description":"Build REST endpoints for boards, columns, and tasks","position":0}'

Request body:

    {
      "title": "Create backend API",
      "description": "Build REST endpoints for boards, columns, and tasks",
      "position": 0
    }

Example response:

    {
      "id": 1,
      "columnId": 1,
      "title": "Create backend API",
      "description": "Build REST endpoints for boards, columns, and tasks",
      "position": 0,
      "createdAt": "2026-07-02T15:34:27.541911Z",
      "updatedAt": "2026-07-02T15:34:27.541911Z"
    }

Creating a task records this activity event:

    TASK_CREATED

---

## PATCH /api/tasks/{taskId}

Updates an existing task title and description.

Example request:

```bash
curl -i -X PATCH http://localhost:8080/api/tasks/1 \
  -H "Content-Type: application/json" \
  -d '{"title":"Update backend API documentation","description":"Document task update and delete endpoints"}'
```

Request body:

```json
{
  "title": "Update backend API documentation",
  "description": "Document task update and delete endpoints"
}
```

Example response:

```json
{
  "id": 1,
  "columnId": 1,
  "title": "Update backend API documentation",
  "description": "Document task update and delete endpoints",
  "position": 0,
  "createdAt": "2026-07-02T15:34:27.541911Z",
  "updatedAt": "2026-07-08T18:20:00.000000Z"
}
```

Updating a task records this activity event:

```text
TASK_UPDATED
```

If the task does not exist, the API returns:

```text
HTTP/1.1 404
```

## PATCH /api/tasks/{taskId}/move

Moves a task to another column and updates its position.

Example request:

    curl -i -X PATCH http://localhost:8080/api/tasks/1/move \
      -H "Content-Type: application/json" \
      -d '{"targetColumnId":2,"newPosition":0}'

Request body:

    {
      "targetColumnId": 2,
      "newPosition": 0
    }

Example response:

    {
      "id": 1,
      "columnId": 2,
      "title": "Create backend API",
      "description": "Build REST endpoints for boards, columns, and tasks",
      "position": 0,
      "createdAt": "2026-07-02T15:34:27.541911Z",
      "updatedAt": "2026-07-02T16:55:44.245758Z"
    }

Moving a task records this activity event:

    TASK_MOVED

---

## DELETE /api/tasks/{taskId}

Deletes an existing task.

Example request:

```bash
curl -i -X DELETE http://localhost:8080/api/tasks/1
```

Successful response:

```text
HTTP/1.1 204 No Content
```

Deleting a task records this activity event before the task is deleted:

```text
TASK_DELETED
```

If the task does not exist, the API returns:

```text
HTTP/1.1 404
```

---

# Activity API

## GET /api/activity

Returns all activity events in the system, ordered from newest to oldest.

Example request:

    curl -i http://localhost:8080/api/activity

Example response:

    [
      {
        "id": 4,
        "eventType": "TASK_MOVED",
        "message": "Task \"Create backend API\" was moved from column \"To Do\" to column \"In Progress\".",
        "boardId": 1,
        "columnId": 2,
        "taskId": 1,
        "createdAt": "2026-07-02T16:55:44.280036Z"
      }
    ]

---

## GET /api/boards/{boardId}/activity

Returns activity events for one board, ordered from newest to oldest.

Example request:

    curl -i http://localhost:8080/api/boards/3/activity

Example response:

    [
      {
        "id": 3,
        "eventType": "TASK_CREATED",
        "message": "Task \"Compare WebSockets and polling\" was created in column \"Research Backlog\".",
        "boardId": 3,
        "columnId": 4,
        "taskId": 3,
        "createdAt": "2026-07-02T16:34:42.427947Z"
      },
      {
        "id": 2,
        "eventType": "COLUMN_CREATED",
        "message": "Column \"Research Backlog\" was created in board \"Engineering Workflow Demo\".",
        "boardId": 3,
        "columnId": 4,
        "taskId": null,
        "createdAt": "2026-07-02T16:34:09.055482Z"
      },
      {
        "id": 1,
        "eventType": "BOARD_CREATED",
        "message": "Board \"Engineering Workflow Demo\" was created.",
        "boardId": 3,
        "columnId": null,
        "taskId": null,
        "createdAt": "2026-07-02T16:33:17.926073Z"
      }
    ]

---

# Current Activity Event Types

The backend currently records these event types:

- BOARD_CREATED
- BOARD_UPDATED
- BOARD_DELETED
- COLUMN_CREATED
- TASK_CREATED
- TASK_UPDATED
- TASK_MOVED
- TASK_DELETED

These events are part of the event-driven foundation of the system.

Later, these activity events can support:

- real-time WebSocket broadcasts
- activity feed in the frontend
- audit/history trail
- research comparison of WebSocket synchronization vs HTTP polling

---

# Current API Design Notes

The backend uses DTOs instead of exposing database entities directly.

Current DTO examples:

- RegisterRequest
- LoginRequest
- AuthResponse
- UserAccountResponse
- CreateBoardRequest
- BoardResponse
- UpdateBoardRequest
- UpdateTaskRequest
- CreateBoardColumnRequest
- BoardColumnResponse
- CreateTaskRequest
- MoveTaskRequest
- TaskResponse
- ActivityEventResponse

This keeps the database model separate from the public API structure.

---

# Planned Future API Improvements

Planned improvements include:

- JWT bearer token authentication for protected board, column, task, and activity routes
- user-specific boards
- board ownership and access control
- board membership authorization
- optional client-to-server WebSocket handlers
- OpenAPI or Swagger documentation
