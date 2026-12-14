# Kolo

Kolo is a full-stack real-time collaborative task board built with React, TypeScript, Spring Boot, PostgreSQL, WebSocket/STOMP, and Docker. It combines authenticated board collaboration, participant-targeted real-time synchronization, ordered task workflows, workspace search, actor-attributed activity history, and a deterministic reviewer demo.

## Project Goal

Kolo demonstrates professional full-stack software engineering through a browser-based collaboration system with a clear ownership model, secure shared access, persistent data, real-time communication, automated verification, and reproducible containerized startup.

Registered accounts can create private boards, share selected boards with other registered accounts, organize columns and tasks, search accessible workspace content, update profile display names, and collaborate across browser sessions in real time. Board owners retain administrative control over board settings and membership, approved members can collaborate on shared workflow content, and unrelated accounts remain isolated from protected data and real-time events.

## Current Features

### Product Experience

- Kolo product identity across authentication and authenticated workspace views
- Responsive Login and Registration interface
- Public account registration and login through the Spring Boot authentication API
- BCrypt password hashing and JWT bearer-token authentication
- Valid-session restoration from `localStorage`
- Automatic cleanup of malformed, expired, and backend-rejected sessions
- Scheduled logout when an active JWT reaches expiration
- Cross-tab login and logout synchronization
- Focused account profile dialog
- Authenticated display-name updates through `PATCH /api/users/me`
- Current display names in historical Activity presentation after profile changes
- Inline validation and request errors near the initiating controls
- Application-level success notifications with create, update, move, and delete variants
- Five-second success-notification dismissal and replacement by newer notifications
- Account-level workspace statistics showing totals for accessible boards, columns, and tasks
- Responsive desktop, tablet, and mobile layouts
- Accessible focus handling, keyboard interaction, reduced-motion support, and styled scroll containers

### Workspace Search

- Authenticated workspace search through `GET /api/search`
- Case-insensitive matching across accessible workspace content
- Searchable board names and descriptions
- Searchable column names
- Searchable task titles and descriptions
- Collaborator context included in board search results
- Grouped Boards, Columns, and Tasks result sections
- All, Boards, Columns, and Tasks filters
- Debounced search requests
- Keyboard navigation with arrow keys and Enter
- Escape dismissal and focus restoration
- `Command + K` or `Control + K` search access
- Search-result navigation to the exact matching board, column, or task
- Temporary silver destination highlighting with keyboard focus, asynchronous loading support, and reduced-motion accessibility
- Search results restricted to boards owned by or shared with the authenticated account

### Boards and Membership

- Creation and listing of authenticated user-owned boards
- Owned and shared board presentation
- Board lookup for authorized owners and members
- Owner-only board editing and deletion
- Owner-managed membership through registered-account email addresses
- Owner-only member listing, addition, and removal
- Owner-or-member collaboration on shared board content
- Automatic board-list synchronization after membership changes
- Automatic removal of revoked boards from the affected account's board list
- Automatic clearing of selected-board state when access is revoked
- Immediate backend access revocation after membership removal
- Unrelated-account isolation with identical not-found behavior for missing and inaccessible resources
- Persisted `MEMBER_ADDED` and `MEMBER_REMOVED` Activity events
- Membership success notifications and actor-first Activity presentation

### Columns and Tasks

- Column creation, listing, editing, positioning, and deletion
- Detailed column Activity messages for name changes, position changes, or both
- Explicit deletion of tasks contained in a deleted column
- Task creation, listing, editing, movement, ordering, and deletion
- Cross-column drag-and-drop movement
- Move-to-column dropdown fallback
- Viewport auto-scroll during drag operations
- Same-column task ordering through Move up and Move down controls
- Contiguous zero-based task positions after creation, movement, reordering, and deletion
- Position clamping for task movement requests
- A shared backend movement contract for drag-and-drop, dropdown movement, and same-column ordering
- Consistent task-movement success feedback
- Owner-or-member authorization for all collaborative column and task operations

### Activity and Real-Time Collaboration

- Persisted actor-attributed Activity history
- Global Activity restricted to boards accessible to the authenticated account
- Board-specific Activity for authorized owners and members
- Activity filtering for task, column, and membership events
- Actor-first human-readable Activity presentation
- Current actor display-name resolution for historical Activity
- Persisted board, column, task, and membership event types
- Authenticated WebSocket/STOMP connections
- JWT validation for STOMP `CONNECT` frames
- Participant-targeted private user destinations
- Account-specific `/user/queue/activity` subscription
- Board-specific `/user/queue/boards/{boardId}/activity` subscription
- Same-account cross-tab synchronization
- Shared-member real-time synchronization
- Unrelated-account WebSocket isolation
- Real-time board-list, board-state, task-order, and Activity updates
- Connection states for Live, Connecting, Offline, and Connection issue
- Reconnect handling and duplicate-subscription prevention
- Optional HTTP polling and manual-refresh modes preserved for synchronization research comparison

### Persistence, Docker, and Verification

- PostgreSQL 17 persistence
- Flyway-managed schema migrations
- Hibernate schema validation
- Environment-based database configuration
- Three-service Docker Compose architecture
- PostgreSQL database container
- Java 21 Spring Boot backend container
- React production bundle served through Nginx
- Same-origin Nginx proxying for `/api` and `/ws`
- Health-gated service startup
- Persistent named PostgreSQL volume
- Non-root backend runtime
- Maven BuildKit dependency caching and download retries
- Docker-only `demo` Spring profile
- Deterministic transactional demo seeding
- Idempotent demo restart behavior
- BCrypt-hashed demo-account credentials
- Prepared shared and private demo workspaces
- Automated backend, frontend, security, repository, service, controller, and component tests
- Separate backend and frontend GitHub Actions workflow configurations

## Quick Start With Docker

Requirements:

- Docker Desktop or another Docker Compose-compatible environment
- Git

From the repository root:

```bash
docker compose up --build
```

After all three services become healthy, open:

```text
http://localhost:5173
```

The Docker environment starts:

```text
Frontend:    http://localhost:5173
Backend:     http://localhost:8080
PostgreSQL:  localhost:5433
```

The frontend uses Nginx to serve the production bundle and proxy same-origin `/api` and `/ws` traffic to the backend.

## Prepared Demo Access

On the signed-out Kolo screen, select:

```text
Want to explore first? View demo access
```

The dialog presents these Docker-only accounts:

```text
Demo Owner
Email:     owner@kolo.local
Password:  KoloDemo123!

Demo Collaborator
Email:     collaborator@kolo.local
Password:  KoloDemo123!
```

The prepared data includes:

- `Kolo Release Workspace`, shared between Demo Owner and Demo Collaborator
- `Owner Planning Notes`, visible only to Demo Owner
- ordered Backlog, In Progress, Review, and Done columns
- prepared tasks and actor-attributed Activity history
- a persisted shared-board membership

The credentials use the normal registration and login security path. The demo does not bypass JWT authentication or authorization.

For a real-time walkthrough:

1. Sign in as Demo Owner in one browser window.
2. Sign in as Demo Collaborator in a private window.
3. Open `Kolo Release Workspace` in both sessions.
4. Move or reorder a task in one session.
5. Observe the task order and Activity update in the other session without refreshing.
6. Confirm that Demo Collaborator cannot access `Owner Planning Notes` or owner-only membership controls.

The demo seeder runs only under the Docker `demo` profile. It initializes the complete prepared dataset transactionally when the demo accounts are absent and does not duplicate the dataset during normal restarts.

## Docker Lifecycle

Stop the stack while preserving PostgreSQL data:

```bash
docker compose down
```

Start the existing environment again:

```bash
docker compose up --build
```

Delete the PostgreSQL volume and recreate the deterministic demo from an empty database:

```bash
docker compose down -v
docker compose up --build
```

`docker compose down -v` is destructive. It deletes all PostgreSQL data stored in the Compose volume.

## Main Technologies

### Backend

- Java 21
- Spring Boot
- Spring Security
- Spring Data JPA
- Maven
- JJWT
- WebSocket/STOMP
- BCrypt
- PostgreSQL 17
- Flyway

### Frontend

- React
- TypeScript
- Vite
- SockJS
- STOMP.js
- Vitest
- React Testing Library
- user-event
- jest-dom
- jsdom
- Oxlint

### Infrastructure and Workflow

- Docker
- Docker Compose
- Nginx
- Git
- GitHub Actions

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

The backend exposes APIs for:

- public health checking
- public account registration and login
- authenticated display-name updates
- authenticated workspace search
- listing boards owned by or shared with the authenticated account
- creating boards owned by the authenticated account
- board lookup for authorized owners and members
- owner-only board editing and deletion
- owner-only membership listing, addition, and removal
- owner-or-member column creation, listing, editing, positioning, and deletion
- owner-or-member task creation, listing, editing, movement, ordering, and deletion
- authenticated global Activity history
- owner-or-member board-specific Activity history

The current API is organized into these route areas:

- `/api/health` for public service health
- `/api/auth` for public registration and login
- `/api/users/me` for authenticated profile updates
- `/api/search` for authenticated workspace search
- `/api/boards` for boards, membership, columns, and board-specific Activity
- `/api/columns` for column-level task creation and retrieval
- `/api/tasks` for task editing, movement, ordering, and deletion
- `/api/activity` for authenticated global Activity history

The complete method-by-method contract, request bodies, response examples, validation rules, and authorization requirements are documented in `docs/api.md`.

The task-movement endpoint supports cross-column movement and same-column ordering while preserving contiguous task positions.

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

Kolo is complete for its current portfolio scope.

The Spring Boot backend provides JWT-protected REST APIs, registered user accounts, mutable display names, authenticated workspace search, authoritative board ownership, owner-managed membership, owner-or-member collaboration access, normalized task ordering, actor-attributed Activity history, and participant-targeted WebSocket notifications.

The React TypeScript frontend provides the final Kolo authentication experience, persisted session handling, account profile management, workspace search, owned and shared boards, membership controls, board and column management, complete task workflows, Activity filtering and presentation, operation feedback, and responsive real-time collaboration.

The Docker environment provides one-command startup for PostgreSQL, the backend, and the production Nginx frontend. The Docker-only demonstration profile creates two authenticated accounts, a shared release workspace, a private owner board, ordered workflow content, and seeded Activity history. Normal restarts preserve the dataset without duplication.

### Verification

Current automated verification:

```text
Backend tests:       168 passed
Backend failures:    0
Backend errors:      0
Backend skipped:     0

Frontend test files: 25 passed
Frontend tests:      291 passed
Frontend lint:       0 warnings and 0 errors
Production build:    successful
```

Current authenticated collaboration flow:

```text
React browser client
    |
    | JWT bearer token
    v
Nginx same-origin proxy
    |
    v
Spring Security and JWT authentication
    |
    v
Owner-only or owner-or-member authorization
    |
    v
Flyway-managed PostgreSQL state

Authenticated STOMP client
    |
    | JWT bearer token in STOMP CONNECT
    v
WebSocketAuthenticationInterceptor
    |
    v
Participant-targeted private user destinations
    |
    v
Authorized sessions receive real-time notifications
    |
    v
Protected REST requests refresh authoritative state
```

Manual and automated acceptance testing has verified:

- real JWT login for Demo Owner and Demo Collaborator
- owned, shared, and private-board authorization boundaries
- owner-only board and membership administration
- owner-or-member column and task collaboration
- persisted membership addition and removal Activity
- automatic revoked-board cleanup
- contiguous same-column task ordering
- current display names in historical Activity
- authenticated workspace-search isolation
- same-account and shared-member real-time synchronization
- unrelated-account REST and WebSocket isolation
- healthy PostgreSQL, backend, and frontend containers
- deterministic demo restart behavior
- desktop, tablet, and mobile presentation

The synchronization research remains complete for its original scope. The research documents and screenshots preserve the historical comparison of manual refresh, HTTP polling, WebSocket live updates, and WebSocket reconnect behavior. Authentication, membership, participant-targeted delivery, workspace search, profile updates, normalized ordering, and the Docker demo were implemented and verified after the original experiment.
