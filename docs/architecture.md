# Kolo Architecture

## Overview

Kolo is a full-stack real-time collaborative task board built with React, TypeScript, Spring Boot, PostgreSQL, WebSocket/STOMP, JWT authentication, Flyway migrations, Nginx, and Docker Compose.

The architecture is designed around five core requirements:

1. authenticated account access;
2. authoritative board ownership and controlled membership;
3. persistent board, column, task, and Activity data;
4. participant-targeted real-time synchronization;
5. reproducible one-command startup for repository reviewers.

The current implementation supports:

- responsive Login and Registration;
- JWT-authenticated REST and WebSocket communication;
- account profile and display-name updates;
- authenticated workspace search;
- owned, shared, and private boards;
- owner-only board and membership administration;
- owner-or-member column and task collaboration;
- normalized same-column and cross-column task movement;
- actor-attributed board, column, task, and membership Activity;
- participant-targeted WebSocket delivery;
- automatic revoked-board cleanup;
- PostgreSQL persistence managed through Flyway;
- a three-service Docker Compose environment;
- deterministic Docker-only demo seeding.

Kolo is complete for its current portfolio scope.

---

# High-Level Architecture

The running Docker environment contains three services:

```text
Browser
   |
   | HTTP and WebSocket traffic
   v
Nginx frontend container
   |
   | /api -> Spring Boot
   | /ws  -> Spring Boot WebSocket endpoint
   v
Spring Boot backend container
   |
   | JDBC
   v
PostgreSQL 17 container
```

The services are:

```text
postgres
backend
frontend
```

The resolved Docker images are:

```text
postgres:17
kolo-backend:local
kolo-frontend:local
```

## Request Flow

A normal browser request follows this path:

```text
React browser client
    |
    | relative /api request
    v
Nginx
    |
    | reverse proxy
    v
Spring Boot REST controller
    |
    v
Service layer
    |
    v
Repository layer
    |
    v
PostgreSQL
```

A real-time connection follows this path:

```text
React browser client
    |
    | SockJS/STOMP connection to /ws
    | JWT in STOMP CONNECT headers
    v
Nginx WebSocket proxy
    |
    v
Spring WebSocket endpoint
    |
    v
WebSocketAuthenticationInterceptor
    |
    v
Authenticated Principal
    |
    v
Participant-targeted private user queues
```

## Architectural Responsibilities

### React frontend

The frontend is responsible for:

- Login and Registration presentation;
- authenticated session persistence;
- account profile presentation;
- workspace navigation;
- owned and shared board presentation;
- owner-only membership controls;
- workspace search;
- board, column, and task interactions;
- task drag-and-drop;
- same-column Move up and Move down controls;
- Activity presentation and filtering;
- operation success and error feedback;
- STOMP connection lifecycle;
- responsive desktop, tablet, and mobile layouts.

### Spring Boot backend

The backend is responsible for:

- registration and login;
- JWT generation and validation;
- authenticated account resolution;
- profile updates;
- workspace search authorization;
- board ownership and membership authorization;
- domain validation;
- task-position normalization;
- Activity persistence;
- participant-recipient calculation;
- WebSocket authentication;
- targeted real-time delivery;
- persistence transactions;
- deterministic demo seeding.

### PostgreSQL

PostgreSQL is responsible for durable storage of:

- user accounts;
- boards;
- board memberships;
- board columns;
- tasks;
- Activity events;
- Flyway schema history.

---

# Docker Architecture

## Compose Services

The root `docker-compose.yml` defines:

```text
postgres
backend
frontend
```

### PostgreSQL service

The PostgreSQL service provides:

- PostgreSQL 17;
- database `taskboard_db`;
- database account `taskboard_user`;
- persistent named-volume storage;
- host access through port `5433`;
- a health check used by the backend startup dependency.

### Backend service

The backend service provides:

- Java 21;
- the packaged Spring Boot application;
- port `8080`;
- a non-root runtime account named `kolo`;
- environment-based database and JWT configuration;
- the Docker-only `demo` Spring profile;
- an HTTP health check;
- startup only after PostgreSQL becomes healthy.

### Frontend service

The frontend service provides:

- a Vite production build created in a Node build stage;
- an Nginx runtime image;
- browser access through port `5173`;
- single-page application fallback;
- same-origin `/api` proxying;
- same-origin `/ws` WebSocket proxying;
- startup only after the backend becomes healthy.

## Startup Sequence

Docker health checks establish this order:

```text
PostgreSQL healthy
    |
    v
Spring Boot backend healthy
    |
    v
Nginx frontend starts
```

The complete environment starts with:

```bash
docker compose up --build
```

The existing images and volume can be started with:

```bash
docker compose up -d
```

Stopping the stack normally preserves PostgreSQL data:

```bash
docker compose down
```

This command is destructive because it removes the named PostgreSQL volume:

```bash
docker compose down -v
```

## Backend Image

The backend uses a multi-stage Dockerfile.

The build stage:

- uses Maven with Eclipse Temurin Java 21;
- copies `pom.xml` first;
- resolves dependencies before copying application source;
- uses a persistent BuildKit Maven cache;
- retries interrupted Maven downloads;
- packages the executable application JAR.

The runtime stage:

- uses an Eclipse Temurin Java 21 JRE;
- creates the system user and group `kolo`;
- copies only the executable JAR;
- runs the application as a non-root user;
- accepts runtime `JAVA_OPTS`.

## Frontend Image

The frontend uses a multi-stage Dockerfile.

The build stage:

- uses Node;
- installs locked npm dependencies;
- creates the Vite production bundle.

The runtime stage:

- uses Nginx;
- copies the compiled frontend assets;
- uses the repository Nginx configuration;
- serves the single-page application;
- proxies protected backend traffic.

## Nginx Routing

Nginx exposes one browser origin:

```text
http://localhost:5173
```

The browser uses relative paths:

```text
/api
/ws
```

Nginx forwards those paths to the backend container.

This avoids requiring the browser to address Docker service names directly and keeps REST and WebSocket traffic under one origin.

---

# Frontend Architecture

## Frontend Source Responsibilities

The frontend is organized into:

```text
src/
├── api/
├── components/
├── features/
├── hooks/
├── types/
├── App.tsx
├── App.css
└── main.tsx
```

### `api/`

The API layer contains typed clients and shared HTTP behavior.

Current responsibilities include:

- registration and login;
- authenticated request handling;
- automatic HTTP 401 session cleanup;
- boards;
- board membership;
- columns;
- tasks;
- Activity;
- account profile updates;
- workspace search;
- real-time STOMP communication;
- operation success-message generation.

### `components/`

Shared components include:

- `KoloBrand`;
- `AccountProfileDialog`;
- `WorkspaceSearchDialog`;
- `DemoAccessDialog`;
- workspace navigation;
- icon action buttons;
- operation feedback messages;
- application-level success notifications.

### `features/auth/`

`AuthPanel` provides:

- Login mode;
- Registration mode;
- client-side validation;
- authentication request handling;
- Kolo product presentation;
- the neutral demo-access entry point;
- responsive signed-out behavior.

### `features/boards/`

The board feature contains:

- board listing;
- board creation;
- board detail;
- membership management;
- column creation and editing;
- task creation and editing;
- task drag-and-drop;
- same-column Move up and Move down controls;
- Activity feed and filtering;
- actor-first Activity presentation.

## Root Application State

`App.tsx` coordinates:

- persisted authentication;
- current user state;
- board collection;
- selected board;
- selected board columns and tasks;
- Activity state;
- membership state;
- workspace search;
- account profile updates;
- WebSocket connection state;
- board-list notifications;
- selected-board notifications;
- operation success feedback.

REST remains the source of truth.

WebSocket events notify the frontend that protected state changed. The frontend then reloads the relevant REST resources instead of attempting to reconstruct all authoritative domain state from event payloads.

## Session Architecture

The frontend stores the authenticated session in `localStorage`.

Before restoring a session, the frontend validates the JWT expiration value.

The frontend removes the session when:

- stored data is malformed;
- the token is expired;
- a protected request returns HTTP 401;
- the user logs out;
- the token expires during the active session.

Authentication state is synchronized across browser tabs through storage events.

## Operation Feedback

Kolo separates:

```text
inline error feedback
application-level operation success feedback
```

Inline errors remain near the initiating control.

Success messages are presented at application level for supported create, update, move, and delete operations. Newer success messages replace older ones, and messages dismiss automatically.

---

# Authentication and Security Architecture

## Registration and Login

Public endpoints:

```text
POST /api/auth/register
POST /api/auth/login
GET  /api/health
```

Successful registration or login returns:

- a JWT;
- token type;
- safe authenticated-account information.

Passwords are hashed with BCrypt before persistence.

Plain-text passwords and password hashes are never returned in API responses.

## Protected REST Requests

Protected requests send:

```http
Authorization: Bearer <token>
```

`JwtAuthenticationFilter`:

1. reads the bearer token;
2. validates the token;
3. resolves the account identity;
4. establishes the Spring Security authentication context.

A missing, malformed, expired, or invalid JWT is rejected.

## Protected WebSocket Connections

The STOMP client sends the JWT in its `CONNECT` headers.

`WebSocketAuthenticationInterceptor`:

1. reads the STOMP authorization header;
2. validates the JWT;
3. establishes the authenticated WebSocket principal;
4. rejects invalid connections.

The authenticated principal is used for private user-destination routing.

## Enumeration Protection

Kolo intentionally uses equivalent not-found behavior for:

```text
resource does not exist
resource exists but is inaccessible
```

This prevents unrelated accounts from discovering protected numeric resource identifiers.

---

# Ownership and Membership Architecture

## Authoritative Ownership

Every board has one authoritative owner.

The owner can:

- edit the board;
- delete the board;
- list members;
- add members;
- remove members.

Creating a board always assigns the authenticated account as owner. Clients cannot submit a different owner.

## Shared Membership

A board owner may grant access to another registered account by email.

Membership validation includes:

- email normalization;
- registered-account requirement;
- owner cannot be added as a member;
- duplicate membership rejection.

Membership grants collaboration access without transferring ownership.

## Collaboration Permissions

Owners and approved members can:

- view shared boards;
- list columns;
- create columns;
- edit columns;
- delete columns;
- list tasks;
- create tasks;
- edit tasks;
- move tasks;
- reorder tasks;
- delete tasks;
- view board-specific Activity.

Approved members cannot:

- edit the board itself;
- delete the board;
- list members;
- add members;
- remove members.

## Membership Revocation

When the owner removes a member:

1. the membership is deleted;
2. a `MEMBER_REMOVED` Activity event is persisted;
3. a targeted membership-change event is published;
4. the removed account loses backend access immediately;
5. the frontend reloads the affected account's board list;
6. the revoked board is removed;
7. selected-board state is cleared if the revoked board was selected.

Membership addition follows the corresponding grant flow:

1. the membership is persisted;
2. a `MEMBER_ADDED` Activity event is persisted;
3. the affected account receives a targeted notification;
4. the board list reloads;
5. the shared board becomes available.

---

# Account Profile and Display-Name Architecture

The authenticated account can update its display name through:

```text
PATCH /api/users/me
```

The email remains the stable login identity.

Display names are mutable presentation data.

The profile request:

- resolves the authenticated account from the security context;
- does not accept a client-supplied account ID;
- trims surrounding whitespace;
- rejects blank values;
- limits display names to 120 characters;
- returns safe account information.

## Historical Activity Presentation

Activity events retain a mandatory relationship to the actor account.

When Activity is loaded, `actorDisplayName` is resolved from the current actor account.

This means a display-name change updates the visible name in historical Activity without rewriting every historical event row.

The Activity event remains historically durable because the actor relationship and event message remain persisted.

---

# Workspace Search Architecture

Workspace search is available through:

```text
GET /api/search?q={query}
```

The endpoint requires authentication.

## Authorization Boundary

Search operates only across boards that the authenticated account:

- owns; or
- can access through membership.

Unrelated-account data is excluded before results are returned.

## Searchable Content

The search contract supports case-insensitive matching across:

- board names;
- board descriptions;
- column names;
- task titles;
- task descriptions;
- collaborator context used for board-result matching.

## Search Response

The response groups results into:

```text
boards
columns
tasks
```

Each group returns at most five results.

Column and task results include enough board and column context for navigation.

## Frontend Search Dialog

`WorkspaceSearchDialog` provides:

- debounced search requests;
- All, Boards, Columns, and Tasks filters;
- arrow-key navigation;
- Enter activation;
- Escape dismissal;
- focus containment;
- focus restoration;
- `Command + K` and `Control + K` access;
- navigation to the relevant board or workflow area.

---

# Backend Layered Architecture

The backend follows a layered structure:

```text
Controller
    |
    v
Service
    |
    v
Repository
    |
    v
JPA entity and PostgreSQL
```

Cross-cutting concerns include:

```text
Spring Security
JWT authentication
WebSocket authentication
structured exception handling
DTO mapping
transaction boundaries
Activity broadcasting
```

## Controller Layer

Controllers expose HTTP routes and delegate domain behavior.

Current controllers include:

- `HealthController`;
- `AuthController`;
- `UserAccountController`;
- `WorkspaceSearchController`;
- `BoardController`;
- `BoardMembershipController`;
- `BoardColumnController`;
- `TaskController`;
- `ActivityEventController`.

Controllers are responsible for:

- route mapping;
- request validation;
- path and query parameter extraction;
- safe response DTOs;
- response status selection.

Controllers do not own persistence rules or authorization decisions.

## Service Layer

### `AuthService`

Responsible for:

- registration;
- login;
- email normalization;
- BCrypt password encoding and verification;
- JWT issuance;
- safe authentication responses.

### `CurrentUserService`

Resolves the authenticated account from the current Spring Security context.

### `UserAccountService`

Responsible for authenticated display-name updates.

### `WorkspaceSearchService`

Responsible for:

- query trimming;
- query-length validation;
- lowercase normalization;
- accessible result retrieval;
- per-group result limits;
- grouped response assembly.

### `BoardAccessService`

Centralizes:

- owner checks;
- owner-or-member checks;
- protected board lookup;
- protected column and task access;
- consistent not-found behavior.

### `BoardService`

Responsible for:

- board listing;
- owned and shared board retrieval;
- board creation;
- owner-only board updates;
- owner-only deletion;
- board Activity;
- real-time notifications.

### `BoardMembershipService`

Responsible for:

- member listing;
- email normalization;
- registered-account validation;
- owner rejection;
- duplicate rejection;
- membership creation and removal;
- persisted membership Activity;
- membership-change application events;
- owner success behavior.

### `BoardMembershipChangedListener`

Handles membership-change application events after a successful transaction.

The listener targets the affected account with a global board-list notification.

This separates transaction-oriented membership persistence from targeted real-time delivery.

### `BoardColumnService`

Responsible for:

- ordered column retrieval;
- column creation;
- column editing;
- position changes;
- detailed column Activity;
- child-task deletion;
- column deletion;
- participant notifications.

### `TaskService`

Responsible for:

- ordered task retrieval;
- task creation;
- task editing;
- task movement;
- same-column ordering;
- cross-column movement;
- task deletion;
- contiguous position normalization;
- `TASK_MOVED` Activity;
- participant notifications.

### `ActivityEventService`

Responsible for:

- global accessible Activity;
- board-specific Activity;
- owner-or-member Activity authorization;
- newest-first ordering;
- safe response conversion.

### `ActivityEventBroadcaster`

Responsible for:

- participant-recipient resolution;
- private user-destination delivery;
- global account notifications;
- selected-board notifications;
- unrelated-account isolation.

## Repository Layer

Repositories provide persistence operations for:

- user accounts;
- boards;
- memberships;
- columns;
- tasks;
- Activity events;
- accessible workspace search.

Repository queries are designed around the authorization model.

Examples include:

- boards owned by or shared with one account;
- members ordered by membership creation time;
- columns ordered by position;
- tasks ordered by position;
- Activity ordered newest first;
- search restricted to accessible boards.

## DTO Layer

DTOs prevent direct entity exposure.

Current DTO responsibilities include:

- registration and login requests;
- authentication responses;
- display-name updates;
- safe account responses;
- board requests and responses;
- membership requests and responses;
- column requests and responses;
- task requests and responses;
- movement requests;
- Activity responses;
- grouped workspace-search responses.

Password hashes and internal authentication details never appear in response DTOs.

## Error Handling

`GlobalExceptionHandler` converts domain and validation failures into structured responses.

Supported error areas include:

- request validation;
- authentication failure;
- missing or inaccessible resource;
- resource conflict;
- malformed input.

Typical response fields include:

```text
status
error
message
path
timestamp
fieldErrors
```

---

# Board and Column Architecture

## Board Creation

```text
Authenticated request
    |
    v
BoardController
    |
    v
BoardService
    |
    v
assign authenticated account as owner
    |
    v
persist board
    |
    v
persist BOARD_CREATED Activity
    |
    v
publish participant notification
```

## Board Update

Board updates are owner-only.

The service:

- verifies ownership;
- trims and validates values;
- saves the updated board;
- records `BOARD_UPDATED`;
- notifies authorized participants.

## Board Deletion

Board deletion is owner-only.

The deletion flow:

1. verifies ownership;
2. records `BOARD_DELETED`;
3. deletes child data safely;
4. deletes the board;
5. publishes a board-list notification containing the deleted board ID.

The frontend removes the board using the event payload because the deleted board can no longer be fetched.

## Column Creation and Update

Column operations require owner-or-member access.

Column updates can change:

- name;
- position;
- both name and position.

Activity messages describe the actual changed values.

## Column Deletion

Column deletion:

1. verifies owner-or-member access;
2. records `COLUMN_DELETED`;
3. explicitly deletes contained tasks;
4. deletes the column;
5. notifies authorized participants.

Explicit child-task deletion keeps service behavior clear and testable.

---

# Task Architecture

## Task Creation

Task creation requires owner-or-member access to the target column's board.

The service:

- validates the target column;
- assigns or normalizes a position;
- persists the task;
- normalizes affected ordering;
- records `TASK_CREATED`;
- publishes participant notifications.

## Task Editing

Task editing requires owner-or-member access.

Editable task fields include:

- title;
- description.

The service records `TASK_UPDATED` and publishes a participant notification.

## Unified Movement Contract

All movement interactions use:

```text
PATCH /api/tasks/{taskId}/move
```

The same endpoint supports:

- same-column Move up;
- same-column Move down;
- cross-column drag-and-drop;
- move-to-column dropdown actions.

The request provides:

```text
targetColumnId
newPosition
```

## Position Rules

Positions are zero-based in:

- API requests;
- API responses;
- persistence.

Human-readable Activity uses one-based positions.

The backend:

- rejects negative positions;
- clamps oversized same-column positions to the final valid index;
- clamps oversized cross-column positions to the target end;
- removes the task from its previous ordering;
- inserts it at the destination;
- rewrites affected positions contiguously.

Same-column movement normalizes one column.

Cross-column movement normalizes both source and target columns.

Moving a task to its current column and position is a no-op:

- no task write;
- no `TASK_MOVED` Activity;
- existing task response returned.

## Task Deletion

Task deletion requires owner-or-member access.

After deletion, remaining tasks are normalized so stored positions remain contiguous.

---

# Activity Architecture

## Persisted Event Types

Kolo currently persists:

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

## Activity Data

Each Activity event includes:

- event ID;
- actor relationship;
- event type;
- human-readable message;
- optional board ID;
- optional column ID;
- optional task ID;
- timestamp.

Board, column, and task context is stored as optional scalar values so history can remain available after related resource deletion.

## Activity Access

Global Activity returns events available through boards that the authenticated account owns or can access through membership.

Board-specific Activity verifies owner-or-member access before querying events.

## Activity Presentation

The frontend:

- presents actor-first messages;
- groups and filters supported event types;
- displays current actor names;
- orders events newest first;
- reflects real-time updates;
- provides manual refresh and optional polling modes for research comparison.

---

# WebSocket Architecture

## Endpoint and Protocol

Kolo uses:

```text
SockJS
STOMP
/ws
```

The client sends the JWT during STOMP `CONNECT`.

## Private Destinations

The frontend subscribes to:

```text
/user/queue/activity
/user/queue/boards/{boardId}/activity
```

### Global account queue

Used for:

- board creation;
- board update;
- board deletion;
- membership addition;
- membership removal;
- board-list synchronization.

### Selected-board queue

Used for:

- board Activity;
- column changes;
- task changes;
- membership Activity;
- selected-board state refresh.

## Recipient Resolution

For a board-scoped event, recipients are derived from:

```text
board owner
+
current board members
```

Different sessions for the same account receive private user-destination events.

Unrelated accounts are excluded.

## REST as Source of Truth

WebSocket payloads notify the frontend that state changed.

The frontend reloads protected REST resources.

This avoids complex client-side domain reconstruction and keeps PostgreSQL-backed service state authoritative.

## Connection States

The frontend exposes:

```text
Live
Connecting
Offline
Connection issue
```

Reconnect handling prevents duplicate subscriptions.

---

# Database and Flyway Architecture

## Migrations

The current migration sequence is:

```text
V1__initial_schema.sql
V2__add_board_ownership.sql
V3__rename_activity_owner_to_actor.sql
V4__add_board_members.sql
```

Flyway owns schema evolution.

Hibernate validates the schema rather than creating it.

## Entity Relationships

### User account

A user account contains:

- ID;
- display name;
- normalized email;
- BCrypt password hash;
- creation timestamp;
- update timestamp.

### Board

A board:

- has one owner;
- has zero or more additional members;
- has ordered columns;
- has Activity history.

### Board membership

A membership links:

```text
board
user account
```

The owner is not duplicated as a membership row.

### Board column

A column:

- belongs to one board;
- has a name;
- has a zero-based position;
- contains ordered tasks.

### Task

A task:

- belongs to one column;
- has title and description;
- has a zero-based position;
- participates in normalized ordering.

### Activity event

An Activity event:

- belongs to an actor account;
- stores event type and message;
- can retain optional board, column, and task context;
- remains durable after related workflow deletion.

---

# Deterministic Demo Architecture

## Docker-Only Profile

The Docker backend activates:

```text
SPRING_PROFILES_ACTIVE=demo
```

Normal non-Docker startup does not automatically seed the demo.

## Demo Accounts

The seeder creates:

```text
Demo Owner
owner@kolo.local

Demo Collaborator
collaborator@kolo.local
```

Both use the prepared Docker password and store only BCrypt hashes.

## Prepared Workspaces

The seeder creates:

```text
Kolo Release Workspace
Owner Planning Notes
```

`Kolo Release Workspace` is shared with Demo Collaborator.

`Owner Planning Notes` remains private to Demo Owner.

The shared workspace contains ordered columns and tasks designed to demonstrate:

- board collaboration;
- task ordering;
- Activity history;
- real-time synchronization;
- owner/member authorization.

## Seeder Behavior

`DemoDataSeeder`:

- runs only under the `demo` profile;
- runs transactionally;
- uses repositories directly;
- creates deterministic data;
- returns without duplication when both demo accounts exist;
- rejects partial initialization when only one demo account exists.

Repository-based seeding is used because startup does not represent an authenticated browser request and should not manufacture an interactive security context.

---

# Testing Architecture

## Backend Verification

The backend suite contains:

```text
165 tests
0 failures
0 errors
0 skipped
```

Coverage includes:

- application context;
- security configuration;
- JWT filtering;
- WebSocket authentication;
- controllers;
- structured errors;
- repositories;
- authorization services;
- board services;
- membership services;
- membership-change listener;
- column services;
- task ordering and movement;
- Activity broadcasting;
- profile updates;
- workspace search;
- deterministic demo seeding.

## Frontend Verification

The frontend suite contains:

```text
23 test files
261 tests
0 lint warnings
0 lint errors
successful production build
```

Coverage includes:

- authentication;
- session expiration;
- HTTP 401 cleanup;
- profile updates;
- workspace search;
- board navigation;
- board membership;
- column and task workflows;
- operation feedback;
- Activity presentation;
- accessible dialogs;
- drag-and-drop;
- Move up and Move down controls;
- demo-access behavior.

## CI Architecture

Separate GitHub Actions workflow configurations exist for backend and frontend verification.

The repository includes separate GitHub Actions workflow configurations for backend and frontend verification. Local verification results are documented separately from remote CI execution status.

---

# Synchronization Research Architecture

The research compares:

```text
manual refresh
HTTP polling
WebSocket live updates
WebSocket reconnect behavior
```

The experiment was completed before the final secured Kolo architecture.

Experiment-time procedures and measurements remain preserved in the research documents.

The current Kolo architecture extends that work with:

- JWT-authenticated sessions;
- board ownership and membership;
- participant-targeted private user queues;
- profile updates;
- workspace search;
- normalized ordering;
- full-stack Docker;
- deterministic reviewer demo.

The historical experiment must not be rewritten as though those later capabilities existed at measurement time.

---

# Current Verification Baseline

The verified Kolo baseline is:

```text
Backend tests:       165 passed
Frontend test files: 23 passed
Frontend tests:      261 passed
Frontend lint:       0 warnings and 0 errors
Production build:    successful
```

Manual and automated acceptance testing has verified:

- JWT login for Demo Owner and Demo Collaborator;
- owned, shared, and private-board authorization;
- owner-only board and membership administration;
- owner-or-member workflow collaboration;
- membership Activity persistence;
- automatic revoked-board cleanup;
- current names in historical Activity;
- workspace-search isolation;
- same-column and cross-column task movement;
- contiguous task positions;
- same-account and shared-member synchronization;
- unrelated-account isolation;
- healthy PostgreSQL, backend, and frontend containers;
- deterministic demo restart behavior;
- desktop, tablet, and mobile presentation.

---

# Current Production Boundaries

Kolo is complete for its current portfolio scope.

The verified deployment target is one backend instance in a local Docker Compose environment.

Current production boundaries include:

- access-token authentication without rotated refresh-token endpoints;
- Spring's in-memory STOMP broker;
- no external distributed message broker;
- no horizontal multi-instance WebSocket distribution;
- no optimistic-locking conflict response for simultaneous writes;
- hand-maintained API documentation;
- no public cloud deployment.

These boundaries do not block the verified Kolo workflow. They identify infrastructure that would be required only for a larger production deployment.
