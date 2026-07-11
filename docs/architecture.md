# Architecture

## Overview

The Real-Time Collaborative Engineering Board uses a full-stack architecture with authenticated REST communication, authenticated real-time messaging, PostgreSQL persistence, and Flyway-managed schema migrations.

The current implementation includes a tested Spring Boot backend with JWT-protected REST APIs, backend registration and login, BCrypt password hashing, persisted user accounts, user-owned boards, owner-scoped columns, tasks, and activity history, Flyway database migrations, authenticated WebSocket/STOMP connections, owner-specific real-time activity delivery, and a React TypeScript frontend for board, column, task, activity-feed, and synchronization workflows.

The system is organized around three main parts:

1. React TypeScript frontend
2. Java Spring Boot backend
3. PostgreSQL database

The frontend uses protected REST APIs as the source of persisted state. The frontend also sends the JWT in STOMP CONNECT headers and subscribes to private `/user/queue/...` destinations for owner-specific real-time notifications. HTTP polling and manual refresh remain available as comparison modes for the completed synchronization research experiment.

---

# High-Level Architecture

Current architecture:

```text
React browser client
    |
    | JWT bearer token
    v
Spring Security and JwtAuthenticationFilter
    |
    v
Protected REST controllers
    |
    v
Owner-aware service and repository layers
    |
    v
PostgreSQL database managed by Flyway

React STOMP client
    |
    | JWT bearer token in STOMP CONNECT
    v
WebSocketAuthenticationInterceptor
    |
    v
Authenticated WebSocket principal
    |
    v
Private /user/queue activity destinations
```

REST remains the reliable source of persisted state. Authenticated WebSocket events notify only the event owner's connected sessions when owner-accessible board state changes.

---

# Frontend Integration and CORS

The backend includes CORS configuration for local frontend integration.

During local development, the React frontend runs at:

```text
http://localhost:5173
```

The Spring Boot backend runs at:

```text
http://localhost:8080
```

Because these are different origins, browser-based frontend requests require CORS permission.

The backend currently allows the local frontend origin to call API routes matching `/api/**`.

The CORS configuration is implemented in:

```text
backend/src/main/java/io/github/cataclysmspiral/engineeringboard/config/CorsConfig.java
```

This allows the React frontend to call the backend REST API from the browser. Public authentication requests do not require a token. Board, column, task, and activity requests include the persisted JWT bearer token and are authorized against the authenticated user.

The frontend currently uses this integration for:

- loading boards from `GET /api/boards`
- creating boards through `POST /api/boards`
- editing boards through `PATCH /api/boards/{id}`
- deleting boards through `DELETE /api/boards/{id}`
- refreshing the board list after global board activity events
- loading board columns from `GET /api/boards/{boardId}/columns`
- creating board columns through `POST /api/boards/{boardId}/columns`
- loading column tasks from `GET /api/columns/{columnId}/tasks`
- creating column tasks through `POST /api/columns/{columnId}/tasks`
- editing tasks through `PATCH /api/tasks/{taskId}`
- deleting tasks through `DELETE /api/tasks/{taskId}`
- moving tasks through `PATCH /api/tasks/{taskId}/move`
- loading board activity from `GET /api/boards/{boardId}/activity`
- displaying persisted activity history in the browser
- displaying and updating persisted PostgreSQL board, column, and task data in the browser
- updating board, column, and task lists after successful board creation, board editing, board deletion, task creation, task editing, task deletion, or task movement

# Frontend Architecture

The frontend is implemented with React, TypeScript, and Vite.

Current frontend responsibilities include:

- rendering the project shell and engineering board interface
- loading boards from the Spring Boot REST API
- creating boards from the browser
- editing boards from the browser
- deleting boards from the browser
- selecting a board in the browser
- refreshing the board list in real time after board creation, editing, and deletion events
- loading board columns from the Spring Boot REST API
- creating board columns from the browser
- loading tasks for each column from the Spring Boot REST API
- creating tasks from the browser
- editing tasks from the browser
- deleting tasks from the browser
- moving tasks between columns from the browser through drag-and-drop and the Move to dropdown fallback
- supporting viewport auto-scroll while dragging tasks
- displaying loading, error, empty, and success states
- using TypeScript types that match backend board, column, task, task movement, and activity DTOs
- loading board-specific activity history from the Spring Boot REST API
- displaying activity events in the selected board view
- connecting to the backend WebSocket endpoint `/ws`
- sending the JWT bearer token in the STOMP CONNECT headers
- subscribing to the private board-list destination `/user/queue/activity`
- subscribing to the private board-specific destination `/user/queue/boards/{boardId}/activity`
- updating the activity feed in real time when authenticated owner-specific WebSocket activity events arrive
- preventing activity from one account from being delivered to a different account
- refreshing task and column state after real-time activity events, including task creation, editing, movement, and deletion
- switching the activity feed between WebSocket live mode, HTTP polling comparison mode, and manual refresh baseline mode
- displaying polling request count and last-checked time for synchronization experiments
- providing a manual refresh button for baseline synchronization comparison

Current frontend source structure includes:

```text
frontend/src/
├── api/
│   ├── activity.ts
│   ├── auth.ts
│   ├── authenticatedFetch.ts
│   ├── boards.ts
│   ├── columns.ts
│   ├── config.ts
│   ├── realtimeActivity.ts
│   └── tasks.ts
├── features/
│   ├── auth/
│   │   └── AuthPanel.tsx
│   └── boards/
│       ├── ActivityFeed.tsx
│       ├── BoardDetail.tsx
│       ├── BoardList.tsx
│       ├── ColumnTasks.tsx
│       ├── CreateBoardForm.tsx
│       ├── CreateColumnForm.tsx
│       └── CreateTaskForm.tsx
├── types/
│   ├── activity.ts
│   ├── auth.ts
│   ├── board.ts
│   ├── column.ts
│   └── task.ts
├── App.css
├── App.tsx
├── index.css
└── main.tsx
```

Current backend main source structure includes:

```text
backend/src/main/
├── java/io/github/cataclysmspiral/engineeringboard/
│   ├── TaskboardApplication.java
│   ├── config/
│   │   ├── CorsConfig.java
│   │   ├── JwtAuthenticationFilter.java
│   │   ├── SecurityConfig.java
│   │   ├── WebSocketAuthenticationInterceptor.java
│   │   └── WebSocketConfig.java
│   ├── controller/
│   │   ├── ActivityEventController.java
│   │   ├── AuthController.java
│   │   ├── BoardColumnController.java
│   │   ├── BoardController.java
│   │   ├── HealthController.java
│   │   └── TaskController.java
│   ├── dto/
│   │   ├── ActivityEventResponse.java
│   │   ├── AuthResponse.java
│   │   ├── BoardColumnResponse.java
│   │   ├── BoardResponse.java
│   │   ├── CreateBoardColumnRequest.java
│   │   ├── CreateBoardRequest.java
│   │   ├── CreateTaskRequest.java
│   │   ├── LoginRequest.java
│   │   ├── MoveTaskRequest.java
│   │   ├── RegisterRequest.java
│   │   ├── TaskResponse.java
│   │   ├── UpdateBoardRequest.java
│   │   ├── UpdateTaskRequest.java
│   │   └── UserAccountResponse.java
│   ├── error/
│   │   ├── ApiErrorResponse.java
│   │   ├── AuthenticationFailedException.java
│   │   ├── GlobalExceptionHandler.java
│   │   ├── ResourceConflictException.java
│   │   └── ResourceNotFoundException.java
│   ├── model/
│   │   ├── ActivityEvent.java
│   │   ├── Board.java
│   │   ├── BoardColumn.java
│   │   ├── Task.java
│   │   └── UserAccount.java
│   ├── repository/
│   │   ├── ActivityEventRepository.java
│   │   ├── BoardColumnRepository.java
│   │   ├── BoardRepository.java
│   │   ├── TaskRepository.java
│   │   └── UserAccountRepository.java
│   └── service/
│       ├── ActivityEventBroadcaster.java
│       ├── ActivityEventService.java
│       ├── AuthService.java
│       ├── BoardColumnService.java
│       ├── BoardService.java
│       ├── CurrentUserService.java
│       ├── JwtService.java
│       └── TaskService.java
└── resources/
    ├── application.properties
    └── db/
        └── migration/
            ├── V1__initial_schema.sql
            └── V2__add_board_ownership.sql
```

Current backend test source structure includes:

```text
backend/src/test/java/io/github/cataclysmspiral/engineeringboard/
├── TaskboardApplicationTests.java
├── config/
│   ├── JwtAuthenticationFilterTest.java
│   ├── SecurityConfigTest.java
│   └── WebSocketAuthenticationInterceptorTest.java
├── controller/
│   ├── ActivityEventControllerTest.java
│   ├── AuthControllerTest.java
│   ├── BoardColumnControllerTest.java
│   ├── BoardControllerTest.java
│   ├── HealthControllerTest.java
│   └── TaskControllerTest.java
└── service/
    ├── ActivityEventBroadcasterTest.java
    ├── ActivityEventServiceTest.java
    ├── AuthServiceTest.java
    ├── BoardColumnServiceTest.java
    ├── BoardServiceTest.java
    ├── CurrentUserServiceTest.java
    └── TaskServiceTest.java
```

Maven also generates the following build-output structure:

```text
backend/target/
├── classes/            compiled application classes
├── test-classes/       compiled test classes
├── surefire-reports/   generated test reports
├── generated-sources/  generated production sources
├── generated-test-sources/
└── maven-status/       Maven compiler metadata
```

`backend/target/` is generated from the maintained files under `backend/src`. It is ignored by Git, can be deleted and regenerated with Maven, and must not be edited or documented as independently maintained source code.

The frontend currently has typed REST API clients for authentication, board, column, task, and activity data, plus an authenticated WebSocket/STOMP client for owner-specific activity events. The activity feed can run in WebSocket live mode, HTTP polling mode, or manual refresh mode to support synchronization comparison work.

The backend keeps controllers, DTOs, errors, entities, repositories, services, security and WebSocket configuration, Flyway migrations, and tests separated by responsibility.

The first frontend API integration focused on board data. Later integrations added authentication, persisted frontend sessions, JWT-authenticated REST requests, user-specific board lists, selected board details, column loading, browser-based column creation, task loading and creation, task editing and movement, owner-scoped activity feeds, and authenticated private WebSocket updates.

Current frontend board flow:

```text
Authenticated browser user submits board form
    |
    v
React CreateBoardForm validates input
    |
    v
authenticatedFetch adds the JWT bearer token
    |
    v
Frontend API client sends POST /api/boards
    |
    v
JwtAuthenticationFilter establishes the current UserAccount
    |
    v
BoardService assigns the current user as the board owner
    |
    v
Spring Boot backend saves the owned board in PostgreSQL
    |
    v
Backend returns BoardResponse with safe owner information
    |
    v
React board list updates in the browser
```

Current frontend board editing flow:

```text
Browser user clicks Edit on a board card
    |
    v
React BoardList shows an inline edit form
    |
    v
User updates board name or description
    |
    v
Frontend API client sends PATCH /api/boards/{id}
    |
    v
Spring Boot backend updates the board
    |
    v
Backend records a BOARD_UPDATED activity event
    |
    v
React updates the board card and selected board details
```

Current frontend board deletion flow:

```text
Browser user clicks Delete on a board card
    |
    v
Browser confirmation is shown
    |
    v
Frontend API client sends DELETE /api/boards/{id}
    |
    v
Spring Boot backend records BOARD_DELETED and deletes board child tasks, child columns, and the board
    |
    v
React removes the board card
    |
    v
If the deleted board was selected, React clears the selected board details
```

Current frontend column flow:

```text
Browser user selects a board
    |
    v
React BoardDetail loads columns
    |
    v
Frontend API client sends GET /api/boards/{boardId}/columns
    |
    v
Spring Boot backend reads columns from PostgreSQL
    |
    v
React displays columns in the selected board view
```

Current frontend column creation flow:

```text
Browser user submits column form
    |
    v
React CreateColumnForm validates input
    |
    v
Frontend API client sends POST /api/boards/{boardId}/columns
    |
    v
Spring Boot backend saves column in PostgreSQL
    |
    v
Backend returns BoardColumnResponse
    |
    v
React column list updates in the browser
```

Current frontend task loading flow:

```text
React BoardDetail displays columns
    |
    v
React ColumnTasks loads tasks for each column
    |
    v
Frontend API client sends GET /api/columns/{columnId}/tasks
    |
    v
Spring Boot backend reads tasks from PostgreSQL
    |
    v
React displays tasks inside the correct column
```

Current frontend task creation flow:

```text
Browser user submits task form
    |
    v
React CreateTaskForm validates input
    |
    v
Frontend API client sends POST /api/columns/{columnId}/tasks
    |
    v
Spring Boot backend saves task in PostgreSQL
    |
    v
Backend returns TaskResponse
    |
    v
React task list updates inside the column
```

Current frontend task editing flow:

```text
Browser user clicks Edit on a task card
    |
    v
React ColumnTasks shows an inline edit form
    |
    v
User updates title or description
    |
    v
Frontend API client sends PATCH /api/tasks/{taskId}
    |
    v
Spring Boot backend updates the task
    |
    v
Backend records a TASK_UPDATED activity event
    |
    v
React updates the task card and refreshes activity history
```

Current frontend task deletion flow:

```text
Browser user clicks Delete on a task card
    |
    v
Browser confirmation is shown
    |
    v
Frontend API client sends DELETE /api/tasks/{taskId}
    |
    v
Spring Boot backend records TASK_DELETED and deletes the task
    |
    v
React removes the task card and refreshes activity history
```

Current frontend task movement flow:

```text
Browser user moves a task
    |
    |-- Option A: drag task card into another column
    |
    |-- Option B: choose a target column from the Move to dropdown
    |
    v
React ColumnTasks calculates the next position in the target column
    |
    v
Frontend API client sends PATCH /api/tasks/{taskId}/move
    |
    v
Spring Boot backend updates the task column and position
    |
    v
Backend records a TASK_MOVED activity event
    |
    v
React refreshes task lists so the task appears in the target column
```

Drag-and-drop movement uses the same backend API as the dropdown fallback. The moved task is currently placed at the bottom of the target column by sending the next available task position.

Viewport auto-scroll is supported while dragging tasks. When the pointer moves near the top or bottom edge of the viewport during a drag operation, the page scrolls so users can reach off-screen columns more easily. Auto-scroll stops when the drag operation ends, is cancelled, or the task is dropped.

Full same-column task reordering is not implemented yet because the backend currently updates the moved task position but does not rebalance positions for all other tasks in the same column.

Current frontend activity feed flow:

```text
Browser user opens a selected board
    |
    v
React BoardDetail renders ActivityFeed
    |
    v
Frontend API client sends GET /api/boards/{boardId}/activity
    |
    v
Spring Boot backend reads activity events from PostgreSQL
    |
    v
React displays board-specific activity history
```

Current frontend WebSocket activity flow:

```text
Authenticated user opens an owned board
    |
    v
React ActivityFeed loads the persisted auth session
    |
    v
STOMP client connects to /ws with Authorization: Bearer <token>
    |
    v
WebSocketAuthenticationInterceptor validates the JWT
    |
    v
Authenticated frontend subscribes to /user/queue/boards/{boardId}/activity
    |
    v
The same account changes board data in another browser tab
    |
    v
Spring Boot records an owner-scoped activity event
    |
    v
ActivityEventBroadcaster sends the event to the owner's private user queue
    |
    v
Authenticated browser receives the event instantly
    |
    v
React updates the activity feed and refreshes board state through protected REST requests
```

The selected-board WebSocket implementation uses authenticated, owner-specific activity events. When an event is received through the private user queue, the activity feed updates immediately and the board view refreshes relevant task or column data through JWT-protected REST API clients. Sessions authenticated as a different account do not receive the event.

Current frontend board-list real-time refresh flow:

```text
Authenticated user opens the board list
    |
    v
React BoardList connects to /ws with the stored JWT
    |
    v
BoardList subscribes to /user/queue/activity
    |
    v
The same account creates, edits, or deletes a board in another browser tab
    |
    v
Spring Boot records an owner-scoped board activity event
    |
    v
ActivityEventBroadcaster sends the event only to the owner's WebSocket sessions
    |
    v
BoardList receives BOARD_CREATED, BOARD_UPDATED, or BOARD_DELETED
    |
    v
For BOARD_CREATED and BOARD_UPDATED, BoardList reloads the user's boards through protected GET /api/boards
    |
    v
For BOARD_DELETED, BoardList immediately removes the board using event.boardId
```

`BOARD_DELETED` is handled directly from the event payload because the backend records the owner-scoped deletion event before deleting the board. Removing the deleted board immediately from frontend state prevents another tab authenticated as the same account from showing stale board data. The event is delivered only to the board owner's WebSocket sessions.

Current frontend polling comparison flow:

```text
User selects HTTP polling mode in the activity feed
    |
    v
React ActivityFeed starts a 5-second polling interval
    |
    v
Frontend sends GET /api/boards/{boardId}/activity periodically
    |
    v
New events are detected by comparing activity event IDs
    |
    v
React updates the activity feed and refreshes relevant board state
```

Polling mode is intended for research comparison rather than as the default product behavior. The UI displays polling request count and last-checked time so the experiment can observe how periodic HTTP checks differ from backend-pushed WebSocket activity events.

Current frontend manual refresh baseline flow:

```text
User selects Manual refresh mode in the activity feed
    |
    v
Automatic WebSocket and polling updates are disabled for the activity feed
    |
    v
Another browser creates or moves board data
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

Manual refresh mode is intended as the baseline for the synchronization experiment. It shows the behavior where the browser only sees new persisted activity after the user explicitly refreshes the activity feed.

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

After this change, the app rendered normally, the activity connection badge showed `connected`, and real-time board activity events were received across browser tabs.

The first real-time implementation was then improved with clearer connection states. The activity feed now displays user-friendly connection labels such as `Live`, `Connecting`, `Offline`, and `Connection issue`. Unexpected WebSocket closes are treated as reconnecting states, while intentional component cleanup is treated as disconnected behavior.

The WebSocket subscription logic also unsubscribes any previous board activity subscription before creating a new one after reconnecting. This reduces the risk of duplicate subscriptions during reconnect attempts.

The activity feed now supports REST loading, WebSocket live updates, HTTP polling comparison mode, and manual refresh baseline mode. REST loads persisted activity history when the selected board opens, WebSocket subscriptions deliver new board activity events in real time across browser tabs, polling mode checks board activity every 5 seconds for research comparison, and manual mode only reloads activity when the user clicks the refresh button.

During browser-based task movement testing, the backend returned HTTP 500 after the task had already moved in PostgreSQL. The root cause was a Hibernate `LazyInitializationException` in `TaskService.moveTask` when accessing lazy-loaded column data while recording the `TASK_MOVED` activity event.

The fix was to make task creation and task movement service methods transactional with `@Transactional`, keeping the persistence context available during the full service operation.

User-specific boards, JWT-protected APIs, ownership access control, and authenticated private WebSocket delivery are implemented. The next architecture milestone is board membership and shared-board access, including owner-managed membership and member-aware authorization for boards, columns, tasks, activity history, and real-time updates.

# Security and Access-Control Architecture

The backend implements stateless Spring Security authentication, JWT-protected REST APIs, user-owned boards, owner-scoped resource access, and authenticated WebSocket/STOMP connections.

Implemented security and access-control features:

- `spring-boot-starter-security`
- JJWT token generation and validation
- BCrypt password hashing
- stateless Spring Security filter chain
- persisted `UserAccount` entity
- `UserAccountRepository`
- `AuthController`
- `AuthService`
- `JwtService`
- `JwtAuthenticationFilter`
- `CurrentUserService`
- public registration and login endpoints
- JWT bearer token generation after successful registration or login
- JWT-protected board, column, task, and activity APIs
- authenticated-user resolution through the Spring Security context
- mandatory board ownership through `boards.owner_id`
- mandatory activity ownership through `activity_events.owner_id`
- owner-scoped repository queries for boards, columns, tasks, and activity events
- not-found behavior for missing or inaccessible resources
- `WebSocketAuthenticationInterceptor`
- JWT validation for STOMP `CONNECT` frames
- authenticated WebSocket principals
- owner-targeted real-time delivery through private `/user/queue/...` destinations
- structured HTTP 401 responses for authentication failures
- structured HTTP 409 responses for duplicate registration emails
- automated authentication, security-filter, ownership, and WebSocket-authentication tests

Current authentication endpoints:

```text
POST /api/auth/register
POST /api/auth/login
```

Current security scope:

```text
Registration and login endpoints are public.
Board, column, task, and activity APIs require a valid JWT.
The frontend persists the auth session in localStorage.
Login/logout state synchronizes across browser tabs.
Protected REST clients send Authorization: Bearer <token>.
The STOMP client sends the JWT in the CONNECT headers.
Boards are assigned to the authenticated creator.
Board lists contain only boards owned by the authenticated user.
Column and task access is authorized through the parent board owner.
Activity history is scoped directly to the authenticated owner.
Missing and inaccessible resources use the same not-found behavior.
Real-time activity is delivered only to the owner's authenticated WebSocket sessions.
```

Replace with this:
Current security flow:

```text
User registers or logs in
    |
    v
Backend returns a signed JWT
    |
    v
Frontend stores the authenticated session
    |
    | Authorization: Bearer <token>
    v
JwtAuthenticationFilter validates protected REST requests
    |
    v
CurrentUserService resolves the authenticated UserAccount
    |
    v
Owner-aware services and repositories authorize board resources

Frontend opens a STOMP connection
    |
    | Authorization: Bearer <token> in CONNECT
    v
WebSocketAuthenticationInterceptor validates the JWT
    |
    v
Authenticated WebSocket principal is established
    |
    v
ActivityEventBroadcaster sends events to private user queues
```

Backend registration, login, frontend authentication, protected API access, board ownership, owner-scoped resource authorization, and authenticated real-time delivery are implemented.

The current owner-only authorization model was validated with two separate accounts. Each account received an isolated board list and isolated activity history. Multiple tabs using the same account received live updates, while events remained hidden from sessions using a different account.

The next security milestone is board membership. Owners will be able to share boards with registered users, and the existing authorization rules will be extended from owner-only access to owner-or-member access.

---

# Backend Architecture

The backend follows a layered architecture.

Current backend layers:

- Controller layer
- DTO layer
- Service layer
- Repository layer
- Model/entity layer

## Controller Layer

The controller layer receives HTTP requests and returns API responses.

Current controllers:

- HealthController
- AuthController
- BoardController
- BoardColumnController
- TaskController
- ActivityEventController

Controllers are responsible for:

- accepting HTTP requests
- validating request bodies through DTO validation
- calling service-layer methods
- returning response DTOs
- returning appropriate HTTP status codes

Controllers do not contain database logic.

---

## Error Handling Layer

The backend includes a structured error-handling layer for API responses.

Instead of returning empty HTTP error responses, the backend can return consistent JSON error bodies.

Current error-handling classes:

- ApiErrorResponse
- ResourceNotFoundException
- AuthenticationFailedException
- ResourceConflictException
- GlobalExceptionHandler

The structured error response format includes:

```json
{
  "status": 404,
  "error": "Not Found",
  "message": "Board not found with ID: 999",
  "path": "/api/boards/999",
  "timestamp": "2026-07-03T12:30:57.813144Z"
}
```

This improves frontend integration because client applications can display useful error messages instead of only receiving an empty HTTP status.

Current structured not-found responses are used by:

- GET /api/boards/{id}
- PATCH /api/boards/{id}
- DELETE /api/boards/{id}
- POST /api/boards/{boardId}/columns
- POST /api/columns/{columnId}/tasks
- PATCH /api/tasks/{taskId}
- PATCH /api/tasks/{taskId}/move
- DELETE /api/tasks/{taskId}

The global exception handler converts ResourceNotFoundException into HTTP 404 responses with structured JSON bodies.

## DTO Layer

The DTO layer separates API input/output from database entities.

Current request DTOs:

- RegisterRequest
- LoginRequest
- CreateBoardRequest
- UpdateBoardRequest
- CreateBoardColumnRequest
- CreateTaskRequest
- UpdateTaskRequest
- MoveTaskRequest

Current response DTOs:

- AuthResponse
- UserAccountResponse
- BoardResponse
- BoardColumnResponse
- TaskResponse
- ActivityEventResponse

This prevents database entities from being exposed directly through the public API.

This design gives more control over:

- response shape
- validation rules
- future API changes
- separation between persistence model and API contract

---

## Service Layer

The service layer contains business logic.

Current services:

- `AuthService`
- `JwtService`
- `CurrentUserService`
- `BoardService`
- `BoardColumnService`
- `TaskService`
- `ActivityEventService`
- `ActivityEventBroadcaster`

Service responsibilities include:

- registering users and authenticating login credentials
- generating and validating JWT bearer tokens
- resolving the authenticated `UserAccount`
- listing only boards owned by the authenticated user
- assigning the authenticated user as the owner of new boards
- updating and deleting only boards owned by the authenticated user
- deleting owned boards and their child columns/tasks safely
- listing and creating columns only inside owned boards
- listing, creating, updating, moving, and deleting tasks only through owned boards
- verifying ownership of both the task and target column during task movement
- recording activity events with the authenticated user as owner
- retrieving only activity history owned by the authenticated user
- verifying board ownership before returning board-specific activity
- sending activity events to authenticated owner-specific WebSocket destinations
- coordinating repository operations

The service layer is also where ownership enforcement and event-history behavior are triggered.

For example:

```text
BoardService resolves the current user
    -> creates a board owned by that user
    -> ActivityEventService records an owner-scoped BOARD_CREATED event

BoardService updates or deletes a board
    -> repository lookup requires both board ID and owner ID
    -> ActivityEventService records an owner-scoped event

BoardColumnService lists or creates columns
    -> parent board must belong to the current user
    -> ActivityEventService records COLUMN_CREATED when applicable

TaskService reads or mutates a task
    -> task access is verified through column -> board -> owner

TaskService moves a task
    -> existing task must belong to the current user
    -> target column must belong to the current user
    -> ActivityEventService records TASK_MOVED

ActivityEventService records an event
    -> authenticated user becomes the event owner
    -> event is persisted
    -> ActivityEventBroadcaster sends it to that owner's private user queues
```

---

## Repository Layer

The repository layer handles database access through Spring Data JPA.

Current repositories:

- UserAccountRepository
- BoardRepository
- BoardColumnRepository
- TaskRepository
- ActivityEventRepository

Repositories provide operations such as:

- finding user accounts by normalized email
- saving entities
- retrieving boards by authenticated owner
- retrieving columns only through owned boards
- retrieving tasks only through columns belonging to owned boards
- retrieving activity events by owner
- checking whether a board belongs to a specific owner

Owner-aware custom repository methods include:

```text
BoardRepository
    findByOwnerIdOrderByCreatedAtDesc(Long ownerId)
    findByIdAndOwnerId(Long boardId, Long ownerId)
    existsByIdAndOwnerId(Long boardId, Long ownerId)

BoardColumnRepository
    findByBoardIdAndBoardOwnerIdOrderByPositionAsc(
        Long boardId,
        Long ownerId
    )
    findByIdAndBoardOwnerId(Long columnId, Long ownerId)

TaskRepository
    findByColumnIdAndColumnBoardOwnerIdOrderByPositionAsc(
        Long columnId,
        Long ownerId
    )

    findByIdAndColumnBoardOwnerId(Long taskId, Long ownerId)

ActivityEventRepository
    findByOwnerIdOrderByCreatedAtDesc(Long ownerId)
    findByBoardIdAndOwnerIdOrderByCreatedAtDesc(
        Long boardId,
        Long ownerId
    )
```

The services use owner-aware methods for protected workflows instead of unrestricted ID lookups. A resource that belongs to another user is treated like a missing resource, preventing resource-existence disclosure.

---

## Model / Entity Layer

The model layer contains JPA entities that map to PostgreSQL tables.

Current entities:

- UserAccount
- Board
- BoardColumn
- Task
- ActivityEvent

Current core relationships:

```text
UserAccount
    |
    | one owner
    v
Board
    |
    | one-to-many
    v
BoardColumn
    |
    | one-to-many
    v
Task

UserAccount
    |
    | one owner
    v
ActivityEvent
```

Each board has one mandatory owner through `boards.owner_id`.

Columns and tasks inherit their access boundary through:

```text
Task -> BoardColumn -> Board -> UserAccount owner
```

Activity events store a mandatory owner directly through `activity_events.owner_id`. Activity events also retain scalar `board_id`, `column_id`, and `task_id` values. Direct activity ownership preserves historical events even after the related board or task has been deleted.

---

# Database Architecture

The database currently contains these tables:

- `user_accounts`
- `boards`
- `board_columns`
- `tasks`
- `activity_events`
- `flyway_schema_history`

`flyway_schema_history` is managed by Flyway and records the applied schema versions.

## UserAccount

A user account stores the registered user's display name, normalized unique email address, BCrypt password hash, and timestamps.

A user account can own multiple boards and multiple activity events.

## Board

A board is the top-level task container.

Each board has one mandatory owner through:

```text
boards.owner_id -> user_accounts.id
```

The board-owner foreign key and `NOT NULL` constraint prevent persisted ownerless boards.

Example:

```text
Engineering Workflow Board
```

## BoardColumn

A board column belongs to one board.

Examples:

```text
To Do
In Progress
Done
```

## Task

A task belongs to one board column.

Examples:

```text
Create backend API
Write backend tests
Compare WebSockets and polling
```

## ActivityEvent

An activity event records an important action that happened in the system.

Each activity event has one mandatory owner through:

```text
activity_events.owner_id -> user_accounts.id
```

Direct event ownership allows owner-scoped historical activity to remain available after related board or task deletion.

Current event types include:

- BOARD_CREATED
- BOARD_UPDATED
- BOARD_DELETED
- COLUMN_CREATED
- TASK_CREATED
- TASK_UPDATED
- TASK_MOVED
- TASK_DELETED

Activity events make the project more than a basic CRUD task board.

They provide a foundation for:

- activity history
- audit trail behavior
- backend WebSocket broadcasts
- synchronization research

## Flyway Schema Management

Flyway is responsible for controlled schema changes.

Current migration files:

```text
V1__initial_schema.sql
V2__add_board_ownership.sql
```

The existing non-empty development database was baselined at version `1`. Version `2` added mandatory ownership to boards and activity events, safely backfilled existing rows, added foreign-key constraints, and created ownership indexes.

Hibernate uses schema validation rather than automatic schema mutation:

```properties
spring.jpa.hibernate.ddl-auto=validate
```

More database details are documented in:

```text
docs/database-schema.md
```

---

# Current REST API Areas

The backend currently exposes APIs for:

- health checking
- board management
- board editing
- board deletion
- board column management
- task management
- task editing
- task deletion
- task movement
- activity history

Detailed API documentation is available in:

    docs/api.md

---

# Board Editing and Deletion Flow

Board editing and deletion are now supported by the backend REST API.

Current board editing flow:

```text
Client sends PATCH /api/boards/{id}
    |
    v
BoardController receives request
    |
    v
BoardService finds the board
    |
    v
BoardService updates board name and description
    |
    v
BoardRepository saves updated board
    |
    v
ActivityEventService records BOARD_UPDATED
    |
    v
API returns updated BoardResponse
```

Current board deletion flow:

```text
Client sends DELETE /api/boards/{id}
    |
    v
BoardController receives request
    |
    v
BoardService finds the board
    |
    v
ActivityEventService records BOARD_DELETED before deletion
    |
    v
BoardService loads child columns
    |
    v
BoardService deletes tasks inside each column
    |
    v
BoardService deletes board columns
    |
    v
BoardService deletes board
    |
    v
API returns HTTP 204 No Content
```

The BOARD_DELETED event is recorded before deleting the board so the event can still include the board ID and board name.

Board deletion manually deletes child tasks and columns before deleting the board. This avoids database constraint issues because board columns reference boards, and tasks reference board columns.

---

# Task Movement Flow

Task movement is one of the core backend workflows.

Current flow:

    Client sends PATCH /api/tasks/{taskId}/move
        |
        v
    TaskController receives request
        |
        v
    TaskService finds the task and target column
        |
        v
    TaskService updates task column and position
        |
        v
    TaskRepository saves updated task
        |
        v
    ActivityEventService records TASK_MOVED
        |
        v
    API returns updated TaskResponse

This movement flow now supports both the Move to dropdown fallback and drag-and-drop task movement in the frontend.

---

# Task Editing and Deletion Flow

Task editing and deletion are now supported by the backend REST API.

Current task editing flow:

```text
Client sends PATCH /api/tasks/{taskId}
    |
    v
TaskController receives request
    |
    v
TaskService finds the task
    |
    v
TaskService updates task title and description
    |
    v
TaskRepository saves updated task
    |
    v
ActivityEventService records TASK_UPDATED
    |
    v
API returns updated TaskResponse
```

Current task deletion flow:

```text
Client sends DELETE /api/tasks/{taskId}
    |
    v
TaskController receives request
    |
    v
TaskService finds the task
    |
    v
ActivityEventService records TASK_DELETED before deletion
    |
    v
TaskRepository deletes task
    |
    v
API returns HTTP 204 No Content
```

The TASK_DELETED event is recorded before deleting the task so the event can still include task title, column ID, board ID, and task ID.

---

# Activity Event Flow

Activity events are recorded when important actions happen.

Example flow for task creation:

    Client sends POST /api/columns/{columnId}/tasks
        |
        v
    TaskController receives request
        |
        v
    TaskService creates task
        |
        v
    TaskRepository saves task
        |
        v
    ActivityEventService records TASK_CREATED
        |
        v
    ActivityEventRepository saves event
        |
        v
    API returns TaskResponse

This event-driven foundation supports authenticated, owner-specific WebSocket delivery. Activity events are persisted with a mandatory owner and delivered to that owner's connected sessions through private user destinations.

---

# WebSocket Architecture

The backend implements authenticated WebSocket/STOMP communication for owner-specific real-time activity delivery.

The frontend connects through:

```text
/ws
```

The frontend sends the persisted JWT in the STOMP `CONNECT` headers:

```http
Authorization: Bearer <token>
```

`WebSocketAuthenticationInterceptor` processes inbound STOMP `CONNECT` frames. The interceptor:

1. requires a bearer token;
2. extracts the user email from the JWT;
3. loads the matching `UserAccount`;
4. validates the token against that account;
5. establishes the account email as the authenticated WebSocket principal;
6. rejects missing, blank, malformed, invalid, or unknown-user tokens.

Current authenticated real-time flow:

```text
Authenticated user changes board-related data
    |
    v
JWT-protected REST API validates the request
    |
    v
Owner-aware service updates PostgreSQL
    |
    v
ActivityEventService records an owner-scoped event
    |
    v
ActivityEventBroadcaster reads the event owner's email
    |
    v
SimpMessagingTemplate.convertAndSendToUser(...)
    |
    +--> /user/queue/activity
    |
    +--> /user/queue/boards/{boardId}/activity
    |
    v
Only WebSocket sessions authenticated as that owner receive the event
```

The global owner-specific queue supports board-list refresh:

```text
/user/queue/activity
```

The board-specific owner queue supports selected-board activity:

```text
/user/queue/boards/{boardId}/activity
```

Multiple browser tabs authenticated as the same account receive live updates. Sessions authenticated as different accounts do not receive each other's board or activity events.

REST remains the source of persisted state. WebSocket events act as owner-specific notifications that trigger immediate UI updates or protected REST reloads.

---

# Testing Architecture

The completed ownership and authenticated WebSocket milestone passes:

```text
Tests run: 81
Failures: 0
Errors: 0
Skipped: 0
BUILD SUCCESS
```

The full backend suite runs against the Flyway-managed PostgreSQL database. Hibernate validates that the JPA entities match schema version `2`.

## Application Context Test

- `TaskboardApplicationTests`

This test verifies that the complete Spring application context starts successfully with the configured repositories, security components, Flyway migrations, JPA mappings, and WebSocket infrastructure.

## Security and Configuration Tests

Current security and configuration tests:

- `JwtAuthenticationFilterTest`
- `SecurityConfigTest`
- `WebSocketAuthenticationInterceptorTest`

These tests verify:

- valid REST bearer-token authentication;
- missing and malformed REST authentication behavior;
- protected-route security rules;
- valid JWT authentication for STOMP `CONNECT`;
- missing WebSocket authorization rejection;
- blank bearer-token rejection;
- missing-user token rejection;
- invalid-token rejection;
- malformed-JWT rejection;
- non-`CONNECT` STOMP frame behavior.

## Controller Tests

Current controller tests:

- `HealthControllerTest`
- `AuthControllerTest`
- `BoardControllerTest`
- `BoardColumnControllerTest`
- `TaskControllerTest`
- `ActivityEventControllerTest`

Controller tests verify:

- expected HTTP status codes;
- structured API responses;
- request validation;
- registration and login behavior;
- board, column, task, and activity endpoint behavior;
- structured not-found responses.

## Service Tests

Current service tests:

- `AuthServiceTest`
- `CurrentUserServiceTest`
- `BoardServiceTest`
- `BoardColumnServiceTest`
- `TaskServiceTest`
- `ActivityEventServiceTest`
- `ActivityEventBroadcasterTest`

Service tests verify:

- registration and login business logic;
- authenticated-user resolution;
- user-specific board listing;
- automatic board-owner assignment;
- owner-scoped board lookup, update, and deletion;
- board deletion with child task and column cleanup;
- owner-scoped column listing and creation;
- owner-scoped task listing, creation, editing, movement, and deletion;
- ownership validation for both the task and target column during movement;
- owner-scoped activity recording and retrieval;
- activity denial for missing or inaccessible boards;
- owner-targeted global and board-specific WebSocket delivery;
- not-found behavior for missing or inaccessible resources.

## Frontend Verification

Frontend verification passes:

```text
Found 0 warnings and 0 errors.
✓ built
```

Manual browser testing also verified:

- login renders the authenticated application immediately without refresh;
- the original account sees its migrated boards;
- a second account initially sees an empty board list;
- a board created by the second account remains hidden from the original account;
- multiple tabs authenticated as the same account receive live updates;
- events remain isolated between different accounts;
- real-time status remains `Live`;
- no browser console errors occur during the two-account isolation workflow.

---

# Docker Architecture

The project includes Docker Compose support for PostgreSQL.

Current Docker setup:

- PostgreSQL runs in Docker
- Spring Boot backend runs locally during the current development phase
- React frontend runs locally with Vite during the current development phase

The Docker Compose file is located at:

```text
docker-compose.yml
```

The PostgreSQL Docker service uses:

```text
postgres:17
```

The Docker PostgreSQL container is named:

```text
engineering-board-postgres
```

The Docker PostgreSQL database is exposed on the host machine at:

```text
localhost:5433
```

Port 5433 is used because local PostgreSQL may already be running on:

```text
localhost:5432
```

This allows both local PostgreSQL and Docker PostgreSQL to exist without a port conflict.

More Docker details are documented in:

```text
docs/docker.md
```

## Environment-Based Database Configuration

The backend database connection is environment-based.

Default local development values are defined in:

```text
backend/src/main/resources/application.properties
```

The backend supports these environment variables:

```text
SPRING_DATASOURCE_URL
SPRING_DATASOURCE_USERNAME
SPRING_DATASOURCE_PASSWORD
```

If no environment variables are provided, the backend connects to local PostgreSQL at:

```text
jdbc:postgresql://localhost:5432/taskboard_db
```

To connect the backend to Docker PostgreSQL, the datasource URL can be overridden:

```bash
SPRING_DATASOURCE_URL=jdbc:postgresql://localhost:5433/taskboard_db ./mvnw spring-boot:run
```

This makes the backend easier to run in different environments, including local development, Docker-based development, GitHub Actions, and future production deployment.

Future Docker improvements include:

- backend Dockerfile
- frontend Dockerfile
- full-stack Docker Compose setup
- backend Dockerfile environment variable wiring
- .env.example file

---

# CI Architecture

The project includes a GitHub Actions backend CI workflow.

Workflow file:

```text
.github/workflows/backend-ci.yml
```

The CI workflow is designed to:

- start a PostgreSQL service
- set up Java
- run backend Maven tests

When the project is pushed to GitHub, this workflow will automatically run backend tests on push and pull request events for the main branch.

---

# Current Development Approach

The project is developed incrementally.

The current approach is:

1. Build a small backend feature.
2. Verify it manually when needed.
3. Add automated tests.
4. Commit the change with a focused commit message.
5. Update documentation as the system evolves.

This approach creates a clear development history and reduces the risk of large untested changes.

---

# Current Status

Implemented:

## Backend and Persistence

- Spring Boot backend foundation
- PostgreSQL persistence
- environment-based datasource configuration
- Docker Compose PostgreSQL service on host port `5433`
- Flyway schema management
- version `1` baseline for the existing schema
- version `2` board and activity ownership migration
- Hibernate schema validation
- mandatory `boards.owner_id`
- mandatory `activity_events.owner_id`
- ownership foreign keys and indexes
- existing-board and existing-activity backfill
- structured API error responses
- backend GitHub Actions CI workflow

## Authentication and Authorization

- persisted user accounts
- BCrypt password hashing
- backend registration and login APIs
- frontend registration and login UI
- JWT bearer-token generation and validation
- stateless Spring Security configuration
- JWT-protected board, column, task, and activity APIs
- authenticated-user resolution through `CurrentUserService`
- user-specific board lists
- automatic owner assignment during board creation
- owner-scoped board lookup, editing, and deletion
- owner-scoped column listing and creation
- owner-scoped task listing, creation, editing, movement, and deletion
- owner-scoped activity history
- consistent not-found behavior for missing and inaccessible resources
- cross-account REST data isolation

## Board and Task Workflows

- board creation, listing, lookup, editing, and deletion
- safe board deletion with child task and column cleanup
- board column creation and listing
- task creation, listing, editing, deletion, and movement
- dropdown task-movement fallback
- drag-and-drop task movement
- viewport auto-scroll while dragging
- board, column, task, and deletion activity events
- persisted activity history

## Real-Time Collaboration

- backend WebSocket/STOMP configuration
- JWT-authenticated STOMP `CONNECT` frames
- invalid WebSocket authentication rejection
- authenticated WebSocket principals
- owner-targeted `/user/queue/activity` delivery
- owner-targeted `/user/queue/boards/{boardId}/activity` delivery
- same-account cross-tab real-time updates
- cross-account WebSocket event isolation
- real-time board-list refresh
- real-time selected-board activity updates
- immediate `BOARD_DELETED` frontend handling
- connection states for `Live`, `Connecting`, `Offline`, and `Connection issue`
- reconnect handling
- duplicate-subscription prevention during reconnect
- Vite `globalThis` compatibility fix for `sockjs-client`

## Frontend

- React TypeScript application
- persisted auth session in localStorage
- immediate session storage before authenticated WebSocket components render
- cross-tab login/logout synchronization
- shared `authenticatedFetch` utility
- typed API clients for authentication, boards, columns, tasks, and activity
- user-specific board display
- board, column, and task management
- owner-scoped activity feed
- authenticated private WebSocket subscriptions
- optional HTTP polling comparison mode
- manual refresh baseline mode
- polling request count and last-checked metrics

## Verification and Research

- 81 passing backend tests
- frontend lint with zero warnings and errors
- successful frontend production build
- browser-tested original-account migrated data
- browser-tested second-account board isolation
- browser-tested same-account live updates
- browser-tested cross-account event isolation
- completed synchronization research comparison
- final synchronization research report
- research screenshot evidence

Planned:

- board membership and shared-board access
- owner-managed member addition and removal
- owner-or-member authorization for boards, columns, tasks, activity, and real-time updates
- full-stack Docker setup
- architecture diagrams
