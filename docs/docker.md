# Docker Documentation

## Overview

This document explains the current Docker architecture and the planned full-stack containerization of the Real-Time Collaborative Engineering Board.

Docker currently provides a reproducible PostgreSQL development database through Docker Compose. The Spring Boot backend runs locally through Maven, and the React frontend runs locally through Vite.

Current Docker setup:

- PostgreSQL 17 runs in Docker
- PostgreSQL is exposed on host port `5433`
- PostgreSQL data is preserved in a named Docker volume
- Spring Boot runs locally through Maven
- React runs locally through Vite
- Flyway applies migrations `V1` through `V4`
- Hibernate validates the Flyway-managed schema
- the backend connects to Docker PostgreSQL through environment variables

The repository currently contains only the root `docker-compose.yml` for PostgreSQL. Backend and frontend Dockerfiles, `.dockerignore` files, and `.env.example` have not yet been created.

---

# Why Docker Is Used

Docker helps reduce environment setup problems.

Without Docker, each developer or environment may need to manually install and configure PostgreSQL.

With Docker Compose, PostgreSQL can be started using one command.

This makes the database setup more predictable and easier to reproduce.

---

# Current Docker Services

The current Docker Compose setup includes one service:

- postgres

The service is defined in:

```text
docker-compose.yml
```

The PostgreSQL container uses:

```text
postgres:17
```

Container name:

```text
engineering-board-postgres
```

---

# PostgreSQL Configuration

The Docker PostgreSQL service uses the same database credentials as the backend development configuration.

Database name:

```text
taskboard_db
```

Database user:

```text
taskboard_user
```

Database password:

```text
taskboard_password
```

Internal container port:

```text
5432
```

Host machine port:

```text
5433
```

---

# Why Port 5433 Is Used

A local PostgreSQL server may already use:

```text
localhost:5432
```

To avoid a port conflict, Docker PostgreSQL is exposed on:

```text
localhost:5433
```

Current database options:

```text
Local PostgreSQL:   localhost:5432
Docker PostgreSQL:  localhost:5433
```

The container still runs PostgreSQL internally on port `5432`.

Port mapping:

```text
5433:5432
```

---

# Starting Docker PostgreSQL

Start only the PostgreSQL service from the project root:

```bash
docker compose up -d postgres
```

The `-d` flag runs the container in detached mode.

Inspect the Compose services:

```bash
docker compose ps
```

Expected container name:

```text
engineering-board-postgres
```

Expected port mapping:

```text
0.0.0.0:5433->5432/tcp
```

---

# Checking PostgreSQL Readiness

Verify that Docker PostgreSQL is accepting connections:

```bash
docker exec engineering-board-postgres \
  pg_isready -U taskboard_user -d taskboard_db
```

Expected output:

```text
/var/run/postgresql:5432 - accepting connections
```

---

# Stopping Docker PostgreSQL

Stop and remove the Compose container and network:

```bash
docker compose down
```

The named database volume remains available.

The following destructive command also removes the database volume:

```bash
docker compose down -v
```

Do not use `docker compose down -v` unless permanent deletion of the development database is intended.

---

# Docker Volume

PostgreSQL data is stored in the named Docker volume:

```text
postgres_data
```

This volume preserves database data when the container is stopped or recreated.

The volume is defined in:

```text
docker-compose.yml
```

---

# Current Backend Database Connection

The backend uses environment-based database configuration.

Default datasource URL:

```text
jdbc:postgresql://localhost:5432/taskboard_db
```

Docker PostgreSQL datasource URL:

```text
jdbc:postgresql://localhost:5433/taskboard_db
```

Supported datasource environment variables:

```text
SPRING_DATASOURCE_URL
SPRING_DATASOURCE_USERNAME
SPRING_DATASOURCE_PASSWORD
```

Supported Flyway environment variable:

```text
SPRING_FLYWAY_BASELINE_ON_MIGRATE
```

Default values are defined in:

```text
backend/src/main/resources/application.properties
```

Run the backend against Docker PostgreSQL from the `backend` directory:

```bash
SPRING_DATASOURCE_URL=jdbc:postgresql://localhost:5433/taskboard_db \
SPRING_DATASOURCE_USERNAME=taskboard_user \
SPRING_DATASOURCE_PASSWORD=taskboard_password \
./mvnw spring-boot:run
```

Run the backend tests against Docker PostgreSQL:

```bash
SPRING_DATASOURCE_URL=jdbc:postgresql://localhost:5433/taskboard_db \
SPRING_DATASOURCE_USERNAME=taskboard_user \
SPRING_DATASOURCE_PASSWORD=taskboard_password \
./mvnw test
```

The complete backend test suite currently passes:

```text
Tests run: 136
Failures: 0
Errors: 0
Skipped: 0
BUILD SUCCESS
```

The frontend is verified separately with:

```text
32 passing tests across seven test files
0 lint warnings and 0 errors
successful production build
```

Separate backend and frontend GitHub Actions workflows are configured. Remote workflow execution has not yet been verified because the repository is not connected to GitHub.

---

# Flyway Schema Management

Flyway manages the PostgreSQL schema used by the application.

Current migrations:

```text
V1__initial_schema.sql
V2__add_board_ownership.sql
V3__rename_activity_owner_to_actor.sql
V4__add_board_members.sql
```

The existing development database was baselined at version `1`.

Migration responsibilities:

- version `2` added authoritative board ownership and the original activity-owner relationship
- version `3` renamed activity ownership to actor attribution
- version `4` added shared-board membership, foreign keys, cascade behavior, a uniqueness constraint, and a member lookup index

The current schema supports authoritative board ownership, shared-board collaboration, and actor-attributed activity history.

Hibernate validates the migrated schema:

```properties
spring.jpa.hibernate.ddl-auto=validate
```

Normal startup does not require:

```text
SPRING_FLYWAY_BASELINE_ON_MIGRATE=true
```

That setting was used only for the first controlled baseline of the existing non-empty database. The Flyway history table now exists, so later startup validates the recorded migrations normally.

The Docker named volume preserves both application data and `flyway_schema_history`.

---

# Current Docker Compose File

The current Docker Compose file defines PostgreSQL only.

Current service:

```text
postgres
```

Future services may include:

```text
backend
frontend
```

---

# Current Full-Stack Local Development Flow

The current local development setup uses Docker for PostgreSQL, while the backend and frontend run directly on the developer machine.

Current local setup:

```text
React frontend:       http://localhost:5173
Spring Boot backend:  http://localhost:8080
Docker PostgreSQL:    localhost:5433
```

WebSocket/SockJS endpoint:

```text
http://localhost:8080/ws
```

Authenticated user destinations:

```text
/user/queue/activity
/user/queue/boards/{boardId}/activity
```

The frontend sends the JWT bearer token in the STOMP `CONNECT` headers. The backend authenticates the WebSocket principal and delivers relevant notifications through targeted private user destinations.

The React frontend uses the backend integrations to:

- register and sign in
- validate and persist the authenticated session
- clear malformed, expired, or backend-rejected sessions
- send JWT bearer tokens with protected REST requests
- load boards owned by or shared with the authenticated account
- create boards owned by the authenticated account
- edit and delete owned boards
- allow owners to list, add, and remove registered board members
- allow owners and approved members to collaborate on columns and tasks
- create, edit, reorder, and delete columns
- create, edit, move, and delete tasks
- load actor-attributed activity history
- connect to `/ws` with the JWT in the STOMP `CONNECT` headers
- receive participant-targeted board-list and selected-board events
- receive targeted `MEMBER_ADDED` and `MEMBER_REMOVED` notifications
- receive same-account and shared-member real-time updates
- prevent unrelated-account REST and WebSocket access

REST remains the source of persisted state. WebSocket notifications trigger immediate frontend updates or protected REST reloads.

A removed member loses backend access immediately. Automatic removal of the stale board card and selected-board shell remains a known frontend issue.

The backend connects to Docker PostgreSQL using explicit datasource environment variables:

```bash
SPRING_DATASOURCE_URL=jdbc:postgresql://localhost:5433/taskboard_db \
SPRING_DATASOURCE_USERNAME=taskboard_user \
SPRING_DATASOURCE_PASSWORD=taskboard_password \
./mvnw spring-boot:run
```

This setup keeps the database reproducible while allowing fast local development for the backend and frontend.

---

# Containerization Status

Currently implemented:

- root `docker-compose.yml`
- PostgreSQL 17 service
- named PostgreSQL data volume
- PostgreSQL readiness checks
- host port `5433`
- environment-based backend datasource configuration
- Flyway migration support
- Hibernate schema validation
- local Maven backend connected to Docker PostgreSQL
- local Vite frontend connected to the backend

Not yet implemented:

- backend Dockerfile
- frontend Dockerfile
- backend `.dockerignore`
- frontend `.dockerignore`
- `.env.example`
- backend service in Docker Compose
- frontend service in Docker Compose
- container-to-container backend database configuration
- frontend reverse-proxy or production-serving configuration
- Docker-based full-stack integration testing

---

# Planned Full-Stack Docker Architecture

Full-stack containerization will be added after application behavior and UI work are stable.

The intended architecture is:

```text
Browser
    |
    v
React frontend container
    |
    | REST and WebSocket communication
    v
Spring Boot backend container
    |
    | PostgreSQL protocol over the Compose network
    v
PostgreSQL database container
```

The intended reviewer workflow is:

```bash
docker compose up --build
```

The final setup should provide:

- one-command full-stack startup
- internal Compose networking
- environment-driven configuration
- persistent PostgreSQL storage
- backend health checks
- frontend access from the host browser
- clear startup and shutdown instructions
- reproducible behavior on a clean reviewer machine

Until those files are created and verified, the documented current workflow remains:

```text
PostgreSQL in Docker
Spring Boot through local Maven
React through local Vite
```
