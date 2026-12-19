<p align="center">
  <img src="frontend/public/favicon.svg" width="72" height="72" alt="Kolo logo">
</p>

<h1 align="center">Kolo</h1>

<p align="center">
  A real-time collaborative task board with shared workspaces, role-based access and live synchronization.
</p>

<p align="center">
  <a href="https://github.com/CataclysmSpiral/kolo-task-board/actions/workflows/backend-ci.yml"><img src="https://github.com/CataclysmSpiral/kolo-task-board/actions/workflows/backend-ci.yml/badge.svg" alt="Backend CI"></a>
  <a href="https://github.com/CataclysmSpiral/kolo-task-board/actions/workflows/frontend-ci.yml"><img src="https://github.com/CataclysmSpiral/kolo-task-board/actions/workflows/frontend-ci.yml/badge.svg" alt="Frontend CI"></a>
  <a href="LICENSE"><img src="https://img.shields.io/badge/license-MIT-blue" alt="MIT license"></a>
  <img src="https://img.shields.io/badge/Java-21-orange" alt="Java 21">
  <img src="https://img.shields.io/badge/React-19-61dafb" alt="React 19">
  <img src="https://img.shields.io/badge/PostgreSQL-17-336791" alt="PostgreSQL 17">
</p>

<p align="center">
  <img src="docs/screenshots/board-detail.png" alt="A Kolo board with four workflow columns" width="900">
</p>

<p align="center">
  <img src="docs/screenshots/realtime-sync.gif" alt="The owner reorders a task and the collaborator's board updates instantly" width="900">
  <br>
  <sub>The owner (left) reorders a task and the collaborator (right) sees it instantly, with no refresh.</sub>
</p>

Kolo lets registered users create boards, organize work in ordered columns and tasks, share a board with teammates, and watch every change appear in all open sessions without refreshing. Board owners control settings and membership, members collaborate on the content, and everyone else is locked out, both in the REST API and on the WebSocket.

It is a full-stack project built with **React, TypeScript, Spring Boot, PostgreSQL, WebSocket/STOMP and Docker**, with automated tests, CI, and a one-command demo environment.

## Quick start

Requirements: Docker Desktop (or Docker Engine with Compose v2) and Git.

```bash
git clone https://github.com/CataclysmSpiral/kolo-task-board.git
cd kolo-task-board
docker compose up --build
```

When all three services are healthy, open **http://localhost:5173**.

| Service | Address | Notes |
| --- | --- | --- |
| Frontend (Nginx) | http://localhost:5173 | Serves the production bundle and proxies `/api` and `/ws` |
| Backend (Spring Boot) | http://localhost:8080 | Health check at `/api/health` |
| PostgreSQL 17 | localhost:5433 | Database `taskboard_db`, user `taskboard_user` |

### Demo accounts

On the sign-in screen, select **View demo access**, or use these accounts directly:

| Role | Email | Password |
| --- | --- | --- |
| Demo Owner | `owner@kolo.local` | `KoloDemo123!` |
| Demo Collaborator | `collaborator@kolo.local` | `KoloDemo123!` |

The demo data contains `Kolo Release Workspace`, shared between both accounts, and `Owner Planning Notes`, visible only to the owner. Both have ordered columns, tasks and Activity history. The demo accounts use the normal registration and login path. There is no authentication bypass.

### Two-minute tour

1. Sign in as **Demo Owner** in one browser window.
2. Sign in as **Demo Collaborator** in a private window.
3. Open `Kolo Release Workspace` in both windows.
4. Move or reorder a task in one window. The task order and the Activity feed update in the other window without a refresh.
5. As the collaborator, notice that `Owner Planning Notes` and the owner-only controls (Add member, edit, delete) are not available.
6. Press `Cmd + K` or `Ctrl + K` to search boards, columns and tasks. Selecting a result takes you to the exact item and highlights it.

### Stopping and resetting

```bash
docker compose down        # stop, keep the database
docker compose up --build  # start again
docker compose down -v     # stop and DELETE all data
```

## Screenshots

| Sign in | Create account |
| --- | --- |
| ![Sign in](docs/screenshots/signin.png) | ![Create account](docs/screenshots/register.png) |

| Demo access | Workspace search |
| --- | --- |
| ![Demo access dialog](docs/screenshots/demo-access.png) | ![Workspace search](docs/screenshots/search.png) |

| Boards and workspace totals | Board activity |
| --- | --- |
| ![Boards page](docs/screenshots/boards.png) | ![Board activity feed](docs/screenshots/activity.png) |

**Owner and collaborator at the same time.** The collaborator (right) sees the same board marked as shared, without the owner-only controls:

![Owner and collaborator views](docs/screenshots/collaboration.png)

## Highlights

- **Authentication:** registration and login with BCrypt-hashed passwords and JWT bearer tokens. Sessions are restored on reload, expire after six hours, and are cleaned up on expiry or rejection.
- **Ownership and sharing:** the owner edits or deletes a board and manages its members. Members collaborate on columns and tasks. Unrelated accounts get the same "not found" response for missing and for inaccessible resources.
- **Columns and tasks:** drag and drop between columns, a Move to dropdown, and Move up and Move down controls. The backend keeps positions contiguous after every change.
- **Real-time collaboration:** authenticated STOMP over WebSocket with private per-user queues, so only authorized participants receive events. Reconnects do not create duplicate subscriptions.
- **Activity history:** persisted, actor-attributed events with filters and current display names.
- **Workspace search:** debounced search across boards, columns and tasks, keyboard navigable, with exact-destination highlighting.
- **Workspace totals:** accessible boards, columns and tasks at a glance, refreshed live.
- **Interface:** responsive across desktop, tablet and mobile, with keyboard support, focus management and reduced-motion support.
- **Quality:** 168 backend tests, 291 frontend tests, lint, and two GitHub Actions workflows.

The complete list is in [docs/features.md](docs/features.md).

## Architecture

```mermaid
flowchart LR
    Browser["React + TypeScript app<br/>(browser)"]
    Nginx["Nginx<br/>serves the bundle, proxies /api and /ws"]

    subgraph Backend["Spring Boot backend"]
        Security["Spring Security<br/>JWT filter + STOMP authentication"]
        Controllers["REST controllers"]
        Services["Services<br/>ownership and membership rules"]
        Broker["STOMP broker<br/>private user queues"]
    end

    DB[("PostgreSQL 17<br/>Flyway migrations")]

    Browser -->|"REST + JWT"| Nginx
    Browser <-->|"WebSocket / STOMP"| Nginx
    Nginx --> Security
    Security --> Controllers --> Services --> DB
    Services -->|"activity events"| Broker
    Broker -->|"/user/queue/..."| Nginx
```

**How a change reaches other users.** REST stays the source of truth. WebSocket events only tell clients that something changed, and clients then reload the protected REST resources:

```mermaid
sequenceDiagram
    participant A as Owner's browser
    participant API as Spring Boot API
    participant DB as PostgreSQL
    participant B as Collaborator's browser

    A->>API: PATCH /api/tasks/{id}/move (JWT)
    API->>DB: Save task positions and Activity event
    API-->>B: STOMP event on /user/queue/boards/{boardId}/activity
    API-->>A: STOMP event (other tabs of the same account)
    B->>API: GET columns and tasks (JWT)
    API-->>B: Authoritative board state
```

**Access rule.** An account can see a board if it owns it or is a member of it. The board list, workspace search and workspace totals all use this one rule, and events are delivered only to accounts that pass it.

Design decisions and their reasoning are recorded in [DESIGN_DECISIONS.md](DESIGN_DECISIONS.md).

## Technology

| Area | Technologies |
| --- | --- |
| Backend | Java 21, Spring Boot, Spring Security, Spring Data JPA, JJWT, WebSocket/STOMP, Maven |
| Database | PostgreSQL 17, Flyway migrations, Hibernate schema validation |
| Frontend | React 19, TypeScript, Vite, SockJS, STOMP.js |
| Testing | JUnit and Spring Boot Test, Vitest, React Testing Library, user-event, jsdom |
| Tooling | Docker, Docker Compose, Nginx, GitHub Actions, Oxlint |

## Development

### Run the tests

Backend. This uses an isolated `taskboard_test` database inside the Compose PostgreSQL, so tests never touch your demo data:

```bash
docker compose up -d postgres
./backend/run-tests-local.sh
```

Frontend (Node.js 22 or newer):

```bash
cd frontend
npm ci
npm test
npm run lint
npm run build
```

GitHub Actions runs the same checks on every push and pull request to `main`.

### Run without Docker

```bash
docker compose up -d postgres
cd backend
SPRING_DATASOURCE_URL=jdbc:postgresql://localhost:5433/taskboard_db ./mvnw spring-boot:run
```

```bash
cd frontend
npm ci
npm run dev
```

The frontend calls `http://localhost:8080` unless `VITE_API_BASE_URL` is set. See [frontend/README.md](frontend/README.md) for details.

Notes:

- If the Docker stack is running, stop its app containers first with `docker compose stop backend frontend`. They use the same ports (8080 and 5173).
- The demo accounts are only created when the backend runs with the `demo` profile. Put `SPRING_PROFILES_ACTIVE=demo` in front of the backend command to create them, or register your own account in the app.

### Project structure

```text
kolo-task-board/
├── backend/               Spring Boot API, migrations, tests
├── frontend/              React + TypeScript app, Nginx image
├── docs/                  Documentation and screenshots
├── research/              Real-time sync experiment and report
├── .github/workflows/     Backend and frontend CI
├── DESIGN_DECISIONS.md    Architecture decision log
└── docker-compose.yml     PostgreSQL, backend and frontend
```

## API overview

| Area | Routes |
| --- | --- |
| Health | `GET /api/health` |
| Authentication | `POST /api/auth/register`, `POST /api/auth/login` |
| Account | `PATCH /api/users/me` |
| Search | `GET /api/search?q=` |
| Workspace totals | `GET /api/workspace/summary` |
| Boards and members | `/api/boards`, including members, columns and board Activity |
| Columns | `/api/columns` for column-level task creation and listing |
| Tasks | `/api/tasks`, including `PATCH /api/tasks/{id}/move` |
| Activity | `GET /api/activity` |

Every route except health, registration and login requires a JWT. The full contract, with request bodies, responses and validation rules, is in [docs/api.md](docs/api.md).

## Documentation

- [API reference](docs/api.md)
- [Architecture](docs/architecture.md)
- [Database schema](docs/database-schema.md)
- [Docker setup](docs/docker.md)
- [WebSocket design](docs/websocket-design.md)
- [Feature list](docs/features.md)
- [Design decisions](DESIGN_DECISIONS.md)
- [Frontend guide](frontend/README.md)
- Research: [plan](research/RESEARCH_PLAN.md), [experiment plan](research/EXPERIMENT_PLAN.md), [results](research/EXPERIMENT_RESULTS.md), [report](research/RESEARCH_REPORT.md), [screenshot evidence](research/evidence/README.md)

## Verification

Last verified on 14 December 2026:

```text
Backend tests:        168 passed, 0 failures, 0 errors
Frontend test files:  25 passed
Frontend tests:       291 passed
Frontend lint:        0 warnings, 0 errors
Production build:     successful
```

<details>
<summary>What has been verified manually and automatically</summary>

- real JWT login for Demo Owner and Demo Collaborator
- owned, shared and private board authorization boundaries
- owner-only board and membership administration
- owner-or-member column and task collaboration
- persisted membership addition and removal Activity
- automatic cleanup of revoked boards
- contiguous same-column task ordering
- current display names in historical Activity
- workspace search isolation between accounts
- same-account and shared-member real-time synchronization
- REST and WebSocket isolation for unrelated accounts
- healthy PostgreSQL, backend and frontend containers
- deterministic demo restart behavior
- desktop, tablet and mobile presentation

</details>

## Security notes

Kolo is verified in a local Docker Compose environment. Treat that setup as a demonstration, not a production deployment.

- The demo accounts and demo data exist only because `docker-compose.yml` starts the backend with the `demo` profile.
- `APP_JWT_SECRET` in `docker-compose.yml`, the fallback secret in `JwtService` and the database credentials are development values that are public in this repository. For any real deployment, set your own long random secret (for example `openssl rand -base64 48`), use your own database credentials, and remove the demo profile.
- Passwords are stored as BCrypt hashes, and all protected routes and WebSocket connections require a valid JWT.
- The backend logs a startup warning when it runs on one of the public demo secrets.
- Known limitations for a production setting: there is no rate limiting on login or API requests, no Content-Security-Policy header, and the login token is kept in browser storage. The backend uses Spring Boot 3.5.16, so plan an upgrade to a currently supported Spring Boot release before any real deployment.
- `npm audit` reported no known vulnerabilities in the frontend dependencies on 19 December 2026, and Dependabot alerts are enabled on the repository.
- `docker compose down -v` deletes all database data.

## Engineering concepts demonstrated

Object-oriented design, concurrent and real-time communication, computer networks, relational databases, algorithms and data structures (normalized task ordering), software development processes and tooling, and research methodology.

## Research

The project began as a comparison of manual refresh, HTTP polling and WebSocket updates. The Activity feed still offers all three modes. The research documents preserve the original measurements. Authentication, membership, private queues, search, profile updates and the Docker demo were added and verified after the experiment.

## License

Released under the [MIT License](LICENSE).
