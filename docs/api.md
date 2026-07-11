# API Documentation

## Overview

This document describes the HTTP and real-time API contracts for the Real-Time Collaborative Engineering Board backend.

The backend currently supports:

- public health checking
- public user registration and login
- JWT bearer-token generation and validation
- JWT-protected board, column, task, and activity APIs
- user-specific board listing
- automatic board-owner assignment
- owner-scoped board lookup, editing, and deletion
- owner-scoped column listing and creation
- owner-scoped task listing, creation, editing, movement, and deletion
- owner-scoped global and board-specific activity history
- authenticated WebSocket/STOMP connections
- owner-specific real-time activity delivery through private user queues

The API is implemented using Java Spring Boot. Data is persisted in PostgreSQL, schema changes are managed by Flyway, and Hibernate validates the database schema.

---

## Base URL

For local development:

```http
http://localhost:8080
```

## Authentication Rules

Public HTTP endpoints:

```text
GET  /api/health
POST /api/auth/register
POST /api/auth/login
```

Protected HTTP endpoint groups:

```text
/api/boards/**
/api/columns/**
/api/tasks/**
/api/activity
```

Protected requests require:

```http
Authorization: Bearer <token>
```

A missing, malformed, expired, or invalid JWT causes the protected request to be rejected with HTTP `401 Unauthorized`.

Board, column, task, and activity authorization is owner-scoped. A resource that does not exist and a resource owned by another account use the same not-found behavior. This avoids revealing whether another user's numeric resource ID exists.

---

## CORS Note

The backend includes CORS configuration for local frontend development.

During development, the React frontend runs at:

```http
http://localhost:5173
```

The Spring Boot backend runs at:

```http
http://localhost:8080
```

The backend currently allows the local frontend origin to call API routes matching `/api/**`.

The CORS configuration is implemented in:

```text
backend/src/main/java/io/github/cataclysmspiral/engineeringboard/config/CorsConfig.java
```

---

## Frontend Usage Note

The React TypeScript frontend uses typed API clients for authentication and board workflows.

Current frontend HTTP API usage:

```text
POST /api/auth/register
POST /api/auth/login

GET /api/boards
POST /api/boards
GET /api/boards/{id}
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

Registration and login are public. The frontend uses `authenticatedFetch` for board, column, task, and activity requests. This utility reads the persisted auth session and adds:

```http
Authorization: Bearer <token>
```

Current owner-scoped frontend behavior:

- `GET /api/boards` loads only boards owned by the authenticated user.
- `POST /api/boards` creates a board owned by the authenticated user.
- Board lookup, editing, and deletion require ownership.
- Column listing and creation require ownership of the parent board.
- Task listing and creation require ownership of the column's parent board.
- Task editing and deletion require ownership through the task's column and board.
- Task movement verifies ownership of both the task and target column.
- `GET /api/activity` loads only activity owned by the authenticated user.
- `GET /api/boards/{boardId}/activity` first verifies board ownership.

REST remains the source of truth for persisted state.

The frontend also uses authenticated WebSocket/STOMP communication for owner-specific real-time updates.

Current frontend WebSocket usage:

```text
/ws
/user/queue/activity
/user/queue/boards/{boardId}/activity
```

The frontend sends the JWT in the STOMP `CONNECT` headers:

```http
Authorization: Bearer <token>
```

The backend validates the JWT and establishes the account email as the authenticated WebSocket principal.

The frontend subscribes to `/user/queue/activity` for user-specific board-list events and `/user/queue/boards/{boardId}/activity` for selected-board events.

The backend sends events with owner-targeted user delivery rather than shared public topics. Multiple tabs authenticated as the same account receive live updates. Sessions authenticated as different accounts do not receive each other's events.

Board-list events are handled as follows:

```text
BOARD_CREATED -> reload the authenticated user's boards through GET /api/boards
BOARD_UPDATED -> reload the authenticated user's boards through GET /api/boards
BOARD_DELETED -> remove the board immediately using event.boardId
```

`BOARD_DELETED` is handled directly from the event payload because the owner-scoped activity event is recorded before board deletion. This prevents another tab using the same account from showing stale board data.

Selected-board events update the activity feed and trigger protected REST reloads for relevant board, column, or task state.

---

## Error Response Format

The API returns structured JSON error responses for not-found resources, authentication failures, duplicate-resource conflicts, and validation errors.

Example HTTP 404 response:

```json
    {
      "status": 404,
      "error": "Not Found",
      "message": "Board not found with ID: 999",
      "path": "/api/boards/999",
      "timestamp": "2026-07-03T12:30:57.813144Z"
    }
```

Current structured not-found responses are used by:

- `GET /api/boards/{id}`
- `PATCH /api/boards/{id}`
- `DELETE /api/boards/{id}`
- `POST /api/boards/{boardId}/columns`
- `POST /api/columns/{columnId}/tasks`
- `PATCH /api/tasks/{taskId}`
- `PATCH /api/tasks/{taskId}/move`
- `DELETE /api/tasks/{taskId}`
- `GET /api/boards/{boardId}/activity`

For owner-scoped endpoints, an inaccessible resource uses the same not-found behavior as a missing resource. The response does not reveal whether the resource exists under another user account.

Current structured authentication and conflict responses are used by:

- `POST /api/auth/login`
- `POST /api/auth/register`

Protected board, column, task, and activity routes require a valid bearer token. Requests without valid authentication are rejected with HTTP `401 Unauthorized` before protected controller logic executes.

The error response fields are:

- status: HTTP status code
- error: HTTP reason phrase
- message: human-readable explanation
- path: request path that caused the error
- timestamp: time when the error response was created

Validation errors also use the structured error response format.

Example HTTP 400 validation response:

```json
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
```

Validation error responses include a fieldErrors object.

Each key is the invalid field name.

Each value is the validation message for that field.

Invalid login credentials return a structured HTTP 401 response.

Example HTTP 401 response:

```json
    {
      "status": 401,
      "error": "Unauthorized",
      "message": "Invalid email or password",
      "path": "/api/auth/login",
      "timestamp": "2026-07-10T15:30:00Z"
    }
```

Duplicate registration attempts return a structured HTTP 409 response.

Example HTTP 409 response:

```json
    {
      "status": 409,
      "error": "Conflict",
      "message": "Email is already registered",
      "path": "/api/auth/register",
      "timestamp": "2026-07-10T15:31:00Z"
    }
```

# Health API

## GET /api/health

Checks whether the backend is running.

Example request:

 ```bash
curl -i http://localhost:8080/api/health
```

Example response:

```json
    {
      "status": "UP",
      "service": "taskboard-backend"
    }
```

---

# Authentication API

The backend now supports register and login endpoints.

These endpoints are implemented in the backend and return JWT bearer tokens after successful authentication.

Current authentication and authorization scope:

```text
Backend registration and login endpoints are public.
Frontend registration and login UI is implemented.
Successful authentication returns a JWT bearer token.
The frontend stores the auth session locally.
Login and logout synchronize across browser tabs.
Protected REST clients send Authorization: Bearer <token>.
Board, column, task, and activity APIs require valid JWT authentication.
Board lists are user-specific.
New boards are owned by the authenticated creator.
Board, column, task, and activity access is owner-scoped.
The STOMP client sends the JWT in the CONNECT headers.
Real-time activity is delivered through private user queues.
Board membership and shared-board authorization are planned next.
```

---

## POST /api/auth/register

Registers a new user account.

Example request:

```bash
curl -i -X POST http://localhost:8080/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{"displayName":"Portfolio Student","email":"student@example.com","password":"strong-password"}'
```

Request body:

```json
    {
      "displayName": "Portfolio Student",
      "email": "student@example.com",
      "password": "strong-password"
    }
```

Successful response:

```json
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
```

Registration behavior:

- The submitted email is normalized before being stored.
- The password is hashed with BCrypt before being stored.
- Plain-text passwords are never returned by the API.
- The response includes safe user information only.
- The response includes a JWT bearer token.

If the email is already registered, the API returns:

```http
HTTP/1.1 409 Conflict
```

---

## POST /api/auth/login

Authenticates an existing user account.

Example request:

```bash
curl -i -X POST http://localhost:8080/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"student@example.com","password":"strong-password"}'
```

Request body:

```json
{
 "email": "student@example.com",
 "password": "strong-password"
}
```

Successful response:

```json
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
```

Login behavior:

- The submitted email is normalized before lookup.
- The submitted password is compared against the stored BCrypt hash.
- The API returns a generic login failure message so it does not reveal whether the email or password was incorrect.
- The response includes a JWT bearer token after successful authentication.

If credentials are invalid, the API returns:

```http
HTTP/1.1 401 Unauthorized
```

## Using the JWT with Protected Endpoints

The examples below use:

```text
TOKEN=eyJhbGciOiJIUzI1NiJ9...
```

Protected request example:

```bash
curl -i http://localhost:8080/api/boards \
  -H "Authorization: Bearer ${TOKEN}"
```

Every board, column, task, and activity example in the following sections requires the same authorization header.

---

# Board API

## GET /api/boards

Returns only boards owned by the authenticated user, ordered from newest to oldest.

Example request:

```bash
curl -i http://localhost:8080/api/boards \
  -H "Authorization: Bearer ${TOKEN}"
```

Example response:

```json
[
  {
    "id": 1,
    "ownerId": 1,
    "ownerDisplayName": "Portfolio Student",
    "name": "Engineering Workflow Board",
    "description": "Tasks for managing a software engineering project",
    "createdAt": "2026-07-01T17:14:33.397992Z",
    "updatedAt": "2026-07-01T17:14:33.397992Z"
  }
]
```

The response includes safe owner information only. It does not expose the owner's password hash or authentication details.

---

## GET /api/boards/{id}

Returns one board only when it belongs to the authenticated user.

Example request:

```bash
curl -i http://localhost:8080/api/boards/1 \
  -H "Authorization: Bearer ${TOKEN}"
```

Successful response:

```json
{
  "id": 1,
  "ownerId": 1,
  "ownerDisplayName": "Portfolio Student",
  "name": "Engineering Workflow Board",
  "description": "Tasks for managing a software engineering project",
  "createdAt": "2026-07-01T17:14:33.397992Z",
  "updatedAt": "2026-07-01T17:14:33.397992Z"
}
```

If the board is missing or belongs to another user, the API returns:

```http
HTTP/1.1 404 Not Found
```

Using the same response for missing and inaccessible boards prevents resource-existence disclosure.

---

## POST /api/boards

Creates a new board owned by the authenticated user. Clients cannot choose a different owner in the request body.

Example request:

```bash
curl -i -X POST http://localhost:8080/api/boards \
  -H "Authorization: Bearer ${TOKEN}" \
  -H "Content-Type: application/json" \
  -d '{"name":"Engineering Workflow Demo","description":"A board created to test activity event history"}'
```

Request body:

```json
    {
      "name": "Engineering Workflow Demo",
      "description": "A board created to test activity event history"
    }
```

Example response:

```json
{
  "id": 3,
  "ownerId": 1,
  "ownerDisplayName": "Portfolio Student",
  "name": "Engineering Workflow Demo",
  "description": "A board created to test activity event history",
  "createdAt": "2026-07-02T16:33:17.854844Z",
  "updatedAt": "2026-07-02T16:33:17.854844Z"
}
```

Creating a board records this activity event:

```text
BOARD_CREATED
```

---

## PATCH /api/boards/{id}

Updates an existing board name and description only when the board belongs to the authenticated user. Ownership cannot be changed through this endpoint.

Example request:

```bash
curl -i -X PATCH http://localhost:8080/api/boards/1 \
  -H "Authorization: Bearer ${TOKEN}" \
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
  "ownerId": 1,
  "ownerDisplayName": "Portfolio Student",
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

If the board is missing or belongs to another user, the API returns:

```http
HTTP/1.1 404 Not Found
```

---

## DELETE /api/boards/{id}

Deletes an existing board only when it belongs to the authenticated user.

Deleting a board also deletes its columns and tasks. Existing activity events remain stored because each event retains its owner and related scalar IDs.

Example request:

```bash
curl -i -X DELETE http://localhost:8080/api/boards/1 \
  -H "Authorization: Bearer ${TOKEN}"
```

Successful response:

```http
HTTP/1.1 204 No Content
```

Deleting a board records this activity event before deletion:

```text
BOARD_DELETED
```

If the board is missing or belongs to another user, the API returns:

```http
HTTP/1.1 404 Not Found
```

---

# Board Column API

## GET /api/boards/{boardId}/columns

Returns columns ordered by position only when the specified board belongs to the authenticated user. A missing or inaccessible board produces no cross-account data exposure.

Example request:

```bash
curl -i http://localhost:8080/api/boards/1/columns \
  -H "Authorization: Bearer ${TOKEN}"
```

Example response:

```json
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
```

---

## POST /api/boards/{boardId}/columns

Creates a new column only when the specified board belongs to the authenticated user.

Example request:

```bash
curl -i -X POST http://localhost:8080/api/boards/1/columns \
  -H "Authorization: Bearer ${TOKEN}" \
  -H "Content-Type: application/json" \
  -d '{"name":"To Do","position":0}'
```

If the board is missing or belongs to another user, the API returns HTTP `404 Not Found`.

Request body:

```json
    {
      "name": "To Do",
      "position": 0
    }
```

Example response:

```json
    {
      "id": 1,
      "boardId": 1,
      "name": "To Do",
      "position": 0,
      "createdAt": "2026-07-02T14:05:22.831411Z",
      "updatedAt": "2026-07-02T14:05:22.831411Z"
    }
```

Creating a column records this activity event:

```text
COLUMN_CREATED
```

---

# Task API

## GET /api/columns/{columnId}/tasks

Returns tasks ordered by position only when the column belongs to a board owned by the authenticated user.

Example request:

```bash
curl -i http://localhost:8080/api/columns/1/tasks \
  -H "Authorization: Bearer ${TOKEN}"
```

Example response:

```json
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
```

---

## POST /api/columns/{columnId}/tasks

Creates a new task only when the column belongs to a board owned by the authenticated user.

Example request:

```bash
curl -i -X POST http://localhost:8080/api/columns/1/tasks \
  -H "Authorization: Bearer ${TOKEN}" \
  -H "Content-Type: application/json" \
  -d '{"title":"Create backend API","description":"Build REST endpoints for boards, columns, and tasks","position":0}'
```

If the column is missing or inaccessible, the API returns HTTP `404 Not Found`.

Request body:

```json
    {
      "title": "Create backend API",
      "description": "Build REST endpoints for boards, columns, and tasks",
      "position": 0
    }
```

Example response:

```json
    {
      "id": 1,
      "columnId": 1,
      "title": "Create backend API",
      "description": "Build REST endpoints for boards, columns, and tasks",
      "position": 0,
      "createdAt": "2026-07-02T15:34:27.541911Z",
      "updatedAt": "2026-07-02T15:34:27.541911Z"
    }
```

Creating a task records this activity event:

```text
TASK_CREATED
```

---

## PATCH /api/tasks/{taskId}

Updates an existing task title and description only when the task belongs to a column inside a board owned by the authenticated user.

Example request:

```bash
curl -i -X PATCH http://localhost:8080/api/tasks/1 \
  -H "Authorization: Bearer ${TOKEN}" \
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

If the task is missing or belongs to another user's board, the API returns:

```http
HTTP/1.1 404 Not Found
```

## PATCH /api/tasks/{taskId}/move

Moves a task to another column and updates its position.

The authenticated user must own both:

- the board containing the existing task;
- the board containing the target column.

This prevents a task from being moved into or out of another user's board by guessing task or column IDs.

Example request:

```bash
curl -i -X PATCH http://localhost:8080/api/tasks/1/move \
  -H "Authorization: Bearer ${TOKEN}" \
  -H "Content-Type: application/json" \
  -d '{"targetColumnId":2,"newPosition":0}'
```

Request body:

```json
    {
      "targetColumnId": 2,
      "newPosition": 0
    }
```

Example response:

```json
    {
      "id": 1,
      "columnId": 2,
      "title": "Create backend API",
      "description": "Build REST endpoints for boards, columns, and tasks",
      "position": 0,
      "createdAt": "2026-07-02T15:34:27.541911Z",
      "updatedAt": "2026-07-02T16:55:44.245758Z"
    }
```

Moving a task records this activity event:

```text
TASK_MOVED
```

If the task or target column is missing or inaccessible to the authenticated user, the API returns:

```http
HTTP/1.1 404 Not Found
```

---

## DELETE /api/tasks/{taskId}

Deletes an existing task only when the task belongs to a board owned by the authenticated user.

Example request:

```bash
curl -i -X DELETE http://localhost:8080/api/tasks/1 \
  -H "Authorization: Bearer ${TOKEN}"
```

Successful response:

```http
HTTP/1.1 204 No Content
```

Deleting a task records this activity event before the task is deleted:

```text
TASK_DELETED
```

If the task is missing or belongs to another user's board, the API returns:

```http
HTTP/1.1 404 Not Found
```

---

# Activity API

## GET /api/activity

Returns only activity events owned by the authenticated user, ordered from newest to oldest.

Activity ownership is stored directly on each event. This keeps historical activity attributable to its owner even after a related board or task is deleted.

Example request:

```bash
curl -i http://localhost:8080/api/activity \
  -H "Authorization: Bearer ${TOKEN}"
```

Example response:

```json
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
```

---

## GET /api/boards/{boardId}/activity

Returns activity events for one board, ordered from newest to oldest, only when the board belongs to the authenticated user.

Before returning events, the backend verifies the board using both the board ID and current owner ID.

Example request:

```bash
curl -i http://localhost:8080/api/boards/3/activity \
  -H "Authorization: Bearer ${TOKEN}"
```

If the board is missing or belongs to another user, the API returns:

```http
HTTP/1.1 404 Not Found
```

The activity-event query does not run after ownership verification fails.

Example response:

 ```json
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
```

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

Activity events currently support:

- owner-scoped persisted activity history;
- authenticated private WebSocket delivery;
- board-list refresh across tabs using the same account;
- selected-board activity-feed updates;
- protected REST reloads after real-time notifications;
- audit/history behavior;
- research comparison of WebSocket synchronization, HTTP polling, and manual refresh.

Events are not broadcast through shared public topics. The backend sends them only to WebSocket sessions authenticated as the event owner.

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

`BoardResponse` includes safe ownership information:

```text
ownerId
ownerDisplayName
```

The response does not expose the owner's password hash or authentication internals. Ownership is determined by the authenticated backend context rather than by client-supplied owner fields.

## Ownership and Access-Control Design Notes

Protected resource access follows these rules:

```text
Board access
    -> board ID + authenticated owner ID

Column access
    -> column -> board -> authenticated owner

Task access
    -> task -> column -> board -> authenticated owner

Activity access
    -> activity owner ID
    -> board ownership verification for board-specific history
```

The current API intentionally returns the same not-found behavior for:

- a resource that does not exist;
- a resource that belongs to another user.

This avoids leaking resource existence across accounts.

The current model is owner-only. Board membership is not implemented yet.

---

# Planned Future API Improvements

Planned improvements include:

- board membership and shared-board access;
- owner-managed member addition and removal;
- owner-or-member authorization for boards, columns, tasks, activity history, and real-time updates;
- member discovery by registered email;
- protection against duplicate membership records;
- owner-only membership-management endpoints;
- optional client-to-server WebSocket handlers;
- OpenAPI or Swagger documentation.

Expected board-membership API direction:

```text
GET    /api/boards/{boardId}/members
POST   /api/boards/{boardId}/members
DELETE /api/boards/{boardId}/members/{userId}
```

These endpoints are planned, not implemented. Membership management should remain owner-only, while approved members should receive shared-board read and collaboration access according to the future role model.
