# Docker Documentation

## Overview

This document explains how Docker is used in the Real-Time Collaborative Engineering Board project.

Docker is used to make the development environment more reproducible.

The first Docker setup in this project provides a PostgreSQL database using Docker Compose.

The backend can still be run locally using Maven during development.

Current Docker setup:

- PostgreSQL runs in Docker
- Spring Boot backend runs locally
- React frontend runs locally with Vite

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

    docker-compose.yml

The PostgreSQL container uses:

    image: postgres:17

Container name:

    engineering-board-postgres

---

# PostgreSQL Configuration

The Docker PostgreSQL service uses the same database credentials as the backend development configuration.

Database name:

    taskboard_db

Database user:

    taskboard_user

Database password:

    taskboard_password

Internal container port:

    5432

Host machine port:

    5433

---

# Why Port 5433 Is Used

The Mac already has a local PostgreSQL server running on:

    localhost:5432

To avoid a port conflict, Docker PostgreSQL is exposed on:

    localhost:5433

This means the project can support both database options:

    Local PostgreSQL:
    localhost:5432

    Docker PostgreSQL:
    localhost:5433

The Docker container still runs PostgreSQL internally on port 5432.

The port mapping is:

    5433:5432

---

# Starting Docker PostgreSQL

To start the PostgreSQL container, run this command from the project root:

    docker compose up -d

The -d flag runs the container in detached mode, meaning it runs in the background.

After starting the container, check running containers with:

    docker ps

Expected container name:

    engineering-board-postgres

---

# Checking PostgreSQL Readiness

To verify that the Docker PostgreSQL database is accepting connections, run:

    docker exec engineering-board-postgres pg_isready -U taskboard_user -d taskboard_db

Expected output:

    /var/run/postgresql:5432 - accepting connections

---

# Stopping Docker PostgreSQL

To stop the Docker PostgreSQL container, run this command from the project root:

    docker compose down

This stops and removes the container and network.

The database volume is kept unless the -v flag is used.

Do not use this command unless you intentionally want to delete the database volume:

    docker compose down -v

---

# Docker Volume

The PostgreSQL data is stored in a Docker volume:

    postgres_data

This volume keeps database data even if the container is stopped and recreated.

The volume is defined in:

    docker-compose.yml

---

# Current Backend Database Connection

The backend uses environment-friendly database configuration.

The default local development database URL is:

    jdbc:postgresql://localhost:5432/taskboard_db

This means that if no environment variables are provided, the backend connects to the local PostgreSQL server on port 5432.

The Docker PostgreSQL database is available at:

    jdbc:postgresql://localhost:5433/taskboard_db

To run the backend against Docker PostgreSQL, use:

    SPRING_DATASOURCE_URL=jdbc:postgresql://localhost:5433/taskboard_db ./mvnw spring-boot:run

The backend supports the following environment variables:

    SPRING_DATASOURCE_URL
    SPRING_DATASOURCE_USERNAME
    SPRING_DATASOURCE_PASSWORD

Default values are defined in:

    backend/src/main/resources/application.properties

This allows the backend to switch between:

- local PostgreSQL
- Docker PostgreSQL
- GitHub Actions PostgreSQL
- future production database configuration

---

# Current Docker Compose File

The current Docker Compose file defines PostgreSQL only.

Current service:

    postgres

Future services may include:

    backend
    frontend

---

# Current Full-Stack Local Development Flow

The current local development setup uses Docker for PostgreSQL, while the backend and frontend run directly on the developer machine.

Current local setup:

```text
React frontend:       http://localhost:5173
Spring Boot backend:  http://localhost:8080
Docker PostgreSQL:    localhost:5433
```

WebSocket endpoint:

```text
http://localhost:8080/ws
```

Board-specific activity topic:

```text
/topic/boards/{boardId}/activity
```

The React frontend currently calls the backend board, column, task, task movement, activity, and WebSocket/STOMP integrations to:

- load boards from PostgreSQL
- create new boards from the browser
- load columns for a selected board
- create new columns from the browser
- load tasks inside board columns
- create new tasks from the browser
- move tasks between columns from the browser
- load board-specific activity history from PostgreSQL
- receive board-specific activity updates in real time through WebSocket subscriptions

The backend connects to Docker PostgreSQL by overriding the datasource URL:

```bash
SPRING_DATASOURCE_URL=jdbc:postgresql://localhost:5433/taskboard_db ./mvnw spring-boot:run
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

    React frontend container
        |
        v
    Spring Boot backend container
        |
        v
    PostgreSQL database container

The final goal is to make the full application start with:

    docker compose up

This will make the project easier to run on another machine.
