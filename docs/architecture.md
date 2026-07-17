# Architecture

## Overview

The Real-Time Collaborative Engineering Board uses a full-stack architecture with JWT-authenticated REST communication, authenticated real-time messaging, PostgreSQL persistence, and Flyway-managed schema migrations.

The current implementation includes a tested Spring Boot backend with registration and login, BCrypt password hashing, persisted user accounts, authoritative board ownership, shared-board membership, owner-or-member collaboration access, actor-attributed activity history, and participant-targeted WebSocket/STOMP delivery.

The React TypeScript frontend provides authentication, owned and shared board lists, owner-only membership controls, board and column management, task workflows, activity history, session-expiration handling, semantic operation feedback, and authenticated real-time synchronization.

The system is organized around three main parts:

1. React TypeScript frontend
2. Java Spring Boot backend
3. PostgreSQL database

Protected REST APIs remain the source of persisted state. The frontend sends the JWT in STOMP `CONNECT` headers and subscribes to private `/user/queue/...` destinations for account-specific and board-specific notifications.

Authorized board participants receive relevant real-time events, while unrelated accounts remain isolated. HTTP polling and manual refresh remain available as comparison modes for the completed synchronization research experiment.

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
Service-layer authorization
    |
    |-- owner-only board administration
    |
    |-- owner-or-member collaboration access
    v
Spring Data JPA repositories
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
Participant-targeted private user destinations
    |
    |-- /user/queue/activity
    |
    |-- /user/queue/boards/{boardId}/activity
```

REST remains the reliable source of persisted state. Authenticated WebSocket events notify the relevant accounts when authorized board state or membership changes.

Board ownership remains authoritative for board editing, board deletion, and membership administration. Approved members receive collaboration access to columns, tasks, and board-specific activity without receiving administrative ownership rights.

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

This allows the React frontend to call the backend REST API from the browser. Public authentication requests do not require a token. Board, membership, column, task, and activity requests include the persisted JWT bearer token and are authorized against the authenticated account.

The frontend currently uses this integration for:

- loading owned and shared boards from `GET /api/boards`
- creating owned boards through `POST /api/boards`
- retrieving accessible boards through `GET /api/boards/{id}`
- editing owned boards through `PATCH /api/boards/{id}`
- deleting owned boards through `DELETE /api/boards/{id}`
- listing members through `GET /api/boards/{boardId}/members`
- adding members through `POST /api/boards/{boardId}/members`
- removing members through `DELETE /api/boards/{boardId}/members/{userAccountId}`
- refreshing the affected account's board list after board and membership notifications
- loading board columns through `GET /api/boards/{boardId}/columns`
- creating board columns through `POST /api/boards/{boardId}/columns`
- editing and reordering columns through `PATCH /api/columns/{columnId}`
- deleting columns through `DELETE /api/columns/{columnId}`
- loading column tasks through `GET /api/columns/{columnId}/tasks`
- creating column tasks through `POST /api/columns/{columnId}/tasks`
- editing tasks through `PATCH /api/tasks/{taskId}`
- deleting tasks through `DELETE /api/tasks/{taskId}`
- moving tasks through `PATCH /api/tasks/{taskId}/move`
- loading board activity through `GET /api/boards/{boardId}/activity`
- displaying actor-attributed activity history
- displaying and updating persisted PostgreSQL board, column, task, and membership data
- synchronizing authorized board participants after board, membership, column, and task operations

# Frontend Architecture

The frontend is implemented with React, TypeScript, and Vite.

Current frontend responsibilities include:

- rendering the project shell and engineering board interface
- registering users and signing in through the authentication API
- persisting and validating the authenticated session
- synchronizing login and logout state across browser tabs
- clearing malformed, expired, or backend-rejected sessions
- loading boards owned by or shared with the authenticated account
- creating boards owned by the authenticated account
- editing and deleting owned boards
- selecting owned or shared boards
- allowing owners to list, add, and remove registered board members
- refreshing the affected account's board list after membership changes
- loading, creating, editing, reordering, and deleting board columns
- loading, creating, editing, deleting, and moving tasks
- supporting drag-and-drop and Move to dropdown task movement
- supporting viewport auto-scroll while dragging tasks
- loading actor-attributed board activity history
- displaying inline errors near the relevant controls
- displaying application-level semantic success notifications
- using TypeScript types that match backend authentication, board, membership, column, task, movement, and activity DTOs
- connecting to the backend WebSocket endpoint `/ws`
- sending the JWT bearer token in the STOMP `CONNECT` headers
- subscribing to `/user/queue/activity` for account-specific board-list notifications
- subscribing to `/user/queue/boards/{boardId}/activity` for selected-board events
- updating the activity feed when authorized participant events arrive
- refreshing board, column, and task state through protected REST requests
- preventing unrelated accounts from receiving board activity or membership notifications
- switching the activity feed between WebSocket live mode, HTTP polling comparison mode, and manual refresh baseline mode
- displaying polling request count and last-checked time for synchronization experiments
- providing manual refresh for the baseline synchronization comparison

Current frontend source structure includes:

```text
frontend/src/
├── api/
│   ├── activity.ts
│   ├── auth.ts
│   ├── authenticatedFetch.ts
│   ├── boardMembers.ts
│   ├── boards.ts
│   ├── columns.ts
│   ├── config.ts
│   ├── operationSuccess.ts
│   ├── realtimeActivity.ts
│   └── tasks.ts
├── components/
│   ├── OperationFeedbackMessage.tsx
│   └── OperationSuccessToast.tsx
├── features/
│   ├── auth/
│   │   └── AuthPanel.tsx
│   └── boards/
│       ├── ActivityFeed.tsx
│       ├── BoardDetail.tsx
│       ├── BoardList.tsx
│       ├── BoardMembersPanel.tsx
│       ├── ColumnTasks.tsx
│       ├── CreateBoardForm.tsx
│       ├── CreateColumnForm.tsx
│       └── CreateTaskForm.tsx
├── hooks/
│   └── useOperationFeedback.ts
├── test/
│   └── setup.ts
├── types/
│   ├── activity.ts
│   ├── auth.ts
│   ├── board.ts
│   ├── boardMember.ts
│   ├── column.ts
│   └── task.ts
├── App.css
├── App.tsx
├── index.css
└── main.tsx
```

Frontend tests are colocated with the production modules they verify. Shared test setup is maintained in `frontend/src/test/setup.ts`, and Vitest configuration is maintained in `frontend/vitest.config.ts`.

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
│   │   ├── BoardMembershipController.java
│   │   ├── HealthController.java
│   │   └── TaskController.java
│   ├── dto/
│   │   ├── ActivityEventResponse.java
│   │   ├── AddBoardMemberRequest.java
│   │   ├── AuthResponse.java
│   │   ├── BoardColumnResponse.java
│   │   ├── BoardMemberResponse.java
│   │   ├── BoardResponse.java
│   │   ├── CreateBoardColumnRequest.java
│   │   ├── CreateBoardRequest.java
│   │   ├── CreateTaskRequest.java
│   │   ├── LoginRequest.java
│   │   ├── MoveTaskRequest.java
│   │   ├── RegisterRequest.java
│   │   ├── TaskResponse.java
│   │   ├── UpdateBoardColumnRequest.java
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
│   │   ├── BoardMember.java
│   │   ├── Task.java
│   │   └── UserAccount.java
│   ├── repository/
│   │   ├── ActivityEventRepository.java
│   │   ├── BoardColumnRepository.java
│   │   ├── BoardMemberRepository.java
│   │   ├── BoardRepository.java
│   │   ├── TaskRepository.java
│   │   └── UserAccountRepository.java
│   └── service/
│       ├── ActivityEventBroadcaster.java
│       ├── ActivityEventService.java
│       ├── AuthService.java
│       ├── BoardAccessService.java
│       ├── BoardColumnService.java
│       ├── BoardMembershipChangedEvent.java
│       ├── BoardMembershipChangedListener.java
│       ├── BoardMembershipService.java
│       ├── BoardService.java
│       ├── CurrentUserService.java
│       ├── JwtService.java
│       └── TaskService.java
└── resources/
    ├── application.properties
    └── db/
        └── migration/
            ├── V1__initial_schema.sql
            ├── V2__add_board_ownership.sql
            ├── V3__rename_activity_owner_to_actor.sql
            └── V4__add_board_members.sql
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
│   ├── BoardMembershipControllerTest.java
│   ├── HealthControllerTest.java
│   └── TaskControllerTest.java
└── service/
    ├── ActivityEventBroadcasterTest.java
    ├── ActivityEventServiceTest.java
    ├── AuthServiceTest.java
    ├── BoardAccessServiceTest.java
    ├── BoardColumnServiceTest.java
    ├── BoardMembershipChangedListenerTest.java
    ├── BoardMembershipServiceTest.java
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

The frontend has typed REST API clients for authentication, boards, membership, columns, tasks, activity data, and authenticated requests. It also uses an authenticated WebSocket/STOMP client for participant-targeted real-time notifications.

The activity feed can run in WebSocket live mode, HTTP polling mode, or manual refresh mode to preserve the synchronization comparison implemented for the research experiment.

The backend keeps controllers, DTOs, errors, entities, repositories, services, security and WebSocket configuration, Flyway migrations, and tests separated by responsibility.

The frontend integration developed incrementally from basic board retrieval into authenticated full-stack collaboration. Current integration includes validated frontend sessions, owned and shared board lists, owner membership controls, column editing and deletion, complete task workflows, actor-attributed activity feeds, semantic operation feedback, and private real-time updates for authorized participants.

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

Current frontend board-membership addition flow:

```text
Board owner enters a registered account email
    |
    v
BoardMembersPanel validates and trims the email
    |
    v
Frontend sends POST /api/boards/{boardId}/members
    |
    v
BoardMembershipController validates the request
    |
    v
BoardMembershipService requires authoritative ownership
    |
    v
Registered account is resolved using the normalized email
    |
    v
Duplicate membership and owner-as-member conflicts are rejected
    |
    v
BoardMemberRepository saves the membership
    |
    v
BoardMembershipChangedEvent publishes MEMBER_ADDED
    |
    v
The affected account receives a targeted board-list notification
    |
    v
GET /api/boards returns the newly shared board
```

Current frontend board-membership removal flow:

```text
Board owner confirms member removal
    |
    v
Frontend sends DELETE /api/boards/{boardId}/members/{userAccountId}
    |
    v
BoardMembershipService requires authoritative ownership
    |
    v
BoardMemberRepository deletes the membership
    |
    v
BoardMembershipChangedEvent publishes MEMBER_REMOVED
    |
    v
The removed account receives a targeted board-list notification
    |
    v
Subsequent protected board requests fail with not-found behavior
```

Membership administration remains owner-only. Approved members receive collaboration access but cannot list, add, or remove other members.

The backend revokes access immediately after membership removal. A known frontend issue remains because the removed account can retain a stale selected-board shell and board card until manual refresh.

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

Current frontend column-loading flow:

```text
Authorized owner or member selects a board
    |
    v
React BoardDetail loads columns
    |
    v
Frontend sends GET /api/boards/{boardId}/columns
    |
    v
BoardAccessService verifies owner-or-member access
    |
    v
Backend returns columns ordered by position
    |
    v
React displays columns in the selected board view
```

Current frontend column-creation flow:

```text
Authorized owner or member submits the column form
    |
    v
CreateColumnForm validates the name and position
    |
    v
Frontend sends POST /api/boards/{boardId}/columns
    |
    v
BoardAccessService verifies owner-or-member access
    |
    v
BoardColumnService saves the column
    |
    v
ActivityEventService records COLUMN_CREATED with the current actor
    |
    v
Authorized participants receive the real-time event
```

Current frontend column-update flow:

```text
Authorized owner or member edits the column name or position
    |
    v
Frontend sends PATCH /api/columns/{columnId}
    |
    v
BoardAccessService verifies access through the parent board
    |
    v
BoardColumnService compares the previous and updated values
    |
    v
ActivityEventService records COLUMN_UPDATED
    |
    v
The activity message describes name changes, position changes, or both
    |
    v
Authorized participants refresh column and activity state
```

Current frontend column-deletion flow:

```text
Authorized owner or member confirms destructive deletion
    |
    v
Frontend sends DELETE /api/columns/{columnId}
    |
    v
BoardAccessService verifies access through the parent board
    |
    v
ActivityEventService records COLUMN_DELETED before removal
    |
    v
BoardColumnService explicitly deletes contained tasks
    |
    v
BoardColumnService deletes the column
    |
    v
Authorized participants refresh column and activity state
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

Current frontend task-movement flow:

```text
Authorized owner or member moves a task
    |
    |-- Option A: drag the task card into another column
    |
    |-- Option B: choose a target column from the Move to dropdown
    |
    v
ColumnTasks calculates the next position in the target column
    |
    v
Frontend sends PATCH /api/tasks/{taskId}/move
    |
    v
TaskService verifies access to the task and target column
    |
    v
Backend updates the task column and position
    |
    v
ActivityEventService records TASK_MOVED with the current actor
    |
    v
The board-level movement callback refreshes task state
    |
    v
The application-level notification reports the destination column
```

Drag-and-drop and dropdown movement use the same backend API, destination callback, and global success-notification path. This prevents feedback from appearing in different columns depending on which interaction initiated the move.

The moved task is currently placed at the bottom of the target column by sending the next available task position.

Viewport auto-scroll is supported while dragging tasks. When the pointer moves near the top or bottom edge of the viewport, the page scrolls so off-screen columns can be reached. Auto-scroll stops when the drag operation ends, is cancelled, or the task is dropped.

Full same-column task reordering is not implemented because the backend updates the moved task position but does not rebalance every other task position in the same column.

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
Authorized owner or member opens a board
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
An authorized participant changes board data
    |
    v
Spring Boot records an actor-attributed activity event
    |
    v
ActivityEventBroadcaster resolves the authorized participants
    |
    v
The event is sent through targeted private user destinations
    |
    v
Authorized browser sessions receive the event
    |
    v
React updates the activity feed and refreshes board state through protected REST requests
```

The selected-board WebSocket implementation delivers relevant activity to authenticated board participants. The activity feed updates immediately, while protected REST requests refresh authoritative board, column, and task state.

The activity actor can be the board owner or an approved member. Unrelated accounts do not receive the event.

Current frontend board-list real-time refresh flow:

```text
Authenticated account opens the board list
    |
    v
React BoardList connects to /ws with the stored JWT
    |
    v
BoardList subscribes to /user/queue/activity
    |
    v
A board operation or membership change occurs
    |
    v
Backend publishes a targeted account-specific notification
    |
    v
BoardList receives one of the relevant notifications
    |
    |-- BOARD_CREATED
    |-- BOARD_UPDATED
    |-- BOARD_DELETED
    |-- MEMBER_ADDED
    |-- MEMBER_REMOVED
    |
    v
BoardList reloads owned and shared boards through protected GET /api/boards
```

`BOARD_DELETED` can also remove the deleted board directly from frontend state using the event board ID because the activity event is recorded before deletion.

`MEMBER_ADDED` and `MEMBER_REMOVED` target the affected account so its board list can reflect newly granted or revoked access. These membership-change notifications are not yet persisted as activity-history events.

The backend revokes a removed member's access immediately. Automatic cleanup of the removed account's selected-board shell and board card remains a known frontend issue.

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

Owned and shared boards, JWT-protected APIs, authoritative board ownership, owner-managed membership, owner-or-member collaboration access, actor-attributed activity history, and participant-targeted private WebSocket delivery are implemented.

Current architectural follow-up work includes automatic selected-board cleanup after membership revocation, persisted membership activity-history events, additional feature development, and final UI polish.

# Security and Access-Control Architecture

The backend implements stateless Spring Security authentication, JWT-protected REST APIs, authoritative board ownership, shared-board membership, owner-or-member collaboration access, and authenticated WebSocket/STOMP connections.

Implemented security and access-control features:

- `spring-boot-starter-security`
- JJWT token generation and validation
- BCrypt password hashing
- stateless Spring Security filter chain
- persisted `UserAccount` entity
- persisted `BoardMember` entity
- `UserAccountRepository`
- `BoardMemberRepository`
- `AuthController`
- `BoardMembershipController`
- `AuthService`
- `JwtService`
- `CurrentUserService`
- `BoardAccessService`
- `BoardMembershipService`
- `JwtAuthenticationFilter`
- public registration and login endpoints
- JWT bearer-token generation after successful registration or login
- JWT-protected board, membership, column, task, and activity APIs
- authenticated-account resolution through the Spring Security context
- mandatory board ownership through `boards.owner_id`
- additional collaboration access through `board_members`
- mandatory activity actor attribution through `activity_events.actor_id`

- owner-only authorization for board editing, deletion, and membership administration
- owner-or-member authorization for columns, tasks, and board-specific activity
- not-found behavior for missing or inaccessible resources
- duplicate-membership prevention
- prevention of adding the authoritative owner as a member
- `WebSocketAuthenticationInterceptor`
- JWT validation for STOMP `CONNECT` frames
- authenticated WebSocket principals
- participant-targeted delivery through private `/user/queue/...` destinations
- structured HTTP 401 responses for authentication failures
- structured HTTP 409 responses for registration and membership conflicts
- automated authentication, security, membership, authorization, and WebSocket tests

Current authentication endpoints:

```text
POST /api/auth/register
POST /api/auth/login
```

Current security scope:

```text
Registration and login endpoints are public.
Board, membership, column, task, and activity APIs require a valid JWT.
The frontend persists and validates the authenticated session.
Malformed, expired, and backend-rejected sessions are cleared.
Login and logout state synchronizes across browser tabs.
Protected REST clients send Authorization: Bearer <token>.
The STOMP client sends the JWT in the CONNECT headers.
New boards are assigned to the authenticated creator.
Board lists include boards owned by or shared with the authenticated account.
Board editing, deletion, and membership administration remain owner-only.
Column, task, and board-specific activity access allow the owner or an approved member.
Activity events identify the account that performed each operation.
Missing and inaccessible resources use the same not-found behavior.
Real-time notifications are targeted to relevant authenticated participants.
Unrelated accounts remain isolated.
```

Current security flow:

```text
User registers or logs in
    |
    v
Backend returns a signed JWT
    |
    v
Frontend stores and validates the authenticated session
    |
    | Authorization: Bearer <token>
    v
JwtAuthenticationFilter validates protected REST requests
    |
    v
CurrentUserService resolves the authenticated UserAccount
    |
    v
BoardAccessService applies the required authorization rule
    |
    |-- requireOwnedBoard for administrative operations
    |
    |-- requireAccessibleBoard for collaborative operations
    v
Service layer performs the authorized operation
    |
    v
ActivityEventService records the authenticated account as actor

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
ActivityEventBroadcaster sends targeted private notifications
```

Registration, login, frontend session handling, board ownership, board membership, owner-or-member authorization, actor attribution, and participant-targeted real-time delivery are implemented.

Three-account acceptance testing distinguishes the authoritative owner, an approved member, and an unrelated account. Owners and approved members can collaborate on shared content, while unrelated accounts remain isolated from REST data, activity history, and WebSocket events.

The backend revokes a removed member's access immediately. Automatic frontend cleanup of the removed account's stale selected-board state remains follow-up work.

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

- `HealthController`
- `AuthController`
- `BoardController`
- `BoardMembershipController`
- `BoardColumnController`
- `TaskController`
- `ActivityEventController`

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

- `RegisterRequest`
- `LoginRequest`
- `CreateBoardRequest`
- `UpdateBoardRequest`
- `AddBoardMemberRequest`
- `CreateBoardColumnRequest`
- `UpdateBoardColumnRequest`
- `CreateTaskRequest`
- `UpdateTaskRequest`
- `MoveTaskRequest`

Current response DTOs:

- `AuthResponse`
- `UserAccountResponse`
- `BoardResponse`
- `BoardMemberResponse`
- `BoardColumnResponse`
- `TaskResponse`
- `ActivityEventResponse`

This prevents database entities from being exposed directly through the public API.

This design gives more control over:

- response shape
- validation rules
- future API changes
- separation between persistence model and API contract

---

## Service Layer

The service layer contains business logic.

Current services and application event components:

- `AuthService`
- `JwtService`
- `CurrentUserService`
- `BoardAccessService`
- `BoardService`
- `BoardMembershipService`
- `BoardColumnService`
- `TaskService`
- `ActivityEventService`
- `ActivityEventBroadcaster`
- `BoardMembershipChangedEvent`
- `BoardMembershipChangedListener`

Service responsibilities include:

- registering users and authenticating login credentials
- generating and validating JWT bearer tokens
- resolving the authenticated `UserAccount`
- listing boards owned by or shared with the authenticated account
- assigning the authenticated account as the owner of new boards
- requiring ownership for board editing and deletion
- requiring ownership for membership listing, addition, and removal
- normalizing member email addresses before account lookup
- rejecting the owner as an additional member
- rejecting duplicate membership records
- allowing owners and approved members to collaborate on columns and tasks
- deleting boards and their child columns and tasks safely
- explicitly deleting contained tasks during column deletion
- verifying access to both the task and target column during task movement
- recording activity events with the authenticated account as actor
- returning activity available through owned and shared boards
- verifying owner-or-member access before returning board-specific activity
- resolving authorized participants for targeted WebSocket delivery
- publishing targeted membership-change notifications
- coordinating repository operations

The service layer centralizes ownership rules, membership rules, collaborative authorization, activity attribution, and event-delivery behavior.

For example:

```text
BoardService resolves the current account
    -> creates a board owned by that account
    -> ActivityEventService records BOARD_CREATED with that account as actor

BoardService updates or deletes a board
    -> BoardAccessService requires authoritative ownership
    -> ActivityEventService records the operation with the current actor

BoardMembershipService adds or removes a member
    -> BoardAccessService requires authoritative ownership
    -> BoardMemberRepository updates the membership relationship
    -> BoardMembershipChangedEvent targets the affected account

BoardColumnService reads or mutates a column
    -> BoardAccessService verifies owner-or-member access
    -> ActivityEventService records the operation with the current actor

TaskService reads or mutates a task
    -> access is verified through task -> column -> accessible board

TaskService moves a task
    -> current task board must be accessible
    -> target column board must be accessible
    -> ActivityEventService records TASK_MOVED with the current actor

ActivityEventService records an event
    -> authenticated account becomes the event actor
    -> event is persisted

    -> ActivityEventBroadcaster resolves authorized participants
    -> targeted private user destinations receive the notification
```

---

## Repository Layer

The repository layer handles database access through Spring Data JPA.

Current repositories:

- `UserAccountRepository`
- `BoardRepository`
- `BoardMemberRepository`
- `BoardColumnRepository`
- `TaskRepository`
- `ActivityEventRepository`

Repositories provide operations such as:

- finding user accounts by normalized email
- saving domain entities
- retrieving boards owned by the authenticated account
- retrieving memberships associated with an account
- checking whether an account belongs to a board
- listing a board's additional members
- retrieving ordered columns and tasks after service-layer authorization
- retrieving actor-attributed activity for accessible boards
- checking authoritative board ownership

Representative repository methods include:

```text
BoardRepository
    findByOwnerIdOrderByCreatedAtDesc(Long ownerId)
    findByIdAndOwnerId(Long boardId, Long ownerId)
    existsByIdAndOwnerId(Long boardId, Long ownerId)

BoardMemberRepository
    existsByBoardIdAndUserAccountId(
        Long boardId,
        Long userAccountId
    )

    findByBoardIdAndUserAccountId(
        Long boardId,
        Long userAccountId
    )

    findByBoardIdOrderByCreatedAtAsc(Long boardId)

    findByUserAccountIdOrderByCreatedAtDesc(
        Long userAccountId
    )
```

`BoardAccessService` centralizes the decision between authoritative ownership and additional membership access.

Administrative operations require an owned board. Collaborative column, task, and board-specific activity operations accept either the owner or an approved member.

Missing and inaccessible resources use the same not-found behavior to prevent resource-existence disclosure.

---

## Model / Entity Layer

The model layer contains JPA entities that map to PostgreSQL tables.

Current entities:

- `UserAccount`
- `Board`
- `BoardMember`
- `BoardColumn`
- `Task`
- `ActivityEvent`

Current core relationships:

```text
UserAccount owner
    |
    | owns
    v
Board
    |
    | grants additional access through
    v
BoardMember
    |
    v
UserAccount member

Board
    |
    | one-to-many
    v
BoardColumn
    |
    | one-to-many
    v
Task

UserAccount actor
    |
    | performs
    v
ActivityEvent
```

Each board has one mandatory authoritative owner through `boards.owner_id`.

Additional collaboration access is represented through unique `board_members` rows. Membership does not transfer ownership or grant board-administration rights.

Columns and tasks inherit their access boundary through:

```text
Task -> BoardColumn -> Board -> owner-or-member authorization
```

Activity events store one mandatory actor through `activity_events.actor_id`. They also retain scalar `board_id`, `column_id`, and `task_id` values so historical context survives related resource deletion.

---

# Database Architecture

The database currently contains these domain tables:

- `user_accounts`
- `boards`
- `board_members`
- `board_columns`
- `tasks`
- `activity_events`

Flyway also maintains:

- `flyway_schema_history`

`flyway_schema_history` records the applied schema versions.

## UserAccount

A user account stores the registered user's display name, normalized unique email address, BCrypt password hash, and timestamps.

A user account can:

- own multiple boards
- receive access to multiple shared boards through `board_members`
- perform multiple activity events as the recorded actor

## Board

A board is the top-level task container.

Each board has one mandatory authoritative owner through:

```text
boards.owner_id -> user_accounts.id
```

The board-owner foreign key and `NOT NULL` constraint prevent persisted ownerless boards.

Ownership remains separate from shared collaboration access.

Example:

```text
Engineering Workflow Board
```

## BoardMember

A board membership grants one additional registered account access to a shared board.

```text
board_members.board_id -> boards.id
board_members.user_account_id -> user_accounts.id
```

A unique constraint on `(board_id, user_account_id)` prevents duplicate memberships.

Both foreign keys use cascade deletion. Deleting a board removes its membership rows, and deleting an account removes that account's memberships.

The table does not store an ownership role. The authoritative owner remains represented only by `boards.owner_id`.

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

An activity event records an important operation performed in the system.

Each activity event has one mandatory actor through:

```text
activity_events.actor_id -> user_accounts.id
```

The actor can be the board owner or an approved member. Direct actor attribution preserves the identity of the account that performed the operation after a related board, column, or task is deleted.

Current persisted event types include:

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

`MEMBER_ADDED` and `MEMBER_REMOVED` currently act as targeted real-time membership-change notifications. They are not yet persisted as activity-history events.

Activity events provide a foundation for:

- actor-attributed activity history
- audit behavior
- participant-targeted WebSocket delivery
- protected REST synchronization
- synchronization research

## Flyway Schema Management

Flyway is responsible for controlled schema changes.

Current migration files:

```text
V1__initial_schema.sql
V2__add_board_ownership.sql
V3__rename_activity_owner_to_actor.sql
V4__add_board_members.sql
```

The existing non-empty development database was baselined at version `1`.

Version `2` added mandatory board ownership and the original activity-owner relationship. Version `3` renamed activity ownership to actor attribution. Version `4` added the shared-board membership table, its foreign keys, uniqueness constraint, cascade behavior, and member lookup index.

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

- public health checking
- public account registration and login
- authenticated owned-and-shared board listing
- authenticated board creation and lookup
- owner-only board editing and deletion
- owner-only membership listing, addition, and removal
- owner-or-member column listing and creation
- owner-or-member column editing, reordering, and deletion
- owner-or-member task listing, creation, editing, movement, and deletion
- authenticated global activity retrieval
- owner-or-member board-specific activity retrieval

Missing and inaccessible resources use the same not-found behavior. This prevents unrelated accounts from discovering whether another account's resource ID exists.

Detailed API documentation is available in:

```text
docs/api.md
```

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

```text
Client sends PATCH /api/tasks/{taskId}/move
    |
    v
TaskController validates the movement request
    |
    v
TaskService loads the current task and target column
    |
    v
BoardAccessService verifies collaboration access
    |
    |-- current task board must be accessible
    |
    |-- target column board must be accessible
    v
TaskService updates the task column and position
    |
    v
TaskRepository saves the moved task
    |
    v
ActivityEventService records TASK_MOVED with the current actor
    |
    v
ActivityEventBroadcaster notifies authorized participants
    |
    v
API returns the updated TaskResponse
```

This movement flow supports both the `Move to` dropdown fallback and drag-and-drop task movement.

Both frontend interactions use the same destination callback and application-level success-notification path. The task is currently placed at the next available position in the destination column.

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

Activity events are recorded when important operations occur.

Example flow for task creation:

```text
Client sends POST /api/columns/{columnId}/tasks
    |
    v
TaskController validates the request
    |
    v
TaskService verifies access through the parent board
    |
    v
TaskRepository saves the new task
    |
    v
ActivityEventService resolves the authenticated account
    |
    v
ActivityEventService records TASK_CREATED with that account as actor
    |
    v
ActivityEventRepository persists the activity event
    |
    v
ActivityEventBroadcaster resolves authorized board participants
    |
    v
Targeted private user destinations receive the notification
    |
    v
API returns TaskResponse
```

This event-driven foundation supports authenticated, participant-targeted WebSocket delivery.

Activity events are persisted with a mandatory actor and delivered through private user destinations to authorized participants of the affected board. Unrelated accounts do not receive the event.

Membership addition and removal use separate targeted application events for board-list synchronization. Those membership changes are not yet persisted in board activity history.

---

# WebSocket Architecture

The backend implements authenticated WebSocket/STOMP communication with participant-targeted private delivery.

The frontend connects through:

```text
/ws
```

The frontend sends the persisted JWT in the STOMP `CONNECT` headers:

```http
Authorization: Bearer <token>
```

`WebSocketAuthenticationInterceptor` processes inbound STOMP `CONNECT` frames. The interceptor:

1. requires a bearer token
2. extracts the account email from the JWT
3. loads the matching `UserAccount`
4. validates the token against that account
5. establishes the account email as the authenticated WebSocket principal
6. rejects missing, blank, malformed, invalid, or unknown-user tokens

Current authenticated real-time flow:

```text
Authorized owner or member changes board data
    |
    v
JWT-protected REST API validates the request
    |
    v
BoardAccessService verifies the required access level
    |
    v
Service layer updates PostgreSQL
    |
    v
ActivityEventService records the authenticated account as actor
    |
    v
ActivityEventBroadcaster resolves authorized participants
    |
    v
SimpMessagingTemplate.convertAndSendToUser(...)
    |
    +--> /user/queue/activity
    |
    +--> /user/queue/boards/{boardId}/activity
    |
    v
Relevant authenticated participant sessions receive the event
```

The account-specific queue supports board-list synchronization:

```text
/user/queue/activity
```

It carries relevant board events and targeted membership-change notifications.

The board-specific queue supports selected-board activity:

```text
/user/queue/boards/{boardId}/activity
```

Multiple browser tabs authenticated as the same account receive relevant updates. Approved members receive events for shared boards. Unrelated accounts do not receive those board events.

Membership addition and removal use targeted global notifications for the affected account. Backend access is revoked immediately after removal.

REST remains the source of persisted state. WebSocket events trigger immediate frontend updates or protected REST reloads.

---

# Testing Architecture

The complete backend test suite currently passes:

```text
Tests run: 136
Failures: 0
Errors: 0
Skipped: 0
BUILD SUCCESS
```

The backend suite runs against the Flyway-managed PostgreSQL database. Hibernate validates that the JPA entities match the schema produced by migrations `V1` through `V4`.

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

Current controller tests include:

- `HealthControllerTest`
- `AuthControllerTest`
- `BoardControllerTest`
- `BoardMembershipControllerTest`
- `BoardColumnControllerTest`
- `TaskControllerTest`
- `ActivityEventControllerTest`

Controller tests verify:

- expected HTTP status codes
- structured API responses
- request validation
- registration and login behavior
- board and membership administration
- owner-or-member column, task, and activity behavior
- structured not-found and conflict responses
- unrelated-account isolation

## Service Tests

Current service tests include:

- `AuthServiceTest`
- `CurrentUserServiceTest`
- `BoardAccessServiceTest`
- `BoardServiceTest`
- `BoardMembershipServiceTest`
- `BoardColumnServiceTest`
- `TaskServiceTest`
- `ActivityEventServiceTest`
- `ActivityEventBroadcasterTest`
- `BoardMembershipChangedListenerTest`

Service tests verify:

- registration and login business logic
- authenticated-account resolution
- owned and shared board listing
- automatic board-owner assignment
- owner-only board editing and deletion
- owner-only membership administration
- member email normalization
- duplicate membership and owner-as-member conflicts
- owner-or-member column and task collaboration
- explicit child-task cleanup during column deletion
- task and target-column authorization during movement
- actor-attributed activity recording and retrieval
- activity denial for missing or inaccessible boards
- participant-targeted global and board-specific WebSocket delivery
- targeted membership addition and removal notifications
- not-found behavior for missing or inaccessible resources

## Frontend Verification

Frontend verification currently passes:

```text
Test Files:  7 passed
Tests:       32 passed
Lint:        0 warnings and 0 errors
Build:       successful
```

Frontend regression coverage includes:

- JWT expiration and stored-session cleanup
- authenticated request headers and HTTP 401 handling
- semantic operation-success events
- application-level notification replacement and dismissal
- inline validation and backend errors
- membership addition, correction, cancellation, and removal
- consistent dropdown and drag-and-drop movement routing

Separate backend and frontend GitHub Actions workflows are configured. Remote workflow execution has not yet been verified because the repository is not connected to GitHub.

Manual browser and acceptance testing has verified:

- successful login renders the authenticated application immediately without refresh
- persisted sessions survive page refresh while valid
- same-account browser tabs synchronize login, logout, and board activity
- owned boards remain isolated from unrelated accounts
- an owner can add a registered account as a board member
- an approved member receives the shared board in the board list
- owners and approved members can collaborate on columns and tasks
- shared-member operations synchronize to authorized participants
- activity history identifies the account that performed each operation
- unrelated accounts remain isolated from board REST APIs, activity history, and WebSocket events
- column editing and deletion synchronize to authorized participants
- deleting a column explicitly deletes its contained tasks
- membership removal revokes backend access immediately
- real-time connection status remains operational during tested collaboration workflows
- no browser console errors occur during the tested multi-account workflows

Three-account acceptance testing distinguishes:

```text
Account A: authoritative board owner
Account B: approved board member
Account C: unrelated account
```

One frontend limitation remains after membership removal. The removed account can retain a stale board card and selected-board shell until manual refresh, even though the backend rejects subsequent access immediately.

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

## CI Architecture

The project contains separate GitHub Actions workflow configurations for the backend and frontend.

Workflow files:

```text
.github/workflows/backend-ci.yml
.github/workflows/frontend-ci.yml
```

The backend workflow is configured to:

- start a PostgreSQL service
- set up Java
- run the Maven backend test suite

The frontend workflow is configured to:

- set up Node.js
- install dependencies with `npm ci`
- run the Vitest regression suite
- run frontend lint checks
- run the TypeScript production build

The workflows will run on the configured GitHub events after the repository is connected to GitHub.

Remote workflow execution has not yet been verified because the repository currently has no GitHub remote.

---

## Current Development Approach

The project follows an incremental, verification-first development workflow.

The current approach is:

1. preserve newly discovered acceptance-test issues before implementing fixes
2. inspect the relevant implementation and documentation before editing
3. make one focused change at a time
4. inspect the resulting diff before running tests
5. run focused tests for the changed component
6. run broader backend or frontend verification when the focused checks pass
7. perform multi-account browser acceptance testing for collaborative behavior
8. verify unrelated-account isolation and real-time synchronization
9. update affected documentation only after implementation behavior is understood
10. inspect the complete Git diff before creating a commit checkpoint
11. commit only after the implementation, tests, acceptance behavior, and documentation agree

Frontend changes are verified with:

```text
npm test
npm run lint
npm run build
```

Backend changes are verified with the Maven test suite against the Flyway-managed PostgreSQL schema.

This workflow preserves discovered issues, separates editing from verification, and reduces the risk of committing incomplete or contradictory behavior.

---

# Current Status

Implemented:

## Backend and Persistence

- Spring Boot backend foundation
- PostgreSQL persistence
- environment-based datasource configuration
- Docker Compose PostgreSQL service on host port `5433`
- Flyway schema management
- version `1` initial-schema baseline
- version `2` board and original activity ownership migration
- version `3` activity-owner to activity-actor migration
- version `4` shared-board membership migration
- Hibernate schema validation
- mandatory authoritative ownership through `boards.owner_id`
- mandatory activity attribution through `activity_events.actor_id`
- shared-board collaboration through `board_members`
- membership foreign keys, uniqueness constraint, cascade behavior, and lookup index
- existing-board and existing-activity backfill
- structured API error responses
- configured backend GitHub Actions workflow

## Authentication and Authorization

- persisted user accounts
- BCrypt password hashing
- backend registration and login APIs
- frontend registration and login UI
- JWT bearer-token generation and validation
- stateless Spring Security configuration
- frontend JWT expiration validation and automatic session cleanup
- HTTP 401 cleanup for backend-rejected sessions
- JWT-protected board, membership, column, task, and activity APIs
- authenticated-account resolution through `CurrentUserService`
- owned and shared board lists
- automatic authoritative owner assignment during board creation
- owner-only board editing and deletion
- owner-only membership listing, addition, and removal
- owner-or-member board lookup and collaboration access
- owner-or-member column and task workflows
- owner-or-member board-specific activity access
- actor-attributed activity history
- duplicate membership and owner-as-member conflict prevention
- consistent not-found behavior for missing and inaccessible resources
- unrelated-account REST and activity isolation

## Board, Membership, Column, and Task Workflows

- board creation, owned-and-shared listing, lookup, editing, and deletion
- safe board deletion with child-task and column cleanup
- owner-managed member listing, addition, and removal
- registered-account lookup through normalized email
- real-time board-list synchronization after membership changes
- column creation, listing, editing, reordering, and deletion
- explicit task cleanup during column deletion
- detailed column name and position activity messages
- task creation, listing, editing, deletion, and movement
- dropdown task-movement fallback
- drag-and-drop task movement
- shared board-level task-movement feedback routing
- viewport auto-scroll while dragging
- board, column, and task activity events
- actor-attributed persisted activity history
- membership activity-history persistence identified as remaining work

## Real-Time Collaboration

- backend WebSocket/STOMP configuration
- JWT-authenticated STOMP `CONNECT` frames
- invalid WebSocket authentication rejection
- authenticated WebSocket principals
- participant-targeted `/user/queue/activity` delivery
- participant-targeted `/user/queue/boards/{boardId}/activity` delivery
- authorized-participant resolution for shared-board events
- targeted `MEMBER_ADDED` and `MEMBER_REMOVED` notifications
- same-account cross-tab real-time updates
- shared-member real-time collaboration
- unrelated-account WebSocket isolation
- real-time board-list refresh after board and membership changes
- real-time selected-board activity updates
- immediate `BOARD_DELETED` frontend handling
- immediate backend access revocation after membership removal
- stale selected-board frontend cleanup identified as remaining work
- connection states for `Live`, `Connecting`, `Offline`, and `Connection issue`
- reconnect handling
- duplicate-subscription prevention during reconnect
- Vite `globalThis` compatibility fix for `sockjs-client`

## Frontend

- React TypeScript application
- persisted and validated auth session in localStorage
- JWT expiration decoding and scheduled session cleanup
- HTTP 401 cleanup for backend-rejected sessions
- immediate session storage before authenticated WebSocket components render
- cross-tab login and logout synchronization
- shared `authenticatedFetch` utility
- typed API clients for authentication, boards, membership, columns, tasks, and activity
- owned and shared board display
- owner-only membership controls
- board, column, and task management
- column editing, reordering, and deletion
- drag-and-drop and dropdown task movement
- actor-attributed activity feed for authorized owners and members
- application-level semantic success notifications
- inline validation and backend-error feedback
- authenticated private WebSocket subscriptions
- optional HTTP polling comparison mode
- manual refresh baseline mode
- polling request count and last-checked metrics
- Vitest and React Testing Library regression suite

## Verification and Research

- 136 passing backend tests
- 32 passing frontend tests across seven test files
- frontend lint with zero warnings and errors
- successful frontend TypeScript production build
- configured backend and frontend GitHub Actions workflows
- remote CI execution not yet verified because the repository is not connected to GitHub
- three-account acceptance testing with an owner, approved member, and unrelated account
- verified owned and shared board listing
- verified owner-only membership administration
- verified owner-or-member column and task collaboration
- verified same-account and shared-member real-time updates
- verified unrelated-account REST and WebSocket isolation
- verified JWT expiration and frontend session cleanup
- verified semantic operation feedback
- completed synchronization research comparison
- final synchronization research report
- research screenshot evidence

## Remaining Architectural Work

Current architectural priorities include:

- automatically removing a revoked shared board from the affected account's board list
- automatically closing stale selected-board state after membership revocation
- persisting member addition and removal in board activity history
- adding regression coverage for revoked-board cleanup
- completing the remaining planned application features
- completing final UI and responsive-design polish
- creating final architecture diagrams and supporting technical evidence
- containerizing PostgreSQL, the Spring Boot backend, and the React frontend after application behavior is stable
- providing one-command full-stack startup for repository reviewers

Optional future production enhancements include:

- rotated refresh-token support
- richer board and task activity-change descriptions
- stronger concurrent-update conflict handling
- an external message broker for horizontal scaling
- public deployment
