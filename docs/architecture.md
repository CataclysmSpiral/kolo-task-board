# Architecture

## Overview

The Real-Time Collaborative Engineering Board uses a full-stack architecture.

The current implementation includes a tested Spring Boot backend with PostgreSQL persistence, REST APIs, backend register/login authentication, JWT bearer token generation, BCrypt password hashing, persisted user accounts, board creation, board editing, board deletion, task creation, task editing, task deletion, task movement, activity event history, Spring Security/JWT authentication foundation, backend WebSocket/STOMP broadcasting, and a React TypeScript frontend that supports board, column, task, activity-feed, and real-time activity workflows through the backend API.

The system is organized around three main parts:

1. React TypeScript frontend
2. Java Spring Boot backend
3. PostgreSQL database

A backend WebSocket foundation has been added for real-time collaboration between multiple browser clients. The current frontend uses REST APIs for persisted board state, WebSocket/STOMP subscriptions for live activity updates, HTTP polling mode for synchronization comparison, and manual refresh mode as a baseline for the completed research experiment.

---

# High-Level Architecture

Current and planned architecture:

    Browser Client
         |
         | HTTP REST requests
         | WebSocket connection
         |
    Spring Boot Backend
         |
         | Service layer business logic
         |
         | Repository layer database access
         |
    PostgreSQL Database

The frontend currently uses REST APIs for persisted board state and uses WebSocket/STOMP subscriptions for live board activity updates. REST remains the reliable source of persisted state, while WebSocket events notify connected browsers when important activity occurs.

---

# Frontend Integration and CORS

The backend includes CORS configuration for local frontend integration.

During local development, the React frontend runs at:

    http://localhost:5173

The Spring Boot backend runs at:

    http://localhost:8080

Because these are different origins, browser-based frontend requests require CORS permission.

The backend currently allows the local frontend origin to call API routes matching `/api/**`.

The CORS configuration is implemented in:

    backend/src/main/java/io/github/cataclysmspiral/engineeringboard/config/CorsConfig.java

This allows the current React frontend to call the backend REST API from the browser.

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
- subscribing to board-specific activity topic `/topic/boards/{boardId}/activity`
- updating the activity feed in real time when WebSocket activity events arrive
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
│   ├── boards.ts
│   ├── columns.ts
│   ├── config.ts
│   ├── realtimeActivity.ts
│   └── tasks.ts
├── features/
│   ├── auth/
│   │   └── AuthPanel.tsx
│   └── boards/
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
backend/src/main/java/io/github/cataclysmspiral/engineeringboard/
├── TaskboardApplication.java
├── config/
│   ├── CorsConfig.java
│   ├── SecurityConfig.java
│   └── WebSocketConfig.java
├── controller/
│   ├── ActivityEventController.java
│   ├── AuthController.java
│   ├── BoardColumnController.java
│   ├── BoardController.java
│   ├── HealthController.java
│   └── TaskController.java
├── dto/
│   ├── ActivityEventResponse.java
│   ├── AuthResponse.java
│   ├── BoardColumnResponse.java
│   ├── BoardResponse.java
│   ├── CreateBoardColumnRequest.java
│   ├── CreateBoardRequest.java
│   ├── CreateTaskRequest.java
│   ├── LoginRequest.java
│   ├── MoveTaskRequest.java
│   ├── RegisterRequest.java
│   ├── TaskResponse.java
│   ├── UpdateBoardRequest.java
│   ├── UpdateTaskRequest.java
│   └── UserAccountResponse.java
├── error/
│   ├── ApiErrorResponse.java
│   ├── AuthenticationFailedException.java
│   ├── GlobalExceptionHandler.java
│   ├── ResourceConflictException.java
│   └── ResourceNotFoundException.java
├── model/
│   ├── ActivityEvent.java
│   ├── Board.java
│   ├── BoardColumn.java
│   ├── Task.java
│   └── UserAccount.java
├── repository/
│   ├── ActivityEventRepository.java
│   ├── BoardColumnRepository.java
│   ├── BoardRepository.java
│   ├── TaskRepository.java
│   └── UserAccountRepository.java
└── service/
    ├── ActivityEventBroadcaster.java
    ├── ActivityEventService.java
    ├── AuthService.java
    ├── BoardColumnService.java
    ├── BoardService.java
    ├── JwtService.java
    └── TaskService.java
```

Current backend test source structure includes:

```text
backend/src/test/java/io/github/cataclysmspiral/engineeringboard/
├── TaskboardApplicationTests.java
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
    └── TaskServiceTest.java
```

The frontend currently has typed REST API clients for authentication, board, column, task, and activity data, plus a WebSocket/STOMP client for board-specific activity events. The activity feed can run in WebSocket live mode, HTTP polling mode, or manual refresh mode to support synchronization comparison work.

The backend keeps controllers, DTOs, errors, entities, repositories, services, configuration, and tests separated by responsibility.

The first frontend API integration focused on board data. The next completed integrations added selected board details, column loading, browser-based column creation, task loading, browser-based task creation, browser-based task movement, and board-specific activity feed display.

Current frontend board flow:

```text
Browser user submits board form
    |
    v
React CreateBoardForm validates input
    |
    v
Frontend API client sends POST /api/boards
    |
    v
Spring Boot backend saves board in PostgreSQL
    |
    v
Backend returns BoardResponse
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
Browser user opens a selected board
    |
    v
React ActivityFeed connects to /ws
    |
    v
Frontend subscribes to /topic/boards/{boardId}/activity
    |
    v
Another browser creates or moves board data
    |
    v
Spring Boot records and broadcasts an activity event
    |
    v
Subscribed browser receives the event instantly
    |
    v
React updates the activity feed and refreshes board task state
```

The selected-board WebSocket frontend implementation focuses on board-specific activity events. When a real-time event is received, the activity feed is updated immediately and the board view refreshes relevant task or column data through the existing REST API clients.

Current frontend board-list real-time refresh flow:

```text
Browser opens the board list
    |
    v
React BoardList subscribes to /topic/activity
    |
    v
Another browser creates, edits, or deletes a board
    |
    v
Spring Boot records and broadcasts a board-level activity event
    |
    v
BoardList receives BOARD_CREATED, BOARD_UPDATED, or BOARD_DELETED
    |
    v
For BOARD_CREATED and BOARD_UPDATED, BoardList reloads boards through GET /api/boards
    |
    v
For BOARD_DELETED, BoardList immediately removes the board using event.boardId
```

`BOARD_DELETED` is handled directly from the event payload because the backend records and broadcasts the deletion event before the board deletion is fully reflected in the board list API response. Removing the deleted board immediately from frontend state prevents another browser tab from showing stale board data until manual refresh.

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

The next architecture milestones are adding user-specific boards, protecting board APIs with JWT access control, improving board ownership and membership, and continuing frontend/backend hardening.

# Security Foundation

The backend includes a Spring Security and JWT authentication foundation, and backend register/login authentication is now implemented.

Implemented security features:

- `spring-boot-starter-security`
- JJWT dependencies
- BCrypt password encoder bean
- stateless security filter chain baseline
- persisted `UserAccount` entity
- `UserAccountRepository`
- `AuthController`
- `AuthService`
- `JwtService`
- backend user registration endpoint
- backend user login endpoint
- JWT bearer token generation after successful register/login
- structured HTTP 401 responses for invalid login credentials
- structured HTTP 409 responses for duplicate registration emails
- controller and service tests for authentication behavior

Current authentication endpoints:

```text
POST /api/auth/register
POST /api/auth/login
```

Current security scope:

```text
Backend register/login endpoints are implemented.
Frontend register/login UI is implemented.
JWT tokens are issued after successful authentication.
The frontend persists the auth session in localStorage.
Login/logout state synchronizes across browser tabs.
Existing board, column, task, and activity APIs are still public.
User-specific boards and API access control are planned next.
```

Current security direction:

```text
Spring Security foundation
    |
    v
Backend register and login endpoints
    |
    v
Frontend register/login integration
    |
    v
JWT-protected API routes
    |
    v
User-owned boards
    |
    v
Board ownership, membership, and access control
```

Backend register/login and frontend register/login integration are now implemented. The next step is connecting the authenticated session to protected board APIs and user-owned board data.

This approach avoids breaking the existing working application while moving the project toward authenticated collaboration incrementally.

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

    {
      "status": 404,
      "error": "Not Found",
      "message": "Board not found with ID: 999",
      "path": "/api/boards/999",
      "timestamp": "2026-07-03T12:30:57.813144Z"
    }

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

- AuthService
- JwtService
- BoardService
- BoardColumnService
- TaskService
- ActivityEventService

Service responsibilities include:

- creating boards
- updating boards
- deleting boards and their child columns/tasks safely
- creating columns
- creating tasks
- updating tasks
- deleting tasks
- moving tasks between columns
- recording activity events
- retrieving activity history
- coordinating repository operations

The service layer is also where the event-history behavior is triggered.

For example:

    BoardService creates a board
        -> ActivityEventService records BOARD_CREATED
    BoardService updates a board
        -> ActivityEventService records BOARD_UPDATED
    BoardService deletes a board
        -> ActivityEventService records BOARD_DELETED
    BoardColumnService creates a column
        -> ActivityEventService records COLUMN_CREATED
    TaskService creates a task
        -> ActivityEventService records TASK_CREATED
    TaskService updates a task
        -> ActivityEventService records TASK_UPDATED
    TaskService moves a task
        -> ActivityEventService records TASK_MOVED
    TaskService deletes a task
        -> ActivityEventService records TASK_DELETED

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

- finding records by ID
- saving records
- retrieving ordered columns
- retrieving ordered tasks
- retrieving activity events newest first

Custom repository methods include:

    findByBoardIdOrderByPositionAsc(Long boardId)

    findByColumnIdOrderByPositionAsc(Long columnId)

    findByBoardIdOrderByCreatedAtDesc(Long boardId)

    findAllByOrderByCreatedAtDesc()

---

## Model / Entity Layer

The model layer contains JPA entities that map to PostgreSQL tables.

Current entities:

- UserAccount
- Board
- BoardColumn
- Task
- ActivityEvent

Current core relationship:

    Board
      -> BoardColumn
          -> Task

Activity events are stored separately and reference related board, column, and task IDs.

---

# Database Architecture

The database currently contains these conceptual tables:

- boards
- board_columns
- tasks
- activity_events

## Board

A board is the top-level container.

Example:

    Engineering Workflow Board

## BoardColumn

A board column belongs to one board.

Examples:

    To Do
    In Progress
    Done

## Task

A task belongs to one board column.

Examples:

    Create backend API
    Write backend tests
    Compare WebSockets and polling

## ActivityEvent

An activity event records an important action that happened in the system.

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

More database details are documented in:

    docs/database-schema.md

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

This event-driven foundation now supports backend WebSocket broadcasting and is connected to the frontend through board-specific WebSocket activity subscriptions.

---

# WebSocket Architecture

Backend WebSocket support is implemented as a real-time collaboration foundation.

Current implemented flow:

    User creates, updates, moves, or deletes board-related data
        |
        v
    REST API updates database
        |
        v
    Activity event is recorded
        |
        v
    Backend broadcasts event through WebSocket
        |
        v
    Connected browser clients update automatically

This allows multiple browser sessions viewing the same board to receive activity updates without refreshing the page.

---

# Testing Architecture

The backend currently includes automated tests.

## Controller Tests

Current controller tests:

- HealthControllerTest
- BoardControllerTest
- BoardColumnControllerTest
- TaskControllerTest
- ActivityEventControllerTest

Controller tests verify API behavior and expected HTTP responses.

## Service Tests

Current service tests:

- BoardServiceTest
- BoardColumnServiceTest
- TaskServiceTest
- ActivityEventServiceTest

Service tests verify business logic such as:

- board creation
- board editing
- board deletion with child task/column cleanup
- column creation
- task creation
- task editing
- task deletion
- task movement
- activity-event recording
- not-found behavior

---

# Docker Architecture

The project includes Docker Compose support for PostgreSQL.

Current Docker setup:

- PostgreSQL runs in Docker
- Spring Boot backend runs locally during the current development phase
- React frontend runs locally with Vite during the current development phase

The Docker Compose file is located at:

    docker-compose.yml

The PostgreSQL Docker service uses:

    postgres:17

The Docker PostgreSQL container is named:

    engineering-board-postgres

The Docker PostgreSQL database is exposed on the host machine at:

    localhost:5433

Port 5433 is used because local PostgreSQL may already be running on:

    localhost:5432

This allows both local PostgreSQL and Docker PostgreSQL to exist without a port conflict.

More Docker details are documented in:

    docs/docker.md

## Environment-Based Database Configuration

The backend database connection is environment-based.

Default local development values are defined in:

    backend/src/main/resources/application.properties

The backend supports these environment variables:

    SPRING_DATASOURCE_URL
    SPRING_DATASOURCE_USERNAME
    SPRING_DATASOURCE_PASSWORD

If no environment variables are provided, the backend connects to local PostgreSQL at:

    jdbc:postgresql://localhost:5432/taskboard_db

To connect the backend to Docker PostgreSQL, the datasource URL can be overridden:

    SPRING_DATASOURCE_URL=jdbc:postgresql://localhost:5433/taskboard_db ./mvnw spring-boot:run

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

    .github/workflows/backend-ci.yml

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

- Spring Boot backend foundation
- PostgreSQL integration
- board API
- board column API
- task API
- task editing API
- task deletion API
- task movement API
- activity history API
- structured API error responses
- backend WebSocket/STOMP foundation
- backend activity event broadcasting
- task update and delete activity events
- CORS configuration for local frontend integration
- Spring Security and JWT foundation
- BCrypt password hashing for registered accounts
- backend register/login authentication API
- persisted user accounts
- JWT bearer token generation after successful authentication
- structured authentication and duplicate-email error responses
- board editing API
- board deletion API
- board update and delete activity events
- safe board deletion with child task and column cleanup
- Docker Compose PostgreSQL service
- environment-based database configuration
- controller tests
- service tests
- broadcaster tests
- backend CI workflow
- API documentation
- database schema documentation
- Docker documentation
- WebSocket design documentation
- React TypeScript frontend app shell
- frontend register/login authentication UI
- frontend auth session persistence with localStorage
- cross-tab login/logout synchronization through browser storage events
- frontend board listing through REST API
- frontend board creation through REST API
- frontend board detail selection
- frontend board editing through REST API
- frontend board deletion through REST API
- real-time board list refresh after board creation, editing, and deletion
- global frontend activity subscription for board-list updates
- immediate frontend removal for BOARD_DELETED events
- frontend column listing through REST API
- frontend column creation through REST API
- frontend task listing through REST API
- frontend task creation through REST API
- frontend task editing through REST API
- frontend task deletion through REST API
- frontend task movement through REST API
- drag-and-drop task movement in the React frontend
- viewport auto-scroll while dragging tasks
- Move to dropdown fallback for task movement
- browser-tested frontend-backend board flow
- browser-tested frontend-backend column flow
- browser-tested frontend-backend task flow
- browser-tested frontend-backend task movement flow
- backend transactional fix for task movement activity-event recording
- frontend board-specific activity feed through REST API
- browser-tested frontend activity feed UI
- frontend WebSocket/STOMP activity subscription
- board-specific real-time activity updates
- real-time activity feed updates across browser tabs
- real-time board refresh after activity events
- Vite global compatibility fix for `sockjs-client`
- real-time connection status display
- improved reconnect status handling for WebSocket activity updates
- duplicate WebSocket subscription prevention during reconnects
- optional HTTP polling synchronization comparison mode
- manual refresh baseline mode for synchronization comparison
- polling request count and last-checked activity metrics
- browser-tested polling comparison UI
- browser-tested manual refresh baseline UI
- completed synchronization research comparison
- final synchronization research report
- research screenshot evidence

Planned:

- JWT-protected board, column, task, and activity APIs
- user-specific boards
- board ownership and access control
- board membership support
- full-stack Docker setup
- architecture diagrams
