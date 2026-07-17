# Real-Time Collaborative Engineering Board

A full-stack collaborative engineering workflow board with authenticated real-time collaboration, user-owned and shared boards, actor-attributed activity history, Flyway-managed PostgreSQL persistence, and tested Spring Boot and React TypeScript applications.

## Project Goal

The goal of this project is to demonstrate software engineering knowledge through a browser-based collaborative workflow system.

Registered users can create boards, share owned boards with other registered accounts, collaborate on columns and tasks, and receive authenticated real-time updates. Board owners retain administrative control over membership, while approved members receive collaboration access. Unrelated accounts remain isolated from board data, activity history, REST operations, and real-time events.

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
- Participant-targeted activity delivery through private user queues
- Activity history
- Board update and board delete activity events
- Task update and task delete activity events
- Activity feed display in the React frontend
- Board activity history for authorized owners and members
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
- Owner-or-member access control for shared board collaboration
- Authenticated STOMP/WebSocket connections
- Authorized-participant real-time activity delivery through private user queues
- Cross-account REST and WebSocket isolation
- Flyway database migrations with Hibernate schema validation
- Environment-based database configuration
- REST API documentation
- Automated backend controller tests
- Automated backend service tests
- GitHub Actions backend CI workflow configuration
- Owner-managed board membership through registered-user email addresses
- Shared boards in the board lists of approved members
- Owner-or-member collaboration access for columns, tasks, and board activity
- Owner-only membership management
- Real-time membership addition and removal notifications
- Cross-account isolation for unrelated users
- Column editing and reordering through the REST API and React frontend
- Column deletion through the REST API and React frontend
- Explicit deletion of tasks contained in a deleted column
- Column update and deletion activity events
- Detailed column activity messages for name and position changes
- Activity actor identity in the frontend activity feed
- Automatic cleanup of malformed and expired frontend sessions
- Automatic logout when a stored token expires or a protected request returns HTTP 401
- Inline operation errors near the relevant forms and controls
- Application-level semantic success notifications
- Create, update, move, and delete notification variants
- Five-second success-notification dismissal
- Consistent movement feedback for dropdown and drag-and-drop task movement
- Vitest and React Testing Library frontend regression tests
- 32 passing frontend tests across seven test files
- GitHub Actions frontend CI workflow configuration

## Remaining Work

Current development priorities include:

- automatically closing and removing a selected shared board after the current account's membership is revoked
- recording membership additions and removals in board activity history
- completing the remaining planned features and final UI polish
- expanding frontend regression coverage alongside future features
- creating final architecture diagrams and supporting technical evidence
- containerizing the frontend and backend after application behavior is stable
- providing one-command full-stack startup for repository reviewers

Optional future production enhancements include rotated refresh tokens, richer board and task activity-change descriptions, an external message broker, and public deployment.

## Main Technologies

- Java
- Spring Boot
- Maven
- PostgreSQL
- Flyway
- React
- TypeScript
- Vite
- Vitest
- React Testing Library
- user-event
- jest-dom
- jsdom
- Oxc
- WebSocket/STOMP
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
- public account registration and login
- authenticated listing of owned and shared boards
- authenticated creation of boards owned by the current account
- board lookup for authorized owners and members
- owner-only board editing, deletion, and membership management
- owner-or-member column listing, creation, editing, reordering, and deletion
- owner-or-member task listing, creation, editing, movement, and deletion
- authenticated global and board-specific activity history
- owner-only member listing, addition by registered-user email address, and removal

Missing resources and resources inaccessible to the authenticated account use the same not-found behavior. This prevents unrelated accounts from discovering whether another account's numeric resource ID exists.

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

The application is under active development. Its core full-stack, authentication, shared-board collaboration, persistence, activity, real-time synchronization, and automated-testing foundations are implemented.

The Spring Boot backend provides JWT-protected REST APIs, registered user accounts, authoritative board ownership, owner-managed membership, owner-or-member collaboration access, actor-attributed activity history, and participant-aware WebSocket notifications. PostgreSQL persistence is managed through Flyway migrations, while Hibernate validates the migrated schema. The complete backend suite currently passes 136 tests.

The React TypeScript frontend provides authentication, session-expiration handling, owned and shared board lists, owner membership controls, board and column management, task workflows, actor-attributed activity history, semantic operation feedback, and authenticated real-time updates. Task movement supports both drag-and-drop and a dropdown fallback through the same backend and feedback path.

Frontend verification currently includes 32 passing tests across seven test files, zero lint warnings or errors, and a successful TypeScript production build. Separate backend and frontend GitHub Actions workflows are configured and will run after the repository is connected to GitHub. Remote workflow execution has not yet been verified.

Current authenticated collaboration flow:

```text
Board owner or approved member
    |
    | JWT bearer token
    v
JWT-protected Spring Boot REST API
    |
    v
Owner-or-member authorization
    |
    v
Flyway-managed PostgreSQL data

Authenticated React STOMP client
    |
    | JWT bearer token in STOMP CONNECT
    v
Authenticated Spring WebSocket connection
    |
    v
Private account and board-specific user destinations
    |
    v
Authorized participants receive real-time notifications
```

Three-account acceptance testing has been used to distinguish the board owner, an approved member, and an unrelated account. This testing verified shared collaboration and unrelated-account isolation.

One known frontend issue remains after membership removal. The backend rejects the removed account immediately, but the removed account can retain a stale selected-board shell and board card until manual refresh.

Membership additions and removals also still need persisted activity-history records. Operation-success feedback for membership and other board workflows is implemented separately from activity history.

The synchronization research remains complete for its original scope. The research documents and screenshots preserve the original comparison of manual refresh, HTTP polling, WebSocket live updates, and WebSocket reconnect behavior. Later authentication, membership, and participant-isolation work is documented as post-experiment product evolution rather than being presented as part of the original experiment.
