# Kolo API Documentation

## Overview

This document describes the HTTP and real-time API contracts for the Kolo backend.

The backend currently supports:

- public health checking
- public user registration and login
- JWT bearer-token generation and validation
- authenticated display-name updates
- authenticated workspace search
- JWT-protected profile, search, board, membership, column, task, and Activity APIs
- listing boards owned by or shared with the authenticated account
- automatic board-owner assignment during board creation
- board lookup for authorized owners and members
- owner-only board editing, deletion, and membership administration
- owner-or-member column listing, creation, editing, reordering, and deletion
- owner-or-member task listing, creation, editing, movement, ordering, and deletion
- authenticated global and board-specific Activity history
- actor-attributed Activity responses using current display names
- authenticated WebSocket/STOMP connections
- participant-targeted real-time delivery through private user queues
- account-specific board-list updates after membership changes
- persisted membership addition and removal Activity
- automatic revoked-board cleanup

The API is implemented using Java Spring Boot. Data is persisted in PostgreSQL, schema changes are managed by Flyway, and Hibernate validates the database schema.

---

## Base URLs

Direct backend access for command-line API testing:

```http
http://localhost:8080
```

Docker frontend access through the Nginx same-origin proxy:

```http
http://localhost:5173
```

Browser clients in the Docker environment use relative `/api` and `/ws` paths through Nginx.

## Authentication Rules

Public HTTP endpoints:

```text
GET  /api/health
POST /api/auth/register
POST /api/auth/login
```

Protected HTTP endpoint groups:

```text
/api/users/**
/api/search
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

Board owners can edit or delete their boards and manage board membership. Board owners and approved members can access shared board content, collaborate on columns and tasks, order tasks, and view board-specific Activity history. Profile updates and workspace search require authentication and operate only within the authenticated account's authorization boundary.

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
POST   /api/auth/register
POST   /api/auth/login

PATCH  /api/users/me
GET    /api/search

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

Registration and login are public. The frontend uses `authenticatedFetch` for profile, search, board, membership, column, task, and Activity requests. This utility reads the persisted auth session and adds:

```http
Authorization: Bearer <token>
```

Current authenticated frontend behavior:

- `PATCH /api/users/me` updates the authenticated account's display name.
- `GET /api/search` searches only boards, columns, tasks, descriptions, and collaborator context accessible to the authenticated account.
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
- Task listing, creation, editing, deletion, movement, and ordering require owner-or-member board access.
- Task movement verifies access to both the current task and target column.
- Cross-column movement and same-column ordering use the same movement endpoint.
- Move up and Move down controls issue same-column movement requests.
- Affected task positions are rewritten as contiguous zero-based values.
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
BOARD_CREATED -> reload the authenticated account's board list
BOARD_UPDATED -> reload the authenticated account's board list
BOARD_DELETED -> remove the deleted board using event.boardId
MEMBER_ADDED -> reload the affected account's board list and Activity
MEMBER_REMOVED -> reload the affected account's board list and Activity
```

BOARD_DELETED is handled directly from the event payload because the Activity event is recorded before board deletion.

MEMBER_ADDED and MEMBER_REMOVED are both persisted board Activity events and targeted membership-change notifications. The frontend reloads the affected account's accessible boards after either event.

When membership is removed, the backend denies further access immediately. The frontend removes the revoked board from the affected account's board list and clears the selected-board state when that board is no longer accessible.

Selected-board Activity events update the Activity feed and trigger protected REST reloads for relevant board, column, task, or membership state.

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
- task listing, creation, editing, movement, ordering, and deletion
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
Profile, search, board, membership, column, task, and Activity APIs require authentication.
Profile updates affect only the authenticated account.
Workspace search returns only owned or shared content.
Board lists include boards owned by or shared with the current account.
New boards are owned by the authenticated creator.
Board editing, deletion, and membership management remain owner-only.
Owners and approved members can collaborate on columns and tasks.
Owners and approved members can move and order tasks.
Owners and approved members can view board-specific Activity.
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

Every profile, search, board, membership, column, task, and Activity example in the following sections requires the same authorization header.

---

# Current User API

## PATCH /api/users/me

Updates the authenticated account's display name.

Authentication is required. The account is resolved from the JWT-backed security context, so the client does not submit a user-account ID.

Request:

```http
PATCH /api/users/me
Authorization: Bearer <token>
Content-Type: application/json
```

Request body:

```json
{
  "displayName": "Saife"
}
```

Successful response:

```json
{
  "id": 20,
  "displayName": "Saife",
  "email": "student@example.com",
  "createdAt": "2026-07-20T10:00:00Z",
  "updatedAt": "2026-07-20T10:05:00Z"
}
```

Validation rules:

```text
displayName is required
displayName must contain non-whitespace characters
displayName must be at most 120 characters
```

Leading and trailing whitespace is removed before the display name is persisted.

The response contains safe account information only. Passwords and password hashes are never returned.

Historical Activity events retain their actor-account relationship. When Activity is loaded after a display-name change, `actorDisplayName` resolves to the actor account's current display name.

Possible responses:

```text
200 OK          display name updated
400 Bad Request request validation failed
401 Unauthorized missing, malformed, expired, or invalid JWT
```

---

# Workspace Search API

## GET /api/search

Searches boards, columns, and tasks accessible to the authenticated account.

Authentication is required.

Request:

```http
GET /api/search?q=release
Authorization: Bearer <token>
```

Query parameter:

```text
q    required search text
```

Validation rules:

```text
q must contain at least 2 trimmed characters
q must contain at most 120 trimmed characters
```

Search behavior:

- matching is case-insensitive
- leading and trailing whitespace is removed
- the normalized query is returned in lowercase
- results are restricted to boards owned by or shared with the authenticated account
- unrelated-account content never enters the result set
- a maximum of five results is returned for each result group
- all result groups are returned together so the frontend can switch between All, Boards, Columns, and Tasks without repeating the request

Successful response:

```json
{
  "query": "release",
  "boards": [
    {
      "boardId": 10,
      "boardName": "Release Planning",
      "description": "Coordinate release work",
      "ownerDisplayName": "Board Owner"
    }
  ],
  "columns": [
    {
      "columnId": 20,
      "columnName": "Release Review",
      "boardId": 10,
      "boardName": "Release Planning"
    }
  ],
  "tasks": [
    {
      "taskId": 30,
      "taskTitle": "Prepare release notes",
      "taskDescription": "Summarize completed work",
      "columnId": 20,
      "columnName": "Release Review",
      "boardId": 10,
      "boardName": "Release Planning"
    }
  ]
}
```

Board results include board identity, description, and owner display name.

Column results include the matched column and its board context.

Task results include the matched task, its column context, and its board context.

Possible responses:

```text
200 OK          grouped accessible results returned
400 Bad Request missing, too-short, whitespace-only, or overlong query
401 Unauthorized missing, malformed, expired, or invalid JWT
```

---

# Board API


## GET /api/workspace/summary

Returns the total number of boards, columns, and tasks accessible to the authenticated account.

Authentication is required.

Request:

```http
GET /api/workspace/summary
Authorization: Bearer <token>
```

This endpoint takes no parameters.

Summary behavior:

- the totals include boards owned by the authenticated account and boards shared with it
- the access rule is the same one used by the board list and workspace search
- content from boards the account cannot access is never counted
- columns are counted across every accessible board, and tasks across every accessible column
- an account without boards receives zero for every total

Successful response:

```json
{
  "boards": 5,
  "columns": 13,
  "tasks": 50
}
```

The frontend shows these totals above the board list and reloads them when real-time activity changes the workspace.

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
- successful addition persists a `MEMBER_ADDED` Activity event
- the persisted event records the authenticated board owner as the actor
- successful addition publishes a targeted `MEMBER_ADDED` membership-change notification
- the affected account automatically reloads its board list and can access the shared board
- the initiating owner receives operation-success feedback in the frontend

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

Successful removal persists a `MEMBER_REMOVED` Activity event and publishes a targeted membership-change notification. The authenticated board owner is recorded as the actor.

The removed account loses backend access immediately. The frontend automatically reloads the affected account's board list, removes the revoked board, and clears selected-board state when the removed account no longer has access. The initiating owner receives operation-success feedback in the frontend.

If the board is missing, inaccessible, or the requested membership does not exist, the API returns:

```text
HTTP/1.1 404 Not Found
```

`MEMBER_ADDED` and `MEMBER_REMOVED` support both durable board Activity history and real-time membership synchronization. Authorized participants can view the persisted membership events, while the affected account receives the targeted board-list update.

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

Moves a task to another position in its current column or into a target column.

The same endpoint supports:

- same-column Move up ordering
- same-column Move down ordering
- cross-column drag-and-drop
- move-to-column dropdown actions

The authenticated account must have collaboration access to both:

- the board containing the existing task
- the board containing the target column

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

Request fields:

```text
targetColumnId    required target column ID
newPosition       required zero-based destination position
```

Validation rules:

```text
targetColumnId is required
newPosition is required
newPosition cannot be negative
```

Ordering behavior:

- positions are zero-based in requests, responses, and persistence
- a same-column destination beyond the final valid index is clamped to the end of the current column
- a cross-column destination beyond the target-column size is clamped to the end of the target column
- same-column movement rewrites the complete column ordering as contiguous values
- cross-column movement closes the source-column gap and rewrites both affected columns as contiguous values
- moving a task to its current position in its current column is treated as a no-op
- a no-op returns the existing task without writing task data or creating Activity history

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

A successful ordering or column change records:

```text
TASK_MOVED
```

Same-column Activity describes the old and new positions:

```text
Task "Moved task" was moved from position 3 to position 1 in column "To Do".
```

Cross-column Activity describes the source and destination columns and positions:

```text
Task "Moved task" was moved from column "To Do" at position 3 to column "In Progress" at position 2.
```

Activity messages use one-based positions for readability even though API and database positions are zero-based.

Possible responses:

```text
200 OK          task moved or unchanged no-op returned
400 Bad Request missing field or negative newPosition
401 Unauthorized missing, malformed, expired, or invalid JWT
404 Not Found   task or target column missing or inaccessible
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

Activity access includes events for boards owned by or shared with the authenticated account. Each response identifies the actor who performed the operation.

`actorDisplayName` is resolved from the current actor account when Activity is loaded. Historical events therefore display the actor's current display name after a profile update without rewriting each historical Activity row.

Historical Activity remains available after related board, column, or task deletion because the event retains its actor relationship and scalar context identifiers.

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
    "message": "Task \"Create backend API\" was moved from column \"To Do\" at position 3 to column \"In Progress\" at position 1.",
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
- `MEMBER_ADDED`
- `MEMBER_REMOVED`

Each activity response includes:

- the activity-event ID
- the actor account ID
- the actor's current display name
- the event type
- a human-readable message
- optional board, column, and task identifiers
- the creation timestamp

Column update messages describe whether the name, position, or both values changed. Column deletion events are recorded before the column and its contained tasks are removed.

Task movement messages describe same-column position changes or cross-column source and destination context. Human-readable messages use one-based positions, while API and persistence positions remain zero-based.

Membership messages identify the authenticated board owner who added or removed the member and preserve durable board membership history.

Persisted activity events support:

- actor-attributed activity history
- board-specific history for authorized owners and members
- authenticated private WebSocket delivery
- selected-board activity-feed updates
- protected REST reloads after real-time notifications
- audit and history behavior
- synchronization research comparing WebSocket, polling, and manual refresh behavior

Events are delivered through targeted private user destinations rather than shared public topics. Authorized board participants receive relevant board events, while unrelated accounts remain isolated.

`MEMBER_ADDED` and `MEMBER_REMOVED` are persisted Activity events and real-time membership-change notifications. They provide durable actor-attributed membership history and update the affected account's accessible board list.

---

## Current API Design Notes

The backend uses DTOs instead of exposing database entities directly.

Current DTO examples:

- registration and login request DTOs
- authentication response DTOs
- display-name update request DTOs
- safe user-account response DTOs
- grouped workspace-search response DTOs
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

Profile responses expose safe account information only. Search responses expose navigation context for accessible boards, columns, and tasks without returning unrelated-account data. Activity responses expose current actor presentation data while retaining durable historical event context.

`BoardResponse` includes safe ownership information:

```text
ownerId
ownerDisplayName
```

The response does not expose the owner's password hash or authentication internals. Ownership is determined by the authenticated backend context rather than by client-supplied owner fields.

## Ownership and Access-Control Design Notes

Protected resource access distinguishes authoritative ownership from shared collaboration:

```text
Profile update
    -> authenticated account updates only its own display name

Workspace search
    -> results are limited to owned or shared boards

Board administration
    -> authenticated account must be the board owner

Membership administration
    -> authenticated account must be the board owner

Board collaboration
    -> authenticated account is the owner or an approved member

Column access
    -> column -> board -> owner-or-member access

Task access and ordering
    -> task -> column -> board -> owner-or-member access

Task movement target
    -> target column -> board -> owner-or-member access

Board-specific activity
    -> board -> owner-or-member access

Global activity
    -> events available through owned or shared boards
```

The board owner remains authoritative. Membership grants collaboration access without transferring ownership or allowing members to administer other memberships.

Profile updates are scoped to the authenticated account. Workspace search, global Activity, and protected resource lookup use the same owned-or-shared authorization boundary.

Task movement validates both the current task and target column before changing state. Same-column and cross-column movement preserve contiguous positions.

The API intentionally returns the same not-found behavior for:

- a resource that does not exist
- a resource inaccessible to the authenticated account

This avoids leaking resource existence across accounts.

---

# Current API Status and Production Boundaries

The Kolo API is complete for the current portfolio scope.

Implemented API capabilities include:

- public registration and login
- JWT-protected profile updates
- authenticated workspace search
- owned and shared board access
- owner-only board and membership administration
- owner-or-member column and task collaboration
- normalized same-column and cross-column task movement
- actor-attributed board, column, task, and membership Activity
- participant-targeted real-time notifications
- automatic revoked-board synchronization
- structured validation, conflict, authentication, and not-found responses

The verified deployment target is one Spring Boot backend instance inside the local Docker Compose environment.

Current production boundaries include:

- access-token authentication without rotated refresh-token endpoints
- Spring's in-memory STOMP broker rather than an external distributed broker
- no horizontal multi-instance WebSocket distribution
- no optimistic-locking conflict response for simultaneous writes
- hand-maintained API documentation rather than generated OpenAPI documentation
- no public cloud deployment

These boundaries do not block the current Kolo portfolio workflow. They identify the additional infrastructure needed only for a larger production deployment.
