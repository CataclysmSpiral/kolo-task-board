# Kolo Design Decisions

This document records the major engineering decisions made during the development of Kolo, a real-time collaborative task board.

The purpose of this document is to show not only what was built, but why specific technical choices were made. Earlier decisions preserve the project's implementation history, while later decisions document the final authenticated, searchable, containerized, and demonstration-ready system.

## Decision 1: Full-Stack Browser-Based Application

A browser-based interface was chosen because it makes the system immediately understandable and easy to interact with.

Instead of requiring users to run a command-line tool, users can interact with the system visually through the browser.

## Decision 2: Java Spring Boot Backend

Java and Spring Boot were chosen for the backend because they support strong object-oriented design, layered architecture, REST APIs, database integration, validation, and testing.

This fits the software engineering focus of the project.

## Decision 3: React TypeScript Frontend

React with TypeScript was chosen because it provides a structured foundation for interactive user interfaces and compile-time checking across frontend state, API contracts, and component properties.

The frontend is implemented with React, TypeScript, and Vite. It integrates with the Spring Boot authentication, board, membership, column, task, activity, and WebSocket APIs.

The frontend:

- provides the final Kolo Login and Registration experience
- sends JWT bearer tokens with protected REST requests and STOMP connections
- validates stored JWT expiration before restoring authenticated state
- clears malformed, expired, and backend-rejected sessions
- displays boards owned by or shared with the authenticated account
- provides an authenticated workspace-search dialog
- provides a focused account profile dialog and display-name editing
- provides owner-only membership controls
- supports complete board, column, and task workflows
- supports same-column task ordering through Move up and Move down controls
- displays actor-attributed Activity history with current actor display names
- receives participant-targeted real-time notifications
- keeps inline errors close to the initiating control
- displays application-level semantic success notifications
- supports responsive desktop, tablet, and mobile layouts

Task movement supports drag-and-drop, a move-to-column dropdown, and same-column Move up and Move down controls through the same backend API and board-level feedback path.

HTTP polling and manual refresh remain available for synchronization research comparison, while WebSocket delivery remains the default real-time product behavior.

## Decision 4: PostgreSQL With Flyway-Managed Schema Migrations

PostgreSQL was chosen because the project needs reliable persistent storage for registered accounts, authoritative board ownership, shared-board membership, ordered columns and tasks, and actor-attributed activity history.

A relational database allows the project to enforce:

- mandatory board ownership through foreign keys
- unique membership relationships
- cascade deletion of membership rows
- mandatory activity actor attribution
- ordered board data
- owner-only and owner-or-member access queries

Flyway manages schema changes explicitly. The maintained migration sequence is:

```text
V1__initial_schema.sql
V2__add_board_ownership.sql
V3__rename_activity_owner_to_actor.sql
V4__add_board_members.sql
```

The existing non-empty development database was baselined at version `1`. Version `2` added board ownership and the original activity-owner relationship. Version `3` renamed activity ownership to actor attribution. Version `4` added shared-board membership.

Hibernate validates the migrated schema instead of modifying it automatically:

```properties
spring.jpa.hibernate.ddl-auto=validate
```

This decision makes schema evolution repeatable, reviewable, and safer than relying on `ddl-auto=update`.

## Decision 5: DTO-Based API Design

The backend uses request and response DTOs instead of exposing database entities directly through the API.

This keeps the internal database model separate from the public API contract.

Examples include:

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

`ActivityEventResponse` includes actor identity, while membership responses expose safe registered-account information without exposing authentication data.

## Decision 6: Actor-Attributed Activity Event History

The system records important board, column, and task operations as persisted activity events.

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
- `MEMBER_ADDED`
- `MEMBER_REMOVED`

This makes the project more than a basic CRUD task board and provides a durable collaboration history.

Activity events currently support:

- actor-attributed activity feeds
- audit and history views
- board-specific history for authorized owners and members
- authenticated participant-targeted WebSocket delivery
- same-account cross-tab updates
- shared-member real-time updates
- unrelated-account event isolation
- synchronization research

Every persisted activity event has one mandatory actor through `activity_events.actor_id`.

Board, column, and task context remains stored as optional scalar IDs so historical activity survives related resource deletion.

`MEMBER_ADDED` and `MEMBER_REMOVED` are persisted as board Activity events and are also delivered as targeted board-list notifications. This allows the affected account to refresh accessible boards while authorized participants retain a durable membership history.

## Decision 7: Authenticated WebSockets With Participant-Targeted User Destinations

WebSocket/STOMP communication was selected for low-latency notifications across authenticated browser sessions.

The backend exposes the WebSocket/SockJS endpoint:

```text
/ws
```

The frontend sends the persisted JWT in the STOMP `CONNECT` headers:

```http
Authorization: Bearer <token>
```

`WebSocketAuthenticationInterceptor` validates the token and establishes the normalized account email as the authenticated WebSocket principal.

The frontend subscribes to private user destinations:

```text
/user/queue/activity
/user/queue/boards/{boardId}/activity
```

`ActivityEventBroadcaster` resolves the authoritative board owner and approved members, removes duplicate recipients, and uses `convertAndSendToUser(...)` for targeted delivery.

Multiple tabs authenticated as the same account receive relevant events. Approved members receive events for shared boards, while unrelated accounts remain isolated.

Membership addition and removal use `BoardMembershipChangedEvent` and `BoardMembershipChangedListener` to notify the affected account through `/user/queue/activity`.

REST remains the source of persisted state. WebSocket notifications trigger immediate UI updates or protected REST reloads without replacing REST authorization.

This design provides lower update latency than polling while preserving owner-only administration, owner-or-member collaboration, and unrelated-account isolation.

## Decision 8: Layered Backend Architecture

The backend is organized into clear layers:

- Controller layer
- DTO layer
- Service layer
- Repository layer
- Model/entity layer

This separation keeps the code easier to understand, test, and extend.

## Decision 9: Layered Automated and Runtime Testing

The backend test suite covers application startup, Spring Security, JWT filtering, STOMP authentication, controllers, services, ownership rules, membership rules, owner-or-member collaboration, activity attribution, and participant-targeted delivery.

The complete backend suite currently passes:

```text
Tests run: 165
Failures: 0
Errors: 0
Skipped: 0
BUILD SUCCESS
```

Focused backend tests verify:

- REST bearer-token authentication
- protected-route configuration
- STOMP `CONNECT` authentication and rejection cases
- authenticated-account resolution
- automatic board-owner assignment
- owner-only board and membership administration
- member email normalization
- duplicate-membership and owner-as-member conflicts
- owner-or-member board, column, task, and activity access
- task and target-column authorization during movement
- explicit child-task cleanup during column deletion
- actor-attributed activity recording
- participant-targeted activity delivery
- targeted membership addition and removal notifications
- inaccessible-resource not-found behavior

Frontend verification currently includes:

```text
22 passing test files
242 passing tests
0 lint warnings and 0 errors
successful TypeScript production build
```

Frontend regression tests cover session expiration, HTTP 401 cleanup, authentication, workspace search, account-profile behavior, membership controls, persisted membership Activity presentation, operation feedback, notification timing, accessible dialog behavior, task ordering, and consistent drag-and-drop and dropdown task-movement routing.

Three-account acceptance testing distinguishes the authoritative owner, an approved member, and an unrelated account. The testing verifies shared collaboration, immediate backend access revocation, and unrelated-account REST and WebSocket isolation.

Separate backend and frontend GitHub Actions workflows are configured. The documented verification baseline reflects completed local execution; remote CI status is recorded separately from local validation.

## Decision 10: Verification-First Incremental Development

The project is built in small, meaningful increments rather than large feature batches.

The workflow intentionally separates implementation, inspection, verification, and Git checkpoints:

```text
Preserve discovered acceptance-test issues
    -> inspect the relevant implementation
    -> make one focused edit
    -> inspect the resulting diff
    -> run focused tests
    -> run broader verification
    -> perform multi-account acceptance testing when relevant
    -> inspect the complete Git diff
    -> create a commit checkpoint only after approval
```

This approach provides:

- a clear development history
- focused regression diagnosis
- preserved acceptance-test evidence
- fewer unrelated changes in one commit
- explicit verification before each checkpoint
- lower risk of committing incomplete or contradictory behavior

Documentation is updated only after the implemented behavior and its verification results are understood.

## Decision 11: Structured API Error Responses

The backend uses structured JSON error responses for resource, authentication, validation, and conflict failures.

Instead of returning empty or inconsistent error responses, the API returns useful error information such as:

```json
{
  "status": 404,
  "error": "Not Found",
  "message": "Board not found with ID: 999",
  "path": "/api/boards/999",
  "timestamp": "2026-07-03T12:30:57.813144Z"
}
```

For protected resources, a missing resource and a resource inaccessible to the authenticated account return the same not-found behavior. This avoids leaking resource existence across accounts.

Owner-only administration and owner-or-member collaboration use the same resource-hiding principle.

This decision improves frontend integration because client applications can show clear error messages to users and developers.

The structured error response system currently uses:

- `ApiErrorResponse`
- `ResourceNotFoundException`
- `ResourceConflictException`
- `AuthenticationFailedException`
- `GlobalExceptionHandler`

Structured conflict responses cover duplicate registration emails, duplicate board membership, and attempts to add the authoritative board owner as an additional member.

This keeps error handling consistent across the REST API.

## Decision 12: Frontend-Backend REST Integration

The first frontend integration milestone uses REST API calls from the React frontend to the Spring Boot backend.

The frontend currently calls:

```text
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

The frontend uses a shared `authenticatedFetch` utility for profile, search, board, membership, column, task, and Activity requests. The utility reads the persisted auth session and sends:

```http
Authorization: Bearer <token>
```

The backend returns boards owned by or shared with the authenticated account.

Board editing, board deletion, and membership administration remain owner-only. Board lookup, column workflows, task workflows, and board-specific activity allow the authoritative owner or an approved member.

This allows the browser interface to manage real collaborative PostgreSQL data instead of mock data. It also preserves one trusted backend contract for form actions, drag-and-drop movement, dropdown movement, polling, manual refresh, and WebSocket-triggered reloads.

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

Before activation, the client reads and validates the persisted authentication session and sends the JWT in the STOMP `CONNECT` headers.

The frontend subscribes to:

```text
/user/queue/activity
/user/queue/boards/{boardId}/activity
```

The first destination supports account-specific board-list and membership notifications. The second supports the selected board's activity feed and board-state refresh behavior.

Relevant board, column, and task events appear in other sessions belonging to authorized participants without requiring manual refresh. Same-account tabs and approved members receive applicable shared-board events, while unrelated accounts remain isolated.

`MEMBER_ADDED` and `MEMBER_REMOVED` target the account gaining or losing access and cause the frontend to reload `GET /api/boards`.

WebSocket events update the Activity feed and trigger protected REST reloads. This keeps persisted state authoritative while avoiding unnecessary client-side state-reconciliation complexity.

The backend revokes a removed member's access immediately. The frontend removes the revoked board from the affected account's board list and clears selected-board state when the removed account no longer has access.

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

## Decision 14: Unified Task Movement and Normalized Ordering

Drag-and-drop task movement was added to improve the board interaction experience. Users can drag a task card into another column instead of relying only on the existing `Move to` dropdown.

The dropdown path remains available as a reliable non-drag fallback. Same-column ordering is provided through explicit Move up and Move down controls, which are clear, keyboard-accessible, and deterministic.

All three interactions reuse the same backend endpoint:

```text
PATCH /api/tasks/{taskId}/move
```

The movement request identifies the target column and requested position. The backend clamps invalid positions, removes the moved task from its previous ordering, inserts it at the requested location, and rewrites affected task positions as contiguous zero-based values.

The shared movement contract supports:

- Cross-column drag-and-drop
- Move-to-column dropdown movement
- Same-column Move up
- Same-column Move down

Every movement path uses the same authorization rules, actor-attributed `TASK_MOVED` Activity recording, participant-targeted WebSocket delivery, and board-level success-feedback path.

Viewport auto-scroll remains available during drag operations. When a task is dragged near the top or bottom edge of the viewport, the page scrolls so users can reach workflow content that is off-screen. Auto-scroll stops when the drag operation ends, is cancelled, or the task is dropped.

This design keeps ordering authoritative in the backend, avoids duplicate movement implementations, preserves the dropdown fallback, and guarantees contiguous stored positions after task creation, movement, reordering, and deletion.

## Decision 15: Task Update and Delete APIs With Activity Events

Task update and delete APIs were added to make the task workflow more complete before building the React frontend editing and deletion UI.

The backend now supports:

```text
PATCH /api/tasks/{taskId}
DELETE /api/tasks/{taskId}
```

Task updates record a `TASK_UPDATED` activity event. Task deletion records a `TASK_DELETED` activity event before the task is deleted.

Recording the delete event before deletion is intentional because the service still needs access to task, column, and board information for the activity message.

This keeps task editing and deletion consistent with the existing event-driven design. Task creation, task movement, task updates, and task deletion all produce actor-attributed activity events that are stored in PostgreSQL and delivered through targeted private WebSocket destinations to authorized participants.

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

## Decision 17: Stateless JWT Security With Ownership and Membership Access Control

Spring Security and JJWT provide stateless authentication for REST and STOMP communication.

The backend includes:

```text
spring-boot-starter-security
JJWT token generation and validation
BCrypt password hashing
stateless SecurityFilterChain
JwtAuthenticationFilter
CurrentUserService
BoardAccessService
```

Public routes are limited to health checking, registration, login, CORS preflight requests, and the initial WebSocket transport endpoint.

Board, membership, column, task, and activity routes require a valid JWT bearer token:

```http
Authorization: Bearer <token>
```

`JwtAuthenticationFilter` validates the token and establishes the authenticated Spring Security principal. `CurrentUserService` resolves the corresponding persisted `UserAccount`.

`BoardAccessService` centralizes two authorization levels:

```text
Administrative board operations
    -> authenticated account must be the authoritative owner

Collaborative board operations
    -> authenticated account must be the owner or an approved member
```

Current access rules are:

```text
Board editing and deletion
    -> owner-only

Membership listing, addition, and removal
    -> owner-only

Board lookup
    -> owner-or-member

Column and task workflows
    -> owner-or-member

Board-specific activity
    -> owner-or-member

ActivityEvent attribution
    -> mandatory authenticated actor
```

Missing resources and resources inaccessible to the authenticated account use the same not-found behavior. This prevents resource-existence disclosure across accounts.

Controller tests focused on controller behavior may disable security filters with `@AutoConfigureMockMvc(addFilters = false)`. Active security behavior is tested separately through security-filter tests, board-access tests, membership tests, service tests, and WebSocket authentication tests.

This design provides meaningful ownership, collaboration, and isolation rules without introducing unnecessary organization-level identity infrastructure.

## Decision 18: Real-Time Board List Refresh

After board editing and deletion were added to the React frontend, browser testing showed that board creation and board updates appeared correctly in another browser tab, but board deletion could leave stale board data visible until a manual refresh.

The root cause was event timing. The backend records the actor-attributed `BOARD_DELETED` activity event and retains its authorized recipients before deleting the board and its child data. This is intentional because the activity message and targeted delivery still require the actor, board ID, board name, and participant context.

For `BOARD_CREATED` and `BOARD_UPDATED`, the frontend can safely reload the board list through:

```text
GET /api/boards
```

For `BOARD_DELETED`, the frontend removes the board immediately from local board-list state using:

```text
event.boardId
```

This avoids showing stale board data in another tab authenticated as the same account if the delete event arrives before the board deletion is fully reflected in the protected board-list response. Approved members receive the relevant shared-board deletion event, while unrelated accounts do not.

The final board-list real-time behavior is:

```text
BOARD_CREATED  -> reload the owned-and-shared board list
BOARD_UPDATED  -> reload the owned-and-shared board list
BOARD_DELETED  -> remove the board immediately using event.boardId
MEMBER_ADDED   -> reload the affected account's board list and Activity
MEMBER_REMOVED -> reload the affected account's board list, clear revoked selection, and update Activity
```

This keeps protected REST requests as the source of persisted state while private WebSocket user destinations provide same-account, shared-member, and membership-change synchronization.

Membership addition and removal are both targeted synchronization notifications and persisted board Activity events.

## Decision 19: Backend Register/Login Authentication

Backend register/login authentication was added as the next step after the Spring Security and JWT foundation.

The backend now supports:

```text
POST /api/auth/register
POST /api/auth/login
```

The authentication design intentionally remains focused on the project’s collaboration and access-control requirements without introducing unnecessary identity infrastructure.

Users register with:

```text
displayName
email
password
```

Email was chosen as the login identity because it is familiar, straightforward to validate, and appropriate for a collaborative board application.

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

Registration and login remain public. Board, membership, column, task, and activity routes require valid JWT authentication.

The completed access-control behavior includes:

```text
JWT token handling for protected REST and STOMP communication
Owned and shared board lists
Automatic authoritative owner assignment during board creation
Owner-only board editing and deletion
Owner-only membership listing, addition, and removal
Owner-or-member board lookup
Owner-or-member column and task workflows
Owner-or-member board-specific activity history
Actor-attributed activity responses
Participant-targeted private WebSocket delivery
Targeted membership-change notifications
Unrelated-account REST and WebSocket isolation
```

Board ownership is stored directly through `boards.owner_id`.

Additional collaboration access is stored through unique `board_members` rows.

Activity attribution is stored directly through `activity_events.actor_id`.

Ownership remains authoritative. Membership extends collaboration access without allowing members to edit or delete the board or administer other memberships.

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

The frontend persists the authenticated session in `localStorage`. Protected board, membership, column, task, and activity requests read that session and send:

```http
Authorization: Bearer <token>
```

Login and logout changes synchronize across tabs through the browser `storage` event.

The final session behavior is:

```text
Register or log in successfully
    -> session is stored before authenticated components render
    -> protected REST and WebSocket clients can immediately read the JWT

Restore a stored session
    -> decode and verify the JWT expiration
    -> remove malformed or expired session data
    -> schedule cleanup when a valid token reaches expiration

Protected request returns HTTP 401
    -> clear the stale authenticated session

Login or logout in one tab
    -> other tabs update automatically

Refresh the page with a valid session
    -> authenticated state is restored from localStorage
```

An authenticated-STOMP race was discovered during browser testing. React could render board and WebSocket components before the normal synchronization effect had written the successful login session to localStorage. The WebSocket client then failed because no persisted JWT was available, producing a blank page until manual refresh.

The fix writes the session to localStorage immediately inside `handleAuthenticated(...)` before setting authenticated React state.

Manual and automated verification covers:

```text
Registration and login
Structured invalid-login and duplicate-registration errors
Logout
Valid-session restoration after refresh
Malformed and expired stored-session cleanup
Scheduled logout when the token reaches expiration
HTTP 401 session cleanup
Cross-tab login and logout synchronization
Immediate authenticated rendering after login
Protected board, membership, column, task, and activity workflows
Authenticated STOMP connection
Live real-time status
No browser console errors during tested workflows
```

The frontend authentication architecture now includes protected REST integration, authenticated STOMP integration, owned and shared board display, owner-only membership controls, actor-attributed activity, and unrelated-account isolation.

## Decision 21: Flyway-Managed Schema Evolution

Flyway was selected to replace automatic Hibernate schema mutation.

The maintained migration files are:

```text
backend/src/main/resources/db/migration/
├── V1__initial_schema.sql
├── V2__add_board_ownership.sql
├── V3__rename_activity_owner_to_actor.sql
└── V4__add_board_members.sql
```

The existing development database was already non-empty when Flyway was introduced. The schema was therefore baselined at version `1`.

Version `2`:

```text
added boards.owner_id
added the original activity_events.owner_id relationship
backfilled 3 existing boards
backfilled 219 existing activity events
made both original ownership columns NOT NULL
added ownership foreign keys and indexes
verified 0 ownerless boards
verified 0 ownerless activity events
```

Version `3`:

```text
renamed activity_events.owner_id to actor_id
renamed the activity foreign-key constraint
renamed the activity indexes
clarified that activity identifies the account performing the operation
```

Version `4`:

```text
added board_members
added board and user-account foreign keys
enabled cascade deletion of membership rows
added UNIQUE (board_id, user_account_id)
added the member-account lookup index
```

Hibernate validates the Flyway-managed schema:

```properties
spring.jpa.hibernate.ddl-auto=validate
```

This decision provides repeatable migrations, protects existing development data, and makes schema history explicit.

A local pre-migration backup was created before the first controlled migration:

```text
/tmp/taskboard-before-board-ownership.sql
```

The backup is migration evidence rather than a version-controlled project artifact.

## Decision 22: Separate Board Ownership, Membership, and Activity Attribution

Every board has one mandatory authoritative owner:

```text
boards.owner_id -> user_accounts.id
```

Additional collaboration access is stored separately:

```text
board_members.board_id -> boards.id
board_members.user_account_id -> user_accounts.id
UNIQUE (board_id, user_account_id)
```

Every persisted activity event has one mandatory actor:

```text
activity_events.actor_id -> user_accounts.id
```

Board ownership is assigned from the authenticated backend context. Clients cannot select an arbitrary owner during board creation.

Ownership remains stronger than membership:

```text
Board editing and deletion
    -> owner-only

Membership administration
    -> owner-only

Board lookup, columns, tasks, and board activity
    -> owner-or-member
```

Columns and tasks inherit their authorization boundary through the accessible parent board.

Activity events store the performing account directly as actor. This preserves historical attribution after a related board, column, or task is deleted.

The authorization behavior intentionally treats these cases identically:

```text
Resource does not exist
Resource is inaccessible to the authenticated account
    -> 404 Not Found
```

This prevents resource-existence disclosure across accounts.

## Decision 23: Participant-Targeted WebSocket Delivery

Shared `/topic/...` activity broadcasting was replaced with authenticated private user delivery.

The frontend sends the JWT in the STOMP `CONNECT` headers:

```http
Authorization: Bearer <token>
```

`WebSocketAuthenticationInterceptor`:

```text
reads the native Authorization header
validates the bearer token
loads the matching UserAccount
establishes the normalized account email as the principal name
rejects missing, blank, malformed, invalid, expired, or unknown-user tokens
```

`ActivityEventBroadcaster`:

```text
resolves the authoritative board owner
resolves approved board members
removes duplicate recipients
delivers actor-attributed events with convertAndSendToUser(...)
avoids shared /topic/... broadcasting
```

Membership synchronization uses:

```text
BoardMembershipChangedEvent
BoardMembershipChangedListener
MEMBER_ADDED
MEMBER_REMOVED
```

Frontend subscriptions use:

```text
/user/queue/activity
/user/queue/boards/{boardId}/activity
```

This design preserves same-account cross-tab updates, extends relevant board events to approved members, and keeps unrelated accounts isolated.

Three-account acceptance testing confirmed:

```text
Account A owns the board
Account B collaborates as an approved member
Account C remains unrelated and isolated
Owner and member operations synchronize in real time
Membership removal revokes backend access immediately
Real-time status remains Live
No browser console errors occur during tested workflows
```

The complete backend suite currently passes:

```text
Tests run: 165
Failures: 0
Errors: 0
Skipped: 0
BUILD SUCCESS
```

Acceptance testing confirmed automatic cleanup of revoked-board frontend state, persisted MEMBER_ADDED and MEMBER_REMOVED Activity events, correct actor attribution, affected-account board-list synchronization, and unrelated-account isolation.

## Decision 24: Owner-Managed Shared-Board Membership

Shared-board collaboration is implemented through a separate `board_members` relationship rather than by weakening or duplicating board ownership.

The authoritative owner remains stored through:

```text
boards.owner_id
```

Additional collaborators are stored through:

```text
board_members.board_id
board_members.user_account_id
```

The database enforces:

```text
UNIQUE (board_id, user_account_id)
```

Membership management remains owner-only:

```text
GET    /api/boards/{boardId}/members
POST   /api/boards/{boardId}/members
DELETE /api/boards/{boardId}/members/{userAccountId}
```

The membership service:

- normalizes the submitted email
- requires an existing registered account
- rejects the authoritative owner as an additional member
- rejects duplicate membership
- returns safe member-account information
- persists `MEMBER_ADDED` and `MEMBER_REMOVED` Activity events
- publishes targeted membership-change notifications

Approved members can collaborate on columns, tasks, and board-specific activity but cannot edit or delete the board or administer other memberships.

This design keeps ownership authoritative while allowing shared collaboration without introducing a complex role hierarchy before the project requires one.

## Decision 25: Explicit Column Lifecycle and Child-Task Cleanup

The column API supports creation, listing, editing, reordering, and deletion:

```text
GET    /api/boards/{boardId}/columns
POST   /api/boards/{boardId}/columns
PATCH  /api/columns/{columnId}
DELETE /api/columns/{columnId}
```

Column operations allow the authoritative owner or an approved member.

Column updates record `COLUMN_UPDATED`. The activity message describes whether the name, position, or both values changed.

Column deletion records `COLUMN_DELETED` before removal and explicitly deletes every contained task.

Explicit child-task cleanup was chosen because task rows reference their parent column and the database does not automatically cascade column deletion to tasks. Keeping this behavior in the service layer makes the destructive operation visible, testable, and attributable.

## Decision 26: Separate Inline Errors From Global Success Feedback

Operation failures remain inline near the control that initiated the request. This keeps validation and backend failures connected to the relevant input.

Successful operations use one application-level notification rendered through `OperationSuccessToast`.

The notification uses semantic variants:

```text
create or add    -> green plus
update or save   -> sky-blue check
move             -> purple arrow
delete or remove -> muted-red trash
```

Only one success notification is visible at a time. A newer notification replaces the current notification and restarts the five-second dismissal timer.

This separation avoids mixing persistent form errors with temporary success confirmation. It also provides one consistent success-feedback path across board, membership, column, and task workflows.

## Decision 27: Kolo Product Identity and Authentication Experience

The final product identity is Kolo.

Kolo branding is used across the signed-out authentication experience, authenticated workspace, browser title, favicon, account profile, workspace search, and Docker demonstration flow. Technical identifiers such as Java package names, database names, migration filenames, API routes, and persisted schema names remain unchanged because renaming those implementation details would add risk without improving product clarity.

The authentication interface uses one responsive Login and Registration experience rather than separate disconnected screens. The design preserves normal backend registration and login behavior while improving hierarchy, responsive behavior, validation placement, keyboard focus, and product recognition.

The signed-out page also provides a neutral `View demo access` entry. This opens an accessible modal that presents the prepared Docker credentials without bypassing normal JWT authentication.

## Decision 28: Mutable Display Names With Current-Name Activity Resolution

Authenticated accounts can update their display name through:

```text
PATCH /api/users/me
```
Email remains the stable login identity. Display name is treated as mutable presentation data.

Activity events retain a mandatory relationship to the actor account. Activity responses resolve the actor's current display name when history is loaded. This means historical events reflect the account's latest display name without rewriting every historical Activity row.

The account profile is presented through a focused modal with validation, request feedback, Escape dismissal, backdrop dismissal, focus containment, body-scroll locking, and focus restoration.

## Decision 29: Authenticated Workspace Search

Kolo provides authenticated workspace search through:

```text
GET /api/search
```

Search is restricted to boards owned by or shared with the authenticated account.

The search contract supports case-insensitive matching across:

- Board names
- Board descriptions
- Column names
- Task titles
- Task descriptions
- Collaborator context

The frontend groups results into Boards, Columns, and Tasks. Users can filter result types, navigate with arrow keys, open a result with Enter, dismiss with Escape, and launch search through Command + K or Control + K.

Search therefore follows the same authorization boundary as the rest of the workspace and does not expose unrelated-account content.

## Decision 30: Full-Stack Docker Compose Architecture

Kolo uses a three-service Docker Compose architecture:

- PostgreSQL 17
- Java 21 Spring Boot backend
- Nginx production frontend

The frontend container builds the React application with Node and serves the production bundle through Nginx. Nginx proxies same-origin /api and /ws requests to the backend service.

The backend runs as a non-root kolo user. PostgreSQL stores data in a named volume. Health checks establish the startup sequence:

```text
PostgreSQL healthy
    -> backend healthy
    -> frontend starts
```

The backend Dockerfile uses BuildKit Maven cache mounts and HTTP retry settings to improve build resilience over unstable connections.

The complete local environment starts with:

```text
docker compose up --build
```

Normal docker compose down preserves PostgreSQL data. docker compose down -v intentionally deletes the named volume and is treated as a destructive reset.

## Decision 31: Deterministic Docker Demo Environment

The Docker backend activates a dedicated demo Spring profile.

A transactional DemoDataSeeder creates:

- Demo Owner
- Demo Collaborator
- Kolo Release Workspace
- Owner Planning Notes
- Ordered columns and tasks
- Shared membership
- Seeded Activity history

The demo accounts use BCrypt-hashed passwords and authenticate through the normal JWT login endpoint.

The seeder is idempotent. If both demo accounts already exist, startup preserves the current dataset. If only one demo account exists, startup fails with a clear partial-initialization error instead of silently producing an inconsistent environment.

Repository-based seeding is used instead of request-oriented services because normal application services depend on an authenticated browser context and publish real-time events. Startup seeding does not represent an interactive user session and should not manufacture one.

## Decision 32: Accessible Demo Credential Presentation

The signed-out Kolo experience includes:

```markdown
Want to explore first? View demo access
```

The dialog presents the two prepared roles, email addresses, shared password, copy controls, and a two-browser real-time walkthrough.

The dialog uses:

- Portal rendering
- Modal semantics
- Initial close-button focus
- Keyboard focus containment
- Escape dismissal
- Backdrop dismissal
- Body-scroll locking
- Focus restoration
- Clipboard success and failure feedback
- Responsive internal scrolling
- Reduced-motion support

The dialog does not provide automatic login or a demo authentication bypass. Reviewers still use the real registration/login security path, JWT handling, REST authorization, and WebSocket authentication.

The interface was acceptance-tested on desktop, tablet, and mobile layouts. A restrained Kolo-styled scrollbar and sticky close control keep long mobile dialogs usable.
