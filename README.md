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
- Column creation inside boards through the REST API
- Column creation from the React frontend
- Column listing by board through the REST API
- Column display in the React frontend
- Task creation inside columns
- Task listing by column
- Task movement between columns
- Backend WebSocket/STOMP foundation
- Activity event broadcasting over WebSocket topics
- Activity history
- PostgreSQL persistence
- CORS configuration for local frontend integration
- Docker Compose PostgreSQL service
- Environment-based database configuration
- REST API documentation
- Automated backend controller tests
- Automated backend service tests
- GitHub Actions backend CI workflow

## Planned Features

- Task display in the React frontend
- Task creation from the browser
- Task movement UI
- Frontend WebSocket real-time integration
- Authentication and authorization
- User-specific boards
- Admin and user roles
- Task editing
- Task deletion
- Column reordering
- Stronger frontend error handling
- Full-stack Docker setup
- Architecture diagrams
- Research comparison between WebSockets and HTTP polling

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
- Boards
- Board columns
- Tasks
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

## Project Status

The backend foundation is implemented and tested.

The project currently has a Spring Boot backend with PostgreSQL integration, REST APIs, activity event history, task movement, structured API errors, WebSocket/STOMP foundations, Docker PostgreSQL support, and GitHub Actions backend CI.

The React TypeScript frontend has also been started. It currently connects to the backend board and column APIs, displays boards from PostgreSQL, allows new boards to be created from the browser, shows selected board details, displays board columns, and allows new columns to be created from the browser.

Current frontend-backend flow:

```text
React frontend
  -> Spring Boot REST API
  -> PostgreSQL database
```

The next frontend milestones are loading tasks inside columns, creating tasks from the browser, adding task movement UI, and connecting activity events through WebSocket subscriptions.
