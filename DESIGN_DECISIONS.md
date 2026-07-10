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

The frontend has been implemented with React, TypeScript, and Vite. It currently connects to the Spring Boot backend board, column, task, activity, and WebSocket APIs. The frontend supports board listing, board creation, board editing, board deletion, selected board details, real-time board-list refresh after board-level activity events, column loading, column creation, task loading, task creation, task editing, task deletion, task movement through both drag-and-drop and a dropdown fallback, board-specific activity history, WebSocket live activity updates, HTTP polling comparison mode, and manual refresh baseline mode.

## Decision 4: PostgreSQL Database

PostgreSQL was chosen because the project needs reliable persistent storage for boards, columns, tasks, and activity history.

A relational database also allows the project to demonstrate schema design, relationships, ordering strategies, and query behavior.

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

Activity events provide a foundation for:

- activity feeds
- audit/history views
- real-time WebSocket broadcasting
- synchronization research

## Decision 7: WebSockets for Real-Time Collaboration

A backend WebSocket/STOMP foundation has been implemented for real-time collaboration.

The backend exposes a WebSocket endpoint at:

    /ws

Activity events are currently broadcast to:

    /topic/activity

Board-specific activity events are also broadcast to:

    /topic/boards/{boardId}/activity

This design allows important backend events, such as board creation, board updates, board deletion, task creation, task updates, task movement, and task deletion, to be pushed to connected clients.

Frontend WebSocket integration is now implemented for both global board-list updates and board-specific activity updates, while broader real-time collaboration features can still be expanded later.

This approach is more suitable for collaboration than making the frontend repeatedly ask the backend for updates through polling.

## Decision 8: Layered Backend Architecture

The backend is organized into clear layers:

- Controller layer
- DTO layer
- Service layer
- Repository layer
- Model/entity layer

This separation keeps the code easier to understand, test, and extend.

## Decision 9: Automated Testing

The backend includes automated controller and service tests.

Controller tests verify API behavior.

Service tests verify business logic, including activity-event recording, board updates, board deletion with child task and column cleanup, task editing, task deletion, and task movement.

## Decision 10: Step-by-Step Incremental Development

The project is built in small, meaningful increments.

Each major step is tested and committed separately.

This creates a clear development history and reduces the risk of large untested changes.

## Decision 11: Structured API Error Responses

The backend uses structured JSON error responses for not-found resources.

Instead of returning empty HTTP 404 responses, the API returns useful error information such as:

    {
      "status": 404,
      "error": "Not Found",
      "message": "Board not found with ID: 999",
      "path": "/api/boards/999",
      "timestamp": "2026-07-03T12:30:57.813144Z"
    }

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

This allows the browser interface to display persisted board data, create boards, edit boards, delete boards, show selected board details, display board columns, create new columns, display tasks inside columns, create tasks, edit tasks, delete tasks, move tasks between columns, and display board-specific activity history through the backend instead of using mock data.

This decision kept the frontend connected to the real backend contract early in development. It also prepared the project for WebSocket-based activity updates, authentication, multi-user collaboration features, and the completed drag-and-drop task movement experience.

During browser-based task movement testing, the frontend exposed a backend issue in the task movement workflow.

When a task was moved through `PATCH /api/tasks/{taskId}/move`, the database update succeeded, but the API returned HTTP 500. After refreshing the browser, the task appeared in the target column, which showed that the persistence step had completed but the request failed later in the service flow.

The backend logs showed a Hibernate `LazyInitializationException` in `TaskService.moveTask`. The service was trying to access lazy-loaded `BoardColumn` data, such as column names, while recording the `TASK_MOVED` activity event.

The fix was to make the task creation and task movement service methods transactional using `@Transactional`. This keeps the persistence context available during the full service operation, allowing related column data to be accessed safely while the task is saved and the activity event is recorded.

This decision improved reliability of the task movement workflow and showed why frontend integration testing is important: it revealed a backend issue that was not visible during earlier isolated backend work.

## Decision 13: Frontend WebSocket Activity Updates

After implementing REST-based board activity history, the frontend was connected to the backend WebSocket/STOMP activity broadcasting system.

The backend already broadcasts activity events to:

```text
/topic/activity
/topic/boards/{boardId}/activity
```

The React frontend now connects to the backend WebSocket endpoint:

```text
/ws
```

For a selected board, the frontend subscribes to:

```text
/topic/boards/{boardId}/activity
```

The frontend now uses two WebSocket subscription patterns:

```text
/topic/activity
/topic/boards/{boardId}/activity
```

The global /topic/activity subscription is used by the board list to refresh after board-level events. The board-specific /topic/boards/{boardId}/activity subscription is used by the selected board activity feed and selected board task/column refresh behavior.

This allows activity events such as board changes, task creation, task editing, task movement, and task deletion to appear in another browser tab without requiring a manual refresh.

The first implementation uses WebSocket events to update the activity feed and trigger REST-based refresh behavior for board task lists. This keeps the UI consistent while avoiding complex client-side synchronization logic too early.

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

The WebSocket subscription logic also unsubscribes any previous topic subscription before creating a new one after reconnecting. This reduces the risk of duplicate subscriptions after reconnect attempts.

These improvements make the real-time layer more reliable before starting formal manual-refresh, polling, and WebSocket comparison measurements.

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

## Decision 17: Spring Security and JWT Authentication Foundation

Spring Security and JJWT dependencies were added as the authentication foundation for the project.

The backend now includes:

```text
spring-boot-starter-security
JJWT dependencies
BCrypt password encoder
stateless security filter chain baseline
```

The first security milestone intentionally kept existing API routes public while authentication endpoints and user-owned board behavior were introduced incrementally. This avoided breaking the existing working application while preparing the project for register/login endpoints, JWT bearer tokens, user-owned boards, and board access control.

Controller tests that focus on controller behavior disable security filters with `@AutoConfigureMockMvc(addFilters = false)`. Security-specific behavior will continue to be tested separately as protected routes and access-control rules are added.

This approach keeps the authentication work middle-high in quality without over-engineering enterprise-level security too early.

## Decision 18: Real-Time Board List Refresh

After board editing and deletion were added to the React frontend, browser testing showed that board creation and board updates appeared correctly in another browser tab, but board deletion could leave stale board data visible until a manual refresh.

The root cause was event timing. The backend records and broadcasts the `BOARD_DELETED` activity event before deleting the board and its child data. This is intentional because the activity message still needs access to the board ID and board name.

For `BOARD_CREATED` and `BOARD_UPDATED`, the frontend can safely reload the board list through:

```text
GET /api/boards
```

For `BOARD_DELETED`, the frontend removes the board immediately from local board-list state using:

```text
event.boardId
```

This avoids showing stale board data in another browser tab if the delete event arrives before the board deletion is fully reflected in the board-list API response.

The final board-list real-time behavior is:

```text
BOARD_CREATED -> reload board list through REST
BOARD_UPDATED -> reload board list through REST
BOARD_DELETED -> remove board immediately using event.boardId
```

This keeps REST as the source of truth for normal persisted state while using WebSocket events to make cross-tab collaboration feel immediate.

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

The current authentication milestone does not yet make all board APIs private. Existing board, column, task, and activity routes remain public until the next access-control milestone.

The next authentication-related milestones are:

```text
JWT token handling for protected board API requests
JWT-protected board APIs
User-specific boards
Board ownership and membership access control
```

This incremental approach keeps the application working while moving it toward real authenticated collaboration.

## Decision 20: Frontend Register/Login Integration

Frontend register/login integration was added after the backend authentication API was implemented.

The frontend now uses:

```text
POST /api/auth/register
POST /api/auth/login
```

The authentication UI is implemented in:

```text
frontend/src/features/auth/AuthPanel.tsx
```

The frontend authentication API client is implemented in:

```text
frontend/src/api/auth.ts
```

The authentication types are implemented in:

```text
frontend/src/types/auth.ts
```

The app stores the authenticated session in `localStorage` so a user remains signed in after refreshing the browser page.

During browser testing, one issue was found: logging out in one browser tab did not immediately update another open tab. The second tab only noticed the logout after a manual refresh.

This was fixed by listening for the browser `storage` event in `App.tsx`. The final behavior is:

```text
Login in one tab -> other tabs update automatically
Logout in one tab -> other tabs update automatically
Refresh page -> auth session is restored from localStorage
```

Manual browser testing verified:

```text
Register works
Login works
Invalid login shows the backend error message
Duplicate email registration shows the backend error message
Logout works
Refresh keeps the user signed in
Cross-tab login/logout synchronization works
Existing board, task, drag-and-drop, and real-time workflows still work after login
```

This keeps the authentication milestone practical and visible without over-engineering. The frontend now has a working authentication experience, while backend access control remains a separate next milestone.

The current limitation is intentional:

```text
Board, column, task, and activity APIs are not JWT-protected yet.
User-specific boards are not implemented yet.
Board ownership and membership are not implemented yet.
```

The next step is to connect the authenticated session to protected backend APIs and user-owned board data.
