# API Documentation

## Overview

This document describes the HTTP and real-time API contracts for the Real-Time Collaborative Engineering Board backend.

The backend currently supports:

- public health checking
- public user registration and login
- JWT bearer-token generation and validation
- JWT-protected board, membership, column, task, and activity APIs
- listing boards owned by or shared with the authenticated account
- automatic board-owner assignment during board creation
- board lookup for authorized owners and members
- owner-only board editing, deletion, and membership administration
- owner-or-member column listing, creation, editing, reordering, and deletion
- owner-or-member task listing, creation, editing, movement, and deletion
- authenticated global and board-specific activity history
- actor-attributed activity responses
- authenticated WebSocket/STOMP connections
- participant-targeted real-time delivery through private user queues
- account-specific board-list updates after membership changes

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

Authorization distinguishes board administration from board collaboration.

Board owners can edit or delete their boards and manage board membership. Board owners and approved members can access shared board content, collaborate on columns and tasks, and view board-specific activity history.

A resource that does not exist and a resource inaccessible to the authenticated account use the same not-found behavior. This avoids revealing whether another account's numeric resource ID exists.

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

Registration and login are public. The frontend uses `authenticatedFetch` for board, membership, column, task, and activity requests. This utility reads the persisted auth session and adds:

```http
Authorization: Bearer <token>
```

Current authenticated frontend behavior:

- `GET /api/boards` loads boards owned by or shared with the authenticated account.
- `POST /api/boards` creates a board owned by the authenticated account.
- Board lookup is available to the owner and approved members.
- Board editing and deletion remain owner-only.
- Membership listing, addition, and removal remain owner-only.
- Membership addition requires an existing registered account email.
- The board owner cannot also be added as a member.
- Duplicate membership records are rejected.
- Column listing, creation, editing, reordering, and deletion require owner-or-member board access.
- Column deletion explicitly removes all tasks contained in the column.
- Task listing, creation, editing, deletion, and movement require owner-or-member board access.
- Task movement verifies access to both the current task and target column.
- `GET /api/activity` returns activity available to the authenticated account.
- `GET /api/boards/{boardId}/activity` first verifies owner-or-member board access.
- Activity responses identify the account that performed the recorded operation.

REST remains the source of truth for persisted state.

The frontend also uses authenticated WebSocket/STOMP communication for participant-targeted real-time updates.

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

The frontend subscribes to `/user/queue/activity` for account-specific board-list notifications and `/user/queue/boards/{boardId}/activity` for selected-board events.

The backend uses targeted private user delivery rather than shared public topics. Multiple tabs authenticated as the same account receive relevant updates, approved members receive events for shared boards, and unrelated accounts remain isolated.

Board-list notifications are handled as follows:

```text
BOARD_CREATED  -> reload the authenticated account's board list
BOARD_UPDATED  -> reload the authenticated account's board list
BOARD_DELETED  -> remove the deleted board using event.boardId
MEMBER_ADDED   -> reload the affected account's board list
MEMBER_REMOVED -> reload the affected account's board list
```

`BOARD_DELETED` is handled directly from the event payload because the activity event is recorded before board deletion.

`MEMBER_ADDED` and `MEMBER_REMOVED` are targeted membership-change notifications. They synchronize the affected account's board list but are not yet persisted as board activity-history events.

Selected-board activity events update the activity feed and trigger protected REST reloads for relevant board, column, or task state.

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

- board lookup, editing, and deletion
- membership administration
- column listing, creation, editing, and deletion
- task listing, creation, editing, movement, and deletion
- global and board-specific activity retrieval

For protected resource endpoints, an inaccessible resource uses the same not-found behavior as a missing resource. The response does not reveal whether the resource exists under another account.

Current structured authentication and conflict responses include:

- HTTP `401 Unauthorized` for invalid login credentials
- HTTP `409 Conflict` for duplicate registration emails
- HTTP `409 Conflict` when the board owner is submitted as a member
- HTTP `409 Conflict` when an account is already a member of the board

Protected board, membership, column, task, and activity routes require a valid bearer token. Requests without valid authentication are rejected with HTTP `401 Unauthorized` before protected controller logic executes.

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
Registration and login endpoints are public.
Successful authentication returns a JWT bearer token.
The frontend stores and validates the authenticated session.
Login and logout synchronize across browser tabs.
Malformed, expired, and backend-rejected sessions are removed.
Protected REST clients send Authorization: Bearer <token>.
Board, membership, column, task, and activity APIs require authentication.
Board lists include boards owned by or shared with the current account.
New boards are owned by the authenticated creator.
Board editing, deletion, and membership management remain owner-only.
Owners and approved members can collaborate on columns and tasks.
Owners and approved members can view board-specific activity.
The STOMP client sends the JWT in the CONNECT headers.
Real-time events are delivered through targeted private user queues.
Unrelated accounts remain isolated.
```

---

## POST /api/auth/register

Registers a new user account.

Example request:

```bash
curl -i -X POST http://localhost:8080/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{"displayName":"Board Owner","email":"owner@example.com","password":"strong-password"}'
```

Request body:

```json
    {
      "displayName": "Board Owner",
      "email": "owner@example.com",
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
        "displayName": "Board Owner",
        "email": "owner@example.com",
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
  -d '{"email":"owner@example.com","password":"strong-password"}'
```

Request body:

```json
{
 "email": "owner@example.com",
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
        "displayName": "Board Owner",
        "email": "owner@example.com",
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

Every board, membership, column, task, and activity example in the following sections requires the same authorization header.

---

# Board API

## GET /api/boards

Returns boards owned by or shared with the authenticated account, ordered according to the backend board-list query.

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
    "ownerDisplayName": "Board Owner",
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

Returns one board when the authenticated account is either the authoritative owner or an approved member.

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
  "ownerDisplayName": "Board Owner",
  "name": "Engineering Workflow Board",
  "description": "Tasks for managing a software engineering project",
  "createdAt": "2026-07-01T17:14:33.397992Z",
  "updatedAt": "2026-07-01T17:14:33.397992Z"
}
```

If the board is missing or inaccessible to the authenticated account, the API returns:

```http
HTTP/1.1 404 Not Found
```

Using the same response for missing and inaccessible boards prevents resource-existence disclosure.

---

## POST /api/boards

Creates a new board owned by the authenticated account. Clients cannot choose a different owner in the request body.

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
  "ownerDisplayName": "Board Owner",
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

Updates an existing board name and description only when the board is owned by the authenticated account. Ownership cannot be changed through this endpoint.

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
  "ownerDisplayName": "Board Owner",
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

If the board is missing or is not owned by the authenticated account, the API returns:

```text
HTTP/1.1 404 Not Found
```

---

## DELETE /api/boards/{id}

Deletes an existing board only when it is owned by the authenticated account.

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

If the board is missing or is not owned by the authenticated account, the API returns:

```http
HTTP/1.1 404 Not Found
```

---

# Board Membership API

Board membership allows an owner to share a board with another registered account without transferring or weakening the authoritative ownership relationship.

Membership administration is owner-only. Approved members can collaborate on shared board content but cannot list, add, or remove other members.

## GET /api/boards/{boardId}/members

Returns the additional members of a board in membership-creation order.

Only the board owner can call this endpoint.

Example request:

```bash
curl -i http://localhost:8080/api/boards/1/members \
  -H "Authorization: Bearer ${TOKEN}"
```

Example response:

```json
[
  {
    "membershipId": 10,
    "userAccountId": 20,
    "displayName": "Board Collaborator",
    "email": "collaborator@example.com",
    "createdAt": "2026-07-15T10:00:00Z"
  }
]
```

The response includes safe account information only. Password hashes and authentication details are never returned.

If the board is missing or is not owned by the authenticated account, the API returns:

```text
HTTP/1.1 404 Not Found
```

## POST /api/boards/{boardId}/members

Grants board access to an existing registered account.

Only the board owner can call this endpoint.

Example request:

```bash
curl -i -X POST http://localhost:8080/api/boards/1/members \
  -H "Authorization: Bearer ${TOKEN}" \
  -H "Content-Type: application/json" \
  -d '{"email":"collaborator@example.com"}'
```

Request body:

```json
{
  "email": "collaborator@example.com"
}
```

Example response:

```json
{
  "membershipId": 10,
  "userAccountId": 20,
  "displayName": "Board Collaborator",
  "email": "collaborator@example.com",
  "createdAt": "2026-07-15T10:00:00Z"
}
```

Membership-addition behavior:

- the submitted email is trimmed and normalized to lowercase
- the account must already be registered
- the board owner cannot be added as a member
- duplicate membership records are rejected
- successful addition publishes a targeted `MEMBER_ADDED` membership-change notification
- the affected account can reload its board list and see the shared board

If the registered account cannot be found, the API returns:

```text
HTTP/1.1 404 Not Found
```

If the owner is submitted as a member or the account is already a member, the API returns:

```text
HTTP/1.1 409 Conflict
```

Validation rules:

- `email` is required
- `email` must be valid
- `email` must contain at most 254 characters

## DELETE /api/boards/{boardId}/members/{userAccountId}

Removes an additional member from an owned board.

Only the board owner can call this endpoint.

Example request:

```bash
curl -i -X DELETE \
  http://localhost:8080/api/boards/1/members/20 \
  -H "Authorization: Bearer ${TOKEN}"
```

Successful response:

```text
HTTP/1.1 204 No Content
```

Successful removal publishes a targeted `MEMBER_REMOVED` membership-change notification. The removed account loses backend access immediately and can reload its board list to remove the revoked board.

If the board is missing, inaccessible, or the requested membership does not exist, the API returns:

```text
HTTP/1.1 404 Not Found
```

`MEMBER_ADDED` and `MEMBER_REMOVED` currently support real-time membership synchronization. They are not yet persisted as board activity-history events.

# Board Column API

## GET /api/boards/{boardId}/columns

Returns columns ordered by position when the authenticated account is the board owner or an approved member. A missing or inaccessible board produces no cross-account data exposure.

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

Creates a new column when the authenticated account is the board owner or an approved member.

Example request:

```bash
curl -i -X POST http://localhost:8080/api/boards/1/columns \
  -H "Authorization: Bearer ${TOKEN}" \
  -H "Content-Type: application/json" \
  -d '{"name":"To Do","position":0}'
```

If the board is missing or inaccessible to the authenticated account, the API returns HTTP `404 Not Found`.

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

## PATCH /api/columns/{columnId}

Updates the name and display position of an accessible board column.

The authenticated account must be either the board owner or an approved member.

Example request:

```bash
curl -i -X PATCH http://localhost:8080/api/columns/1 \
  -H "Authorization: Bearer ${TOKEN}" \
  -H "Content-Type: application/json" \
  -d '{"name":"In Review","position":2}'
```

Request body:

```json
{
  "name": "In Review",
  "position": 2
}
```

Example response:

```json
{
  "id": 1,
  "boardId": 1,
  "name": "In Review",
  "position": 2,
  "createdAt": "2026-07-02T14:05:22.831411Z",
  "updatedAt": "2026-07-16T10:00:00Z"
}
```

Updating a column records:

```text
COLUMN_UPDATED
```

The activity message describes whether the column name, position, or both values changed. The activity response also identifies the account that performed the update.

Validation rules:

- `name` is required
- `name` must contain at most 120 characters
- `position` is required
- `position` cannot be negative

If the column is missing or inaccessible to the authenticated account, the API returns:

```text
HTTP/1.1 404 Not Found
```

## DELETE /api/columns/{columnId}

Deletes an accessible board column and every task contained in it.

The authenticated account must be either the board owner or an approved member.

Example request:

```bash
curl -i -X DELETE http://localhost:8080/api/columns/1 \
  -H "Authorization: Bearer ${TOKEN}"
```

Successful response:

```text
HTTP/1.1 204 No Content
```

Deleting a column records the following event before removal:

```text
COLUMN_DELETED
```

The backend explicitly deletes the contained tasks because the database does not automatically cascade column deletion to tasks. The activity record retains the deleted column ID, board ID, actor, and descriptive message.

If the column is missing or inaccessible to the authenticated account, the API returns:

```text
HTTP/1.1 404 Not Found
```

# Task API

## GET /api/columns/{columnId}/tasks

Returns tasks ordered by position when the column belongs to a board accessible to the authenticated owner or an approved member.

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

Creates a new task when the column belongs to a board accessible to the authenticated owner or an approved member.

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

Updates an existing task title and description when the task belongs to a board accessible to the authenticated owner or an approved member.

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

If the task is missing or inaccessible to the authenticated account, the API returns:

```text
HTTP/1.1 404 Not Found
```

## PATCH /api/tasks/{taskId}/move

Moves a task to another column and updates its position.

The authenticated account must have collaboration access to both:

- the board containing the existing task;
- the board containing the target column.

This prevents a task from being moved into or out of an inaccessible board by guessing task or column IDs.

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

If the task or target column is missing or inaccessible to the authenticated account, the API returns:

```http
HTTP/1.1 404 Not Found
```

---

## DELETE /api/tasks/{taskId}

Deletes an existing task when the task belongs to a board accessible to the authenticated owner or an approved member.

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

If the task is missing or inaccessible to the authenticated account, the API returns:

```http
HTTP/1.1 404 Not Found
```

---

# Activity API

## GET /api/activity

Returns activity events available to the authenticated account, ordered from newest to oldest.

Activity access includes events for boards owned by or shared with the authenticated account. Each response identifies the actor who performed the operation. Historical activity remains available after related board, column, or task deletion because the event retains its actor and scalar context identifiers.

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
    "actorId": 1,
    "actorDisplayName": "Board Owner",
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

Returns activity events for one board, ordered from newest to oldest, when the authenticated account is either the board owner or an approved member.

Before returning events, the backend verifies that the authenticated account has owner-or-member access to the requested board.

Example request:

```bash
curl -i http://localhost:8080/api/boards/3/activity \
  -H "Authorization: Bearer ${TOKEN}"
```

If the board is missing or inaccessible to the authenticated account, the API returns:

```http
HTTP/1.1 404 Not Found
```

The activity-event query does not run after board-access verification fails.

Example response:

```json
[
  {
    "id": 3,
    "actorId": 2,
    "actorDisplayName": "Board Collaborator",
    "eventType": "TASK_CREATED",
    "message": "Task \"Compare WebSockets and polling\" was created in column \"Research Backlog\".",
    "boardId": 3,
    "columnId": 4,
    "taskId": 3,
    "createdAt": "2026-07-02T16:34:42.427947Z"
  },
  {
    "id": 2,
    "actorId": 1,
    "actorDisplayName": "Board Owner",
    "eventType": "COLUMN_CREATED",
    "message": "Column \"Research Backlog\" was created in board \"Engineering Workflow Demo\".",
    "boardId": 3,
    "columnId": 4,
    "taskId": null,
    "createdAt": "2026-07-02T16:34:09.055482Z"
  },
  {
    "id": 1,
    "actorId": 1,
    "actorDisplayName": "Board Owner",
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

## Current Activity Event Types

The backend currently persists these activity event types:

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

Each activity response includes:

- the activity-event ID
- the actor account ID
- the actor display name
- the event type
- a human-readable message
- optional board, column, and task identifiers
- the creation timestamp

Column update messages describe whether the name, position, or both values changed. Column deletion events are recorded before the column and its contained tasks are removed.

Persisted activity events support:

- actor-attributed activity history
- board-specific history for authorized owners and members
- authenticated private WebSocket delivery
- selected-board activity-feed updates
- protected REST reloads after real-time notifications
- audit and history behavior
- synchronization research comparing WebSocket, polling, and manual refresh behavior

Events are delivered through targeted private user destinations rather than shared public topics. Authorized board participants receive relevant board events, while unrelated accounts remain isolated.

`MEMBER_ADDED` and `MEMBER_REMOVED` are currently real-time membership-change notifications. They update the affected account's board list but are not yet persisted as activity-history events.

---

## Current API Design Notes

The backend uses DTOs instead of exposing database entities directly.

Current DTO examples:

- `RegisterRequest`
- `LoginRequest`
- `AuthResponse`
- `UserAccountResponse`
- `CreateBoardRequest`
- `UpdateBoardRequest`
- `BoardResponse`
- `AddBoardMemberRequest`
- `BoardMemberResponse`
- `CreateBoardColumnRequest`
- `UpdateBoardColumnRequest`
- `BoardColumnResponse`
- `CreateTaskRequest`
- `UpdateTaskRequest`
- `MoveTaskRequest`
- `TaskResponse`
- `ActivityEventResponse`

This keeps the database model separate from the public API structure.

`BoardResponse` includes safe ownership information:

```text
ownerId
ownerDisplayName
```

The response does not expose the owner's password hash or authentication internals. Ownership is determined by the authenticated backend context rather than by client-supplied owner fields.

## Ownership and Access-Control Design Notes

Protected resource access distinguishes authoritative ownership from shared collaboration:

```text
Board administration
    -> authenticated account must be the board owner

Membership administration
    -> authenticated account must be the board owner

Board collaboration
    -> authenticated account is the owner or an approved member

Column access
    -> column -> board -> owner-or-member access

Task access
    -> task -> column -> board -> owner-or-member access

Board-specific activity
    -> board -> owner-or-member access

Global activity
    -> events available through owned or shared boards
```

The board owner remains authoritative. Membership grants collaboration access without transferring ownership or allowing members to administer other memberships.

The API intentionally returns the same not-found behavior for:

- a resource that does not exist
- a resource inaccessible to the authenticated account

This avoids leaking resource existence across accounts.

---

# Future API Improvements

Possible future API improvements include:

- persisted activity-history events for member addition and removal
- richer board update messages describing individual field changes
- richer task update messages describing individual field changes
- optional client-to-server WebSocket handlers where they provide clear value
- OpenAPI or Swagger documentation
- refresh-token endpoints if rotated refresh-token authentication is added later
- optimistic-locking or conflict-response support for simultaneous updates

The current membership API, owner-or-member collaboration model, participant-targeted real-time delivery, and column update and deletion endpoints are implemented.
