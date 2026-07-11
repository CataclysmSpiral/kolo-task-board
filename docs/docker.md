# Docker Documentation

## Overview

This document explains how Docker is used in the Real-Time Collaborative Engineering Board project.

Docker provides a reproducible PostgreSQL development database through Docker Compose. The Spring Boot backend and React frontend currently run directly on the development machine.

Current Docker setup:

- PostgreSQL 17 runs in Docker;
- PostgreSQL is exposed on host port `5433`;
- Spring Boot runs locally through Maven;
- React runs locally through Vite;
- Flyway manages database schema migrations;
- Hibernate validates the Flyway-managed schema;
- the backend connects to Docker PostgreSQL through environment variables.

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

The completed ownership and authenticated WebSocket milestone currently passes:

```text
Tests run: 81
Failures: 0
Errors: 0
Skipped: 0
BUILD SUCCESS
```

---

# Flyway Schema Management

Flyway manages the PostgreSQL schema used by the application.

Current migrations:

```text
V1__initial_schema.sql
V2__add_board_ownership.sql
```

The existing development database was baselined at version `1`. Version `2` added mandatory ownership to boards and activity events, backfilled existing rows, and added ownership constraints and indexes.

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

The frontend sends the JWT bearer token in the STOMP `CONNECT` headers. The backend authenticates the WebSocket principal and sends activity only to sessions associated with the event owner.

The React frontend uses the backend integrations to:

- register and log in;
- send JWT bearer tokens with protected REST requests;
- load only boards owned by the authenticated user;
- create boards owned by the authenticated user;
- edit and delete owned boards;
- load and create columns within owned boards;
- load, create, edit, move, and delete tasks within owned boards;
- load owner-scoped activity history;
- connect to `/ws` with the JWT in the STOMP `CONNECT` headers;
- receive owner-specific board-list and selected-board events;
- receive same-account cross-tab updates;
- prevent cross-account WebSocket event delivery.

The backend connects to Docker PostgreSQL using explicit datasource environment variables:

```bash
SPRING_DATASOURCE_URL=jdbc:postgresql://localhost:5433/taskboard_db \
SPRING_DATASOURCE_USERNAME=taskboard_user \
SPRING_DATASOURCE_PASSWORD=taskboard_password \
./mvnw spring-boot:run
```

This setup keeps the database reproducible while allowing fast local development for the backend and frontend.

---

# Planned Docker Improvements

Planned Docker improvements include:

- backend Dockerfile
- frontend Dockerfile
- full-stack docker-compose.yml
- backend Dockerfile environment variable wiring
- .env.example file
- Docker-based local development instructions
- Docker-based integration testing setup

---

# Intended Future Full-Stack Docker Setup

The future full Docker setup may include:

```text
React frontend container
    |
    v
Spring Boot backend container
    |
    v
PostgreSQL database container
```

The final goal is to start the full application with:

```bash
docker compose up
```

This will make the project easier to run on another machine.
