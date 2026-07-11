# Real-Time Collaborative Engineering Board

A full-stack collaborative engineering workflow board with authenticated real-time collaboration, user-owned boards, activity history, Flyway-managed PostgreSQL persistence, and a tested Spring Boot backend and React TypeScript frontend.

## Project Goal

The goal of this project is to demonstrate software engineering knowledge through a browser-based collaborative workflow system.

Users can create owned boards, create columns, add tasks, move tasks between columns, and receive authenticated real-time updates across multiple browser sessions using the same account. Board and activity data remain isolated between different accounts.

## Current Features

- Board creation through the REST API
- Board creation from the React frontend
- Board listing through the REST API
- Board listing in the React frontend
- Board detail selection in the React frontend
- Board lookup by ID
- Board editing through the REST API
- Board editing from the React frontend
- Board deletion through the REST API
- Board deletion from the React frontend
- Real-time board list refresh after board creation, editing, and deletion
- Column creation inside boards through the REST API
- Column creation from the React frontend
- Column listing by board through the REST API
- Column display in the React frontend
- Task creation inside columns through the REST API
- Task creation from the React frontend
- Task listing by column through the REST API
- Task display in the React frontend
- Task editing through the REST API
- Task editing from the React frontend
- Task deletion through the REST API
- Task deletion from the React frontend
- Task movement between columns through the REST API
- Task movement from the React frontend
- Drag-and-drop task movement in the React frontend
- Viewport auto-scroll while dragging tasks
- Move-to-column dropdown fallback for task movement
- Authenticated backend WebSocket/STOMP connections
- JWT validation for STOMP CONNECT frames
- Owner-targeted activity delivery through private user queues
- Activity history
- Board update and board delete activity events
- Task update and task delete activity events
- Activity feed display in the React frontend
- Owner-scoped board activity history in the browser
- Authenticated frontend WebSocket real-time updates
- Private `/user/queue/activity` board-list subscription
- Private `/user/queue/boards/{boardId}/activity` board-specific subscription
- Same-account cross-tab real-time updates
- Cross-account WebSocket event isolation
- Real-time board refresh after activity events
- Real-time connection status display with Live, Connecting, Offline, and Connection issue states
- Optional HTTP polling mode for synchronization comparison
- Polling request count and last-checked activity metrics
- Manual refresh baseline mode for synchronization comparison
- PostgreSQL persistence
- CORS configuration for local frontend integration
- Docker Compose PostgreSQL service
- Spring Security and JWT authentication
- JWT-protected board, column, task, and activity REST APIs
- Backend user registration through the REST API
- Backend user login through the REST API
- Frontend register/login authentication UI
- JWT bearer token generation for successful register/login
- Frontend auth session persistence with localStorage
- Cross-tab login/logout synchronization for auth session changes
- BCrypt password hashing for registered accounts
- Structured authentication error responses for invalid credentials and duplicate emails
- User-owned boards and user-specific board lists
- Ownership access control for boards, columns, tasks, and activity history
- Authenticated STOMP/WebSocket connections
- Owner-specific real-time activity delivery through private user queues
- Cross-account REST and WebSocket isolation
- Flyway database migrations with Hibernate schema validation
- Environment-based database configuration
- REST API documentation
- Automated backend controller tests
- Automated backend service tests
- GitHub Actions backend CI workflow

## Planned Features

- Board membership and shared-board access
- Owner-managed member addition and removal
- Shared-board authorization for columns, tasks, activity, and real-time updates
- Stronger frontend error handling
- Full-stack Docker setup
- Architecture diagrams

## Main Technologies

- Java
- Spring Boot
- Maven
- PostgreSQL
- Flyway
- React
- TypeScript
- WebSockets
- Git
- GitHub Actions
- Docker

## Software Engineering Concepts Demonstrated

This project is designed to demonstrate knowledge in:

1. Object-oriented programming
2. Parallel and concurrent computing concepts
3. Computer networks
4. Databases
5. Algorithms and data structures
6. Software development processes and tools
7. Research methodology

## Current Backend API Areas

The backend currently includes APIs for:

- public health checking
- public authentication registration and login
- JWT-protected user-specific board listing and creation
- owner-scoped board lookup, editing, and deletion
- owner-scoped board-column listing and creation
- owner-scoped task listing and creation
- owner-scoped task editing, deletion, and movement
- owner-scoped global and board-specific activity history

Missing resources and resources owned by another account use the same not-found behavior to avoid revealing whether another user's resource ID exists.

## Documentation

The project includes detailed engineering documentation:

- API documentation: `docs/api.md`
- Architecture documentation: `docs/architecture.md`
- Database schema documentation: `docs/database-schema.md`
- Docker setup documentation: `docs/docker.md`
- WebSocket design documentation: `docs/websocket-design.md`
- Design decisions: `DESIGN_DECISIONS.md`
- Research plan: `research/RESEARCH_PLAN.md`
- Experiment plan: `research/EXPERIMENT_PLAN.md`
- Experiment results: `research/EXPERIMENT_RESULTS.md`
- Final research report: `research/RESEARCH_REPORT.md`
- Research screenshot evidence: `research/evidence/README.md`

## Project Status

The backend foundation is implemented and tested.

The project currently has a Spring Boot backend with PostgreSQL integration, Flyway-managed schema migrations, REST APIs protected by JWT authentication, backend register/login authentication, BCrypt password hashing, persisted user accounts, user-owned boards, owner-scoped columns, tasks, and activity history, board creation, editing, and deletion, task creation, editing, deletion, and movement, structured API errors, authenticated WebSocket/STOMP connections, owner-specific real-time activity delivery, Docker PostgreSQL support, and GitHub Actions backend CI.

The React TypeScript frontend is implemented and connects to the backend authentication, board, column, task, activity, and WebSocket APIs. The frontend provides register/login UI, persists the auth session in localStorage, synchronizes login/logout across browser tabs, sends JWT bearer tokens with protected REST requests and STOMP connections, displays only boards owned by the signed-in user, allows boards, columns, and tasks to be managed from the browser, supports task movement through both a dropdown fallback and drag-and-drop with viewport auto-scroll, displays owner-scoped activity history, receives real-time updates through authenticated private user queues, refreshes the board list after board creation, editing, and deletion events, shows clear real-time connection states during live, reconnecting, offline, and error scenarios, and includes optional HTTP polling and manual refresh modes with request-count and last-checked metrics for synchronization comparison.

Current authenticated frontend-backend flow:

```text
React frontend
    |
    | JWT bearer token
    v
JWT-protected Spring Boot REST API
    |
    v
User-owned PostgreSQL data

React STOMP client
    |
    | JWT bearer token in STOMP CONNECT
    v
Authenticated Spring WebSocket connection
    |
    v
Private /user/queue activity destinations
```

The completed ownership and authenticated WebSocket milestone passes 81 backend tests. Frontend verification passes with zero lint warnings or errors and a successful production build.

Manual browser testing verified user-specific board lists, automatic board ownership, same-account cross-tab real-time updates, and cross-account REST and WebSocket isolation using two separate accounts.

The research part of the project is also complete for the current scope. The project includes a research plan, experiment plan, experiment results, final synchronization research report, and screenshot evidence for manual refresh, HTTP polling, WebSocket live updates, and WebSocket reconnect behavior.

The next major coding milestone is board membership: allowing owners to share boards with registered users while extending the existing board, column, task, activity, and real-time authorization rules to approved members.
