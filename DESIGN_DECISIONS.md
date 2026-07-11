# Design Decisions

This document records the major engineering decisions made during the development of the Real-Time Collaborative Engineering Board.

The purpose of this document is to show not only what was built, but why specific technical choices were made.

## Decision 1: Full-Stack Browser-Based Application

A browser-based interface was chosen because it makes the system immediately understandable and easy to interact with.

Instead of requiring users to run a command-line tool, users can interact with the system visually through the browser.

## Decision 2: Java Spring Boot Backend

Java and Spring Boot were chosen for the backend because they support strong object-oriented design, layered architecture, REST APIs, database integration, validation, and testing.

This fits the software engineering focus of the project.

## Decision 3: React TypeScript Frontend

React with TypeScript was chosen for the frontend because it provides a structured way to build interactive user interfaces.

TypeScript adds static typing, which helps reduce mistakes as the frontend grows.

The frontend has been implemented with React, TypeScript, and Vite. It connects to the Spring Boot authentication, board, column, task, activity, and WebSocket APIs.

The frontend sends JWT bearer tokens with protected REST requests and STOMP connections, displays only boards owned by the authenticated user, supports board, column, and task workflows, provides owner-scoped activity history, and receives real-time events through authenticated private user queues.

Task movement supports both drag-and-drop and a dropdown fallback. HTTP polling and manual refresh modes remain available for synchronization research comparison.

## Decision 4: PostgreSQL With Flyway-Managed Schema Migrations

PostgreSQL was chosen because the project needs reliable persistent storage for users, owned boards, columns, tasks, and owner-scoped activity history.

A relational database allows the project to enforce mandatory ownership through foreign keys, support ordered board data, and use owner-aware queries.

Flyway was introduced to manage schema changes explicitly. The existing non-empty development database was baselined at version `1`, and version `2` added mandatory ownership to boards and activity events.

Hibernate now validates the migrated schema instead of modifying it automatically:

```properties
spring.jpa.hibernate.ddl-auto=validate
```

This decision makes schema evolution repeatable, reviewable, and safer than relying on `ddl-auto=update`.

## Decision 5: DTO-Based API Design

The backend uses request and response DTOs instead of exposing database entities directly through the API.

This keeps the internal database model separate from the public API contract.

Examples include:

- CreateBoardRequest
- UpdateBoardRequest
- BoardResponse
- CreateBoardColumnRequest
- BoardColumnResponse
- CreateTaskRequest
- UpdateTaskRequest
- MoveTaskRequest
- TaskResponse
- ActivityEventResponse

## Decision 6: Activity Event History

The system records important actions as activity events.

Current event types include:

- BOARD_CREATED
- BOARD_UPDATED
- BOARD_DELETED
- COLUMN_CREATED
- TASK_CREATED
- TASK_UPDATED
- TASK_MOVED
- TASK_DELETED

This makes the project more than a basic CRUD task board.

Activity events currently support:

- owner-scoped activity feeds;
- audit and history views;
- authenticated private WebSocket delivery;
- same-account cross-tab updates;
- cross-account event isolation;
- synchronization research.

Every activity event has a mandatory owner. Board, column, and task context remains stored as optional scalar IDs so historical activity survives related resource deletion.

## Decision 7: Authenticated WebSockets With Private User Destinations

WebSocket/STOMP communication was selected for low-latency notifications across browser sessions.

The backend exposes the WebSocket/SockJS endpoint:

```text
/ws
```

The frontend sends the persisted JWT in the STOMP `CONNECT` headers:

```http
Authorization: Bearer <token>
```

`WebSocketAuthenticationInterceptor` validates the token and establishes the user account email as the authenticated WebSocket principal.

Activity events are delivered through private user destinations:

```text
/user/queue/activity
/user/queue/boards/{boardId}/activity
```

`ActivityEventBroadcaster` uses `convertAndSendToUser(...)` with the event owner's normalized email. Multiple tabs authenticated as the same account receive live events, while different accounts remain isolated.

REST remains the source of persisted state. WebSocket messages provide owner-specific notifications that trigger immediate UI updates or protected REST reloads.

This design provides lower update latency than polling without weakening the REST API authorization boundary.

## Decision 8: Layered Backend Architecture

The backend is organized into clear layers:

- Controller layer
- DTO layer
- Service layer
- Repository layer
- Model/entity layer

This separation keeps the code easier to understand, test, and extend.

## Decision 9: Layered Automated and Runtime Testing

The backend test suite covers application startup, Spring Security, JWT filtering, STOMP authentication, controllers, services, ownership rules, and owner-specific broadcasting.

The completed ownership and authenticated WebSocket milestone passes:

```text
Tests run: 81
Failures: 0
Errors: 0
Skipped: 0
BUILD SUCCESS
```

Focused tests verify:

- REST bearer-token authentication;
- protected-route configuration;
- STOMP `CONNECT` authentication and rejection cases;
- current-user resolution;
- automatic board-owner assignment;
- owner-scoped boards, columns, tasks, and activity;
- target-column ownership during task movement;
- inaccessible-resource not-found behavior;
- owner-targeted global and board-specific WebSocket delivery.

Frontend verification also passes with zero lint warnings or errors and a successful production build.

Two-account browser testing verified user-specific board lists, same-account live updates, cross-account REST isolation, and cross-account WebSocket isolation.

## Decision 10: Step-by-Step Incremental Development

The project is built in small, meaningful increments.

Each major step is tested and committed separately.

This creates a clear development history and reduces the risk of large untested changes.

## Decision 11: Structured API Error Responses

The backend uses structured JSON error responses for not-found resources.

Instead of returning empty HTTP 404 responses, the API returns useful error information such as:

```json
{
  "status": 404,
  "error": "Not Found",
  "message": "Board not found with ID: 999",
  "path": "/api/boards/999",
  "timestamp": "2026-07-03T12:30:57.813144Z"
}
```

For owner-scoped resources, a missing resource and a resource owned by another account return the same not-found behavior. This avoids leaking resource existence across accounts.

This decision improves frontend integration because client applications can show clear error messages to users and developers.

The structured error response system currently uses:

- ApiErrorResponse
- ResourceNotFoundException
- GlobalExceptionHandler

This keeps error handling consistent across the REST API.

## Decision 12: Frontend-Backend REST Integration

The first frontend integration milestone uses REST API calls from the React frontend to the Spring Boot backend.

The frontend currently calls:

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

The frontend uses a shared `authenticatedFetch` utility for board, column, task, and activity requests. The utility reads the persisted auth session and sends:

```http
Authorization: Bearer <token>
```

The backend returns only boards and activity owned by the authenticated user. Board, column, and task mutations are also authorized through the owning board.

This allows the browser interface to manage real owner-scoped PostgreSQL data instead of mock data. It also preserves one trusted backend contract for normal form actions, drag-and-drop task movement, polling, manual refresh, and WebSocket-triggered reloads.

During browser-based task movement testing, the frontend exposed a backend issue in the task movement workflow.

When a task was moved through `PATCH /api/tasks/{taskId}/move`, the database update succeeded, but the API returned HTTP 500. After refreshing the browser, the task appeared in the target column, which showed that the persistence step had completed but the request failed later in the service flow.

The backend logs showed a Hibernate `LazyInitializationException` in `TaskService.moveTask`. The service was trying to access lazy-loaded `BoardColumn` data, such as column names, while recording the `TASK_MOVED` activity event.

The fix was to make the task creation and task movement service methods transactional using `@Transactional`. This keeps the persistence context available during the full service operation, allowing related column data to be accessed safely while the task is saved and the activity event is recorded.

This decision improved reliability of the task movement workflow and showed why frontend integration testing is important: it revealed a backend issue that was not visible during earlier isolated backend work.

## Decision 13: Authenticated Frontend WebSocket Activity Updates

After implementing REST-based activity history, the frontend was connected to the authenticated WebSocket/STOMP system.

The frontend connects to:

```text
/ws
```

Before activation, the client reads the persisted authentication session and sends the JWT in the STOMP `CONNECT` headers.

The frontend subscribes to:

```text
/user/queue/activity
/user/queue/boards/{boardId}/activity
```

The first destination supports owner-specific board-list refresh. The second supports the selected board's activity feed and board-state refresh behavior.

Events such as board changes, task creation, task editing, task movement, and task deletion appear in another tab authenticated as the same account without requiring a manual refresh. Sessions authenticated as another account do not receive those events.

WebSocket events update the activity feed and trigger protected REST reloads. This keeps persisted state authoritative while avoiding unnecessary client-side state-reconciliation complexity.

During implementation, the frontend hit a browser runtime issue from `sockjs-client`:

```text
Uncaught ReferenceError: global is not defined
```

The issue happened because `sockjs-client` expected a Node-style `global` variable, while the browser/Vite environment uses `globalThis`.

The fix was added in `frontend/vite.config.ts`:

```ts
define: {
  global: 'globalThis',
}
```

After this fix, the frontend rendered normally again, the WebSocket connection badge showed `connected`, and activity events were received instantly across browser tabs.

The first real-time implementation was later improved to handle connection status more clearly. The frontend now distinguishes between live, reconnecting, offline, and error states. Unexpected WebSocket closes are treated as reconnecting states, while intentional component cleanup is treated as disconnected behavior.

The WebSocket subscription logic unsubscribes any previous user-destination subscription before creating a new one after reconnecting. This reduces the risk of duplicate subscriptions after reconnect attempts.

A later authenticated-STOMP integration exposed a second blank-screen race. React could render authenticated board components before the auth-session synchronization effect had written the JWT to localStorage. The WebSocket client then failed because no persisted session was available.

The fix writes the authenticated session to localStorage immediately inside `handleAuthenticated(...)` before setting authenticated React state. Browser retesting confirmed that login now renders the full application immediately without requiring a manual refresh.

These improvements make the real-time layer more reliable while preserving manual-refresh and polling comparison modes.

After the real-time connection resilience milestone, optional HTTP polling and manual refresh modes were added to the activity feed for research comparison. WebSocket mode remains the default product behavior. Polling mode checks board activity every 5 seconds and displays polling request count and last-checked time. Manual refresh mode disables automatic synchronization and requires the user to click a refresh button to reload persisted activity through REST.

This makes the synchronization comparison more observable. Manual refresh provides the baseline behavior, polling shows periodic HTTP checks, and WebSocket shows backend-pushed real-time events. Polling can sometimes appear almost instant if a polling request happens shortly after a user action, but the request counter and last-checked timestamp show that updates are tied to periodic HTTP checks rather than backend-pushed events.

This decision keeps the project moving toward real-time collaboration while still preserving REST APIs as the reliable source for persisted board state.

## Decision 14: Drag-and-Drop Task Movement With Dropdown Fallback

Drag-and-drop task movement was added to improve the board interaction experience. Users can now drag a task card into another column instead of only using the existing `Move to` dropdown.

The existing dropdown movement path was intentionally kept as a fallback. This provides a reliable non-drag movement option and helps preserve accessibility and usability for cases where drag-and-drop is inconvenient.

The drag-and-drop implementation reuses the existing backend task movement API:

```text
PATCH /api/tasks/{taskId}/move
```

This avoids adding a second backend movement path. Both drag-and-drop movement and dropdown movement use the same task movement contract, activity-event recording, and WebSocket update flow.

The first drag-and-drop implementation moves a task to the bottom of the target column by calculating the next available task position. Full same-column task reordering was intentionally not implemented yet because the backend currently updates the moved task position but does not rebalance positions for all other tasks in the column.

Viewport auto-scroll was added after the first drag-and-drop implementation. When a task is dragged near the top or bottom edge of the viewport, the page scrolls so users can reach columns that are off-screen. Auto-scroll stops when the drag operation ends, is cancelled, or the task is dropped.

This decision improves the frontend interaction while keeping the backend contract stable and preserving the existing dropdown fallback.

## Decision 15: Task Update and Delete APIs With Activity Events

Task update and delete APIs were added to make the task workflow more complete before building the React frontend editing and deletion UI.

The backend now supports:

```text
PATCH /api/tasks/{taskId}
DELETE /api/tasks/{taskId}
```

Task updates record a `TASK_UPDATED` activity event. Task deletion records a `TASK_DELETED` activity event before the task is deleted.

Recording the delete event before deletion is intentional because the service still needs access to task, column, and board information for the activity message.

This keeps task editing and deletion consistent with the existing event-driven design. Task creation, task movement, task updates, and task deletion all produce activity events that can be stored in PostgreSQL and broadcast through WebSocket subscriptions.

The backend API and tests were implemented first so the frontend could integrate against a stable contract. The React frontend now provides task editing and deletion controls directly on task cards. Task editing uses an inline edit form, while task deletion uses a browser confirmation step before calling the delete endpoint.

## Decision 16: Board Update and Delete APIs With Safe Child Cleanup

Board update and delete APIs were added to make board management more complete and to provide a stable backend contract for React frontend board editing and deletion controls.

The backend now supports:

```text
PATCH /api/boards/{id}
DELETE /api/boards/{id}
```

Board updates record a `BOARD_UPDATED` activity event. Board deletion records a `BOARD_DELETED` activity event before the board is deleted.

Recording the delete event before deletion is intentional because the service still needs access to the board ID and board name for the activity message.

Board deletion is handled carefully because board columns reference boards, and tasks reference board columns. Instead of directly deleting the board and risking database constraint issues, the service manually deletes child tasks, then child columns, and then the board.

This keeps board deletion explicit, testable, and consistent with the existing event-driven design. Existing activity events remain stored because activity events keep ID values instead of JPA entity relationships.

---

## Decision 17: Stateless JWT Security and Owner-Scoped Access Control

Spring Security and JJWT provide stateless authentication for the REST API.

The backend includes:

```text
spring-boot-starter-security
JJWT token generation and validation
BCrypt password hashing
stateless SecurityFilterChain
JwtAuthenticationFilter
CurrentUserService
```

Public routes are limited to the health endpoint, registration, login, CORS preflight requests, and the initial WebSocket transport endpoint.

Board, column, task, and activity routes require a valid JWT bearer token:

```http
Authorization: Bearer <token>
```

`JwtAuthenticationFilter` validates the token and establishes the authenticated Spring Security principal. `CurrentUserService` then resolves the corresponding persisted `UserAccount`.

The authorization model is owner-scoped:

```text
Board
    -> board ID + authenticated owner ID

Column
    -> column -> board -> authenticated owner

Task
    -> task -> column -> board -> authenticated owner

ActivityEvent
    -> mandatory event owner
```

Missing resources and resources owned by another account use the same not-found behavior. This prevents one account from discovering whether another account's numeric resource ID exists.

Controller tests that focus only on controller behavior may disable security filters with `@AutoConfigureMockMvc(addFilters = false)`. Active security behavior is tested separately through `SecurityConfigTest`, `JwtAuthenticationFilterTest`, service ownership tests, and WebSocket authentication tests.

This design provides meaningful security and resource isolation without introducing unnecessary organization-level or enterprise identity infrastructure.

## Decision 18: Real-Time Board List Refresh

After board editing and deletion were added to the React frontend, browser testing showed that board creation and board updates appeared correctly in another browser tab, but board deletion could leave stale board data visible until a manual refresh.

The root cause was event timing. The backend records the owner-scoped `BOARD_DELETED` activity event before deleting the board and its child data. This is intentional because the activity message still needs access to the owner, board ID, and board name.

For `BOARD_CREATED` and `BOARD_UPDATED`, the frontend can safely reload the board list through:

```text
GET /api/boards
```

For `BOARD_DELETED`, the frontend removes the board immediately from local board-list state using:

```text
event.boardId
```

This avoids showing stale board data in another tab authenticated as the same account if the delete event arrives before the board deletion is fully reflected in the protected board-list response. Sessions authenticated as a different account do not receive the deletion event.

The final board-list real-time behavior is:

```text
BOARD_CREATED -> reload board list through REST
BOARD_UPDATED -> reload board list through REST
BOARD_DELETED -> remove board immediately using event.boardId
```

This keeps protected REST requests as the source of persisted state while private WebSocket user destinations make same-account cross-tab updates immediate.

## Decision 19: Backend Register/Login Authentication

Backend register/login authentication was added as the next step after the Spring Security and JWT foundation.

The backend now supports:

```text
POST /api/auth/register
POST /api/auth/login
```

The authentication design intentionally stays practical and middle-high in scope.

Users register with:

```text
displayName
email
password
```

Email was chosen as the login identity because it is familiar, easy to validate, and suitable for a portfolio-level collaborative board.

The persistence entity is named `UserAccount` instead of `User`. This avoids confusion with Spring Security's own user classes and avoids possible ambiguity with database naming.

Passwords are hashed with BCrypt before being stored. Plain-text passwords are never persisted and are never returned by API responses.

Successful registration and login return an `AuthResponse` containing:

```text
JWT bearer token
token type
safe user account response
```

The safe user response intentionally excludes the password hash.

The backend also now returns structured authentication-related errors:

```text
401 Unauthorized -> invalid login credentials
409 Conflict -> duplicate registration email
```

The login failure message is intentionally generic:

```text
Invalid email or password
```

This avoids revealing whether the email address or password was incorrect.

Registration and login remain public. Board, column, task, and activity routes now require valid JWT authentication.

The completed access-control behavior includes:

```text
JWT token handling for protected REST requests
User-specific board lists
Automatic owner assignment during board creation
Owner-scoped board lookup, editing, and deletion
Owner-scoped column listing and creation
Owner-scoped task listing, creation, editing, movement, and deletion
Owner-scoped global and board-specific activity history
Authenticated private WebSocket delivery
Cross-account REST and WebSocket isolation
```

Board ownership is stored directly through `boards.owner_id`. Activity ownership is stored directly through `activity_events.owner_id`.

The next authentication and authorization milestone is board membership. Approved members will gain shared-board access while membership management remains restricted to the board owner.

## Decision 20: Frontend Authentication and Protected API Integration

Frontend registration and login were integrated with the backend authentication API.

The frontend uses:

```text
POST /api/auth/register
POST /api/auth/login
```

The authentication UI is implemented in:

```text
frontend/src/features/auth/AuthPanel.tsx
```

The typed authentication API client is implemented in:

```text
frontend/src/api/auth.ts
```

The shared protected-request utility is implemented in:

```text
frontend/src/api/authenticatedFetch.ts
```

Authentication types are implemented in:

```text
frontend/src/types/auth.ts
```

The frontend persists the authenticated session in `localStorage`. Protected board, column, task, and activity requests read that session and send:

```http
Authorization: Bearer <token>
```

Login and logout changes synchronize across tabs through the browser `storage` event.

The final session behavior is:

```text
Register successfully
    -> session is stored
    -> authenticated application renders

Login successfully
    -> session is stored before authenticated components render
    -> protected REST and WebSocket clients can immediately read the JWT

Login or logout in one tab
    -> other tabs update automatically

Refresh the page
    -> session is restored from localStorage
```

An authenticated-STOMP race was discovered during browser testing. React could render board and WebSocket components before the normal synchronization effect had written the successful login session to localStorage. The WebSocket client then failed because no persisted JWT was available, producing a blank page until manual refresh.

The fix writes the session to localStorage immediately inside `handleAuthenticated(...)` before setting authenticated React state.

Manual browser testing verified:

```text
Registration works
Login works
Invalid login shows the backend error message
Duplicate registration shows the backend error message
Logout works
Refresh preserves the authenticated session
Cross-tab login and logout synchronization works
Login renders the application immediately without manual refresh
Protected board, column, task, and activity workflows work
Real-time status becomes Live
No browser console errors occur
```

The frontend authentication milestone now includes protected REST integration, authenticated STOMP integration, user-specific board display, owner-scoped activity, and cross-account isolation.

Board membership and shared-board access remain the next authentication and authorization milestone.

## Decision 21: Flyway-Managed Schema Evolution

Flyway was selected to replace automatic Hibernate schema mutation.

The maintained migration files are:

```text
backend/src/main/resources/db/migration/
├── V1__initial_schema.sql
└── V2__add_board_ownership.sql
```

The existing development database was already non-empty when Flyway was introduced. The schema was therefore baselined at version `1`, after which version `2` added mandatory ownership.

Version `2`:

```text
added boards.owner_id
added activity_events.owner_id
backfilled 3 existing boards
backfilled 219 existing activity events
made both owner columns NOT NULL
added ownership foreign keys
added ownership indexes
verified 0 ownerless boards
verified 0 ownerless activity events
```

Hibernate now validates the Flyway-managed schema:

```properties
spring.jpa.hibernate.ddl-auto=validate
```

This decision provides repeatable migrations, protects existing development data, and makes schema history explicit.

A local pre-migration backup was created before the first controlled migration:

```text
/tmp/taskboard-before-board-ownership.sql
```

The backup is migration evidence rather than a version-controlled project artifact.


Edit 18 — Add the ownership-model decision after Decision 21

Add this immediately after Decision 21:
## Decision 22: Mandatory Board and Activity Ownership

Every board has one mandatory owner:

```text
boards.owner_id -> user_accounts.id
```

Every activity event also has one mandatory owner:

```text
activity_events.owner_id -> user_accounts.id
```

Board ownership is assigned from the authenticated backend context. Clients cannot select an arbitrary owner during board creation.

Columns and tasks inherit their authorization boundary through:

```text
Task
    -> BoardColumn
    -> Board
    -> UserAccount owner
```

Activity events store ownership directly rather than relying only on the related board. Direct ownership preserves owner-scoped historical activity after a board or task is deleted.

Protected repository and service operations use both the resource identifier and authenticated owner identifier.

The authorization behavior intentionally treats these cases identically:

```text
Resource does not exist
Resource belongs to another account
    -> 404 Not Found
```

This prevents resource-existence disclosure across accounts.

The current access model is owner-only. The next data-model milestone is board membership, which will extend access to approved members without replacing the authoritative board owner.

## Decision 23: Owner-Specific WebSocket Delivery

Shared `/topic/...` activity broadcasting was replaced with authenticated user-specific delivery.

The frontend sends the JWT in the STOMP `CONNECT` headers:

```http
Authorization: Bearer <token>
```

`WebSocketAuthenticationInterceptor`:

```text
reads the native Authorization header
validates the bearer token
loads the matching UserAccount
establishes the account email as the principal name
rejects missing, blank, malformed, invalid, expired, or unknown-user tokens
```

`ActivityEventBroadcaster` targets the event owner through:

```text
convertAndSendToUser(...)
```

Frontend subscriptions use:

```text
/user/queue/activity
/user/queue/boards/{boardId}/activity
```

This design preserves live updates across multiple tabs using the same account while preventing activity delivery across different accounts.

Runtime verification with two accounts confirmed:

```text
Same-account second tab receives live updates
Second-account events remain hidden from the original account
Original-account events remain hidden from the second account
Private boards remain isolated
Real-time status remains Live
No browser console errors occur
```

The complete backend suite passes:

```text
Tests run: 81
Failures: 0
Errors: 0
Skipped: 0
BUILD SUCCESS
```

The next real-time authorization milestone is board membership. Activity for a shared board will need to reach every authorized participant while membership management remains owner-controlled.
