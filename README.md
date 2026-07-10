# Real-Time Collaborative Engineering Board

A full-stack collaborative engineering workflow board with real-time collaboration foundations, activity history, PostgreSQL persistence, and a tested Spring Boot backend.

## Project Goal

The goal of this project is to demonstrate software engineering knowledge through a browser-based collaborative workflow system.

Users will be able to create boards, create columns, add tasks, move tasks between columns, and later see updates in real time across multiple browser sessions.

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
- Backend WebSocket/STOMP foundation
- Activity event broadcasting over WebSocket topics
- Activity history
- Board update and board delete activity events
- Task update and task delete activity events
- Activity feed display in the React frontend
- Board-specific activity history in the browser
- Frontend WebSocket real-time activity updates
- Board-specific WebSocket activity subscriptions
- Real-time board refresh after activity events
- Real-time connection status display with Live, Connecting, Offline, and Connection issue states
- Optional HTTP polling mode for synchronization comparison
- Polling request count and last-checked activity metrics
- Manual refresh baseline mode for synchronization comparison
- PostgreSQL persistence
- CORS configuration for local frontend integration
- Docker Compose PostgreSQL service
- Spring Security and JWT authentication foundation
- Backend user registration through the REST API
- Backend user login through the REST API
- Frontend register/login authentication UI
- JWT bearer token generation for successful register/login
- Frontend auth session persistence with localStorage
- Cross-tab login/logout synchronization for auth session changes
- BCrypt password hashing for registered accounts
- Structured authentication error responses for invalid credentials and duplicate emails
- Environment-based database configuration
- REST API documentation
- Automated backend controller tests
- Automated backend service tests
- GitHub Actions backend CI workflow

## Planned Features

- JWT-protected API routes
- User-specific boards
- Board ownership and access control
- Board membership support
- Stronger frontend error handling
- Full-stack Docker setup
- Architecture diagrams

## Main Technologies

- Java
- Spring Boot
- Maven
- PostgreSQL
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

- Health checking
- Authentication register/login
- Boards
- Board editing
- Board deletion
- Board columns
- Tasks
- Task editing
- Task deletion
- Task movement
- Activity history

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

The project currently has a Spring Boot backend with PostgreSQL integration, REST APIs, backend register/login authentication, JWT bearer token generation, BCrypt password hashing, persisted user accounts, activity event history, board creation, board editing, board deletion, task creation, task editing, task deletion, task movement, structured API errors, WebSocket/STOMP foundations, Docker PostgreSQL support, and GitHub Actions backend CI.

The React TypeScript frontend is implemented and currently connects to the backend authentication, board, column, task, activity, and WebSocket APIs. The frontend provides register/login UI, persists the auth session in localStorage, synchronizes login/logout across browser tabs, displays boards from PostgreSQL after login, allows new boards to be created from the browser, allows boards to be edited and deleted from the browser, shows selected board details, displays board columns, allows new columns to be created from the browser, displays tasks inside columns, allows new tasks to be created from the browser, allows tasks to be edited and deleted from the browser, allows tasks to be moved between columns from the browser using both a dropdown fallback and drag-and-drop with viewport auto-scroll, displays board-specific activity history, receives real-time board activity updates through WebSocket subscriptions, refreshes the board list after board creation, editing, and deletion events, shows clear real-time connection states during live, reconnecting, offline, and error scenarios, and includes optional HTTP polling and manual refresh modes with request-count and last-checked metrics for synchronization comparison.

Current frontend-backend flow:

```text
React frontend
  -> Spring Boot REST API
  -> PostgreSQL database
```

The research part of the project is also complete for the current scope. The project includes a research plan, experiment plan, experiment results, final synchronization research report, and screenshot evidence for manual refresh, HTTP polling, WebSocket live updates, and WebSocket reconnect behavior.

The next coding milestones are adding user-specific boards, protecting board APIs with JWT access control, improving board ownership and membership, and continuing frontend/backend hardening.
