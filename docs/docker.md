# Kolo Docker Guide

## Overview

Kolo provides a complete three-service Docker Compose environment for local development, portfolio evaluation, and reproducible demonstration.

The Docker stack contains:

```text
PostgreSQL 17
Spring Boot backend
Nginx production frontend
```

The complete application starts from the repository root with:

```bash
docker compose up --build
```

After the services become healthy, open:

```text
http://localhost:5173
```

The Docker environment provides:

- persistent PostgreSQL storage;
- Flyway-managed schema initialization;
- a Java 21 Spring Boot backend;
- a production React build served by Nginx;
- same-origin `/api` and `/ws` proxying;
- health-gated service startup;
- a Docker-only `demo` Spring profile;
- deterministic demo accounts and workspaces;
- normal restart without duplicate demo data.

---

# Requirements

Install:

- Docker Desktop for macOS or Windows; or
- Docker Engine with Docker Compose on Linux;
- Git.

Verify that Docker is running:

```bash
docker info
```

A successful command prints Docker engine information.

On macOS, if the Docker daemon is not running:

```bash
open -a Docker
```

Wait until Docker Desktop reports that the engine is ready.

Then verify:

```bash
docker info >/dev/null && echo "Docker is ready"
```

Expected output:

```text
Docker is ready
```

A warning about the Docker Desktop seccomp profile may appear in some local environments. That warning does not prevent Kolo from running.

---

# Repository Location

The project repository used during development is:

```text
/Users/CataclysmVortex/Developer/saxion-portfolio/realtime-collaborative-task-board
```

Change to the repository root:

```bash
cd ~/Developer/saxion-portfolio/realtime-collaborative-task-board
```

All Docker Compose commands in this guide are run from the repository root.

---

# Docker Files

The Docker configuration consists of:

```text
docker-compose.yml
backend/Dockerfile
backend/.dockerignore
frontend/Dockerfile
frontend/.dockerignore
frontend/nginx.conf
```

Responsibilities:

| File | Responsibility |
|---|---|
| `docker-compose.yml` | Defines services, images, environment variables, ports, health dependencies, and persistent storage |
| `backend/Dockerfile` | Builds and runs the Spring Boot backend |
| `backend/.dockerignore` | Excludes unnecessary backend files from the build context |
| `frontend/Dockerfile` | Builds the React application and serves it with Nginx |
| `frontend/.dockerignore` | Excludes dependencies, generated files, and local configuration from the frontend build context |
| `frontend/nginx.conf` | Serves the single-page application and proxies `/api` and `/ws` |

---

# Compose Architecture

The root Compose file defines:

```text
postgres
backend
frontend
```

The resolved images are:

```text
postgres:17
kolo-backend:local
kolo-frontend:local
```

The configured container names are:

```text
kolo-postgres
kolo-backend
kolo-frontend
```

## High-Level Flow

```text
Browser
   |
   | http://localhost:5173
   v
kolo-frontend
Nginx on container port 80
   |
   | /api -> backend:8080
   | /ws  -> backend:8080
   v
kolo-backend
Spring Boot on container port 8080
   |
   | JDBC
   v
kolo-postgres
PostgreSQL on container port 5432
```

Host port mappings:

```text
Frontend:    localhost:5173 -> frontend:80
Backend:     localhost:8080 -> backend:8080
PostgreSQL:  localhost:5433 -> postgres:5432
```

The PostgreSQL host port is `5433` to avoid conflict with a locally installed PostgreSQL server that commonly uses `5432`.

---

# Service: PostgreSQL

## Image

```text
postgres:17
```

## Container

```text
kolo-postgres
```

## Environment

```text
POSTGRES_DB=taskboard_db
POSTGRES_USER=taskboard_user
POSTGRES_PASSWORD=taskboard_password
```

These values are local Docker demonstration credentials. They are not production secrets.

## Port

```text
Host:      5433
Container: 5432
```

Direct host connection URL:

```text
jdbc:postgresql://localhost:5433/taskboard_db
```

Backend-container connection URL:

```text
jdbc:postgresql://postgres:5432/taskboard_db
```

The backend uses the Compose service name `postgres`, not `localhost`, because the backend connects across the Compose network.

## Persistent Volume

PostgreSQL stores its data in:

```text
postgres_data
```

Container mount:

```text
/var/lib/postgresql/data
```

This named volume preserves:

- user accounts;
- boards;
- memberships;
- columns;
- tasks;
- Activity history;
- Flyway migration history;
- current demo state.

## Health Check

The PostgreSQL health check runs:

```bash
pg_isready -U taskboard_user -d taskboard_db
```

Configuration:

```text
interval:     5 seconds
timeout:      5 seconds
retries:      10
start period: 5 seconds
```

The backend does not start until PostgreSQL reports healthy.

---

# Service: Spring Boot Backend

## Image

```text
kolo-backend:local
```

## Container

```text
kolo-backend
```

## Port

```text
Host:      8080
Container: 8080
```

Direct backend URL:

```text
http://localhost:8080
```

Health endpoint:

```text
http://localhost:8080/api/health
```

## Runtime Environment

The backend receives:

```text
SPRING_PROFILES_ACTIVE=demo
SPRING_DATASOURCE_URL=jdbc:postgresql://postgres:5432/taskboard_db
SPRING_DATASOURCE_USERNAME=taskboard_user
SPRING_DATASOURCE_PASSWORD=taskboard_password
SPRING_FLYWAY_BASELINE_ON_MIGRATE=false
APP_JWT_SECRET=local-docker-demo-secret-key-for-kolo-jwt-change-before-production
APP_JWT_EXPIRATION_MILLIS=21600000
JAVA_OPTS=-XX:MaxRAMPercentage=75.0
```

## Docker-Only Demo Profile

The exact active-profile configuration is:

```text
SPRING_PROFILES_ACTIVE=demo
```

The `demo` profile enables `DemoDataSeeder`.

Normal non-Docker startup does not activate this profile unless the profile is explicitly configured.

## JWT Configuration

The Docker environment uses a local demonstration JWT secret:

```text
local-docker-demo-secret-key-for-kolo-jwt-change-before-production
```

This value is intentionally suitable only for local demonstration.

A production deployment must provide its own strong external secret.

The configured token lifetime is:

```text
21600000 milliseconds
```

Equivalent duration:

```text
6 hours
```

## Java Memory Configuration

The backend container uses:

```text
-XX:MaxRAMPercentage=75.0
```

This allows the JVM to size heap memory relative to the container memory limit.

## Health Check

The backend health check runs:

```bash
curl --fail --silent --show-error http://127.0.0.1:8080/api/health
```

Configuration:

```text
interval:     10 seconds
timeout:      5 seconds
retries:      10
start period: 20 seconds
```

The frontend service does not start until the backend reports healthy.

---

# Backend Dockerfile

The backend uses a multi-stage build.

## Build Stage

Base image:

```text
maven:3.9.9-eclipse-temurin-21
```

Working directory:

```text
/workspace
```

The Dockerfile copies `pom.xml` first and resolves dependencies before copying source code.

This order improves build caching because dependency resolution is reused when application source changes but `pom.xml` does not.

## BuildKit Maven Cache

Dependency resolution uses:

```text
--mount=type=cache,target=/root/.m2
```

The same cache mount is used during packaging.

This preserves the Maven repository between compatible BuildKit build layers and reduces repeated downloads.

## Maven Retry Configuration

Maven commands use:

```text
-Dmaven.wagon.http.retryHandler.count=5
```

This retries interrupted HTTP dependency downloads up to five times.

## Dependency Resolution

The dependency layer runs:

```bash
mvn -B -ntp \
  -Dmaven.wagon.http.retryHandler.count=5 \
  dependency:go-offline
```

Options:

```text
-B      batch mode
-ntp    disable transfer progress
```

## Application Packaging

The package layer runs:

```bash
mvn -B -ntp \
  -Dmaven.wagon.http.retryHandler.count=5 \
  package -DskipTests
```

Tests are skipped during image packaging because tests run separately in the verification workflow.

The build locates the executable JAR while excluding `.original` files and copies it to:

```text
/workspace/application.jar
```

## Runtime Stage

Base image:

```text
eclipse-temurin:21-jre-jammy
```

The runtime stage creates:

```text
Group: kolo
User:  kolo
```

The application runs as this non-root user.

Runtime working directory:

```text
/app
```

Runtime JAR:

```text
/app/application.jar
```

The entry point is:

```bash
exec java $JAVA_OPTS -jar /app/application.jar
```

Port:

```text
8080
```

---

# Backend Docker Ignore Rules

The backend build context excludes:

```text
target
*.class
.git
.gitignore
.idea
.vscode
*.iml
.DS_Store
*.log
.env
.env.*
README.md
```

This reduces the build context and prevents local configuration, logs, IDE files, generated classes, and environment files from entering the image build.

---

# Service: Nginx Frontend

## Image

```text
kolo-frontend:local
```

## Container

```text
kolo-frontend
```

## Port

```text
Host:      5173
Container: 80
```

Browser URL:

```text
http://localhost:5173
```

## Build Argument

The frontend build receives:

```text
VITE_API_BASE_URL=""
```

An empty API base URL makes the browser use relative same-origin paths.

Examples:

```text
/api/boards
/api/search
/ws
```

Nginx forwards those paths to the backend container.

## Frontend Health Check

The final frontend image contains:

```bash
wget --quiet --tries=1 --spider http://127.0.0.1/ || exit 1
```

Configuration:

```text
interval:     10 seconds
timeout:      3 seconds
retries:      5
start period: 5 seconds
```

---

# Frontend Dockerfile

The frontend uses a multi-stage build.

## Build Stage

Base image:

```text
node:22-alpine
```

Working directory:

```text
/workspace
```

The Dockerfile copies:

```text
package.json
package-lock.json
```

It then installs the exact locked dependency set:

```bash
npm ci
```

After dependencies are installed, the frontend source is copied and the production bundle is created:

```bash
npm run build
```

The output directory is:

```text
/workspace/dist
```

## Runtime Stage

Base image:

```text
nginx:1.27-alpine
```

The repository Nginx configuration is copied to:

```text
/etc/nginx/conf.d/default.conf
```

The production bundle is copied to:

```text
/usr/share/nginx/html
```

The runtime container exposes port:

```text
80
```

---

# Frontend Docker Ignore Rules

The frontend build context excludes:

```text
node_modules
dist
coverage
.git
.gitignore
.idea
.vscode
.DS_Store
*.log
npm-debug.log*
yarn-debug.log*
yarn-error.log*
.env
.env.*
README.md
```

The rule:

```text
!.env.example
```

allows a safe example environment file if the repository includes one.

---

# Nginx Architecture

## Server Configuration

Nginx listens on:

```text
IPv4 port 80
IPv6 port 80
```

Server tokens are disabled.

The document root is:

```text
/usr/share/nginx/html
```

The index file is:

```text
index.html
```

## Security Headers

Nginx adds:

```text
X-Content-Type-Options: nosniff
X-Frame-Options: DENY
Referrer-Policy: strict-origin-when-cross-origin
```

## REST Proxy

Requests under:

```text
/api/
```

are forwarded to:

```text
http://backend:8080
```

The proxy preserves:

- host information;
- real client IP;
- forwarded client chain;
- forwarded host;
- forwarded protocol.

Timeouts:

```text
connect timeout: 5 seconds
read timeout:    60 seconds
send timeout:    60 seconds
```

## WebSocket Proxy

Requests under:

```text
/ws/
```

are forwarded to:

```text
http://backend:8080
```

Nginx forwards the WebSocket upgrade headers:

```text
Upgrade
Connection: upgrade
```

WebSocket proxy buffering is disabled.

Timeouts:

```text
connect timeout: 5 seconds
read timeout:    1 hour
send timeout:    1 hour
```

The long read and send timeouts support persistent real-time connections.

## Static Assets

Requests under:

```text
/assets/
```

must resolve to an existing file.

Static assets receive:

```text
Cache-Control: public, max-age=31536000, immutable
```

Expiration:

```text
1 year
```

Vite produces content-hashed asset filenames, so long immutable caching is safe.

## HTML Cache Behavior

`index.html` receives:

```text
Cache-Control: no-store
```

This prevents stale application-shell HTML after a new frontend build.

## Single-Page Application Fallback

For normal frontend routes, Nginx uses:

```text
try_files $uri $uri/ /index.html
```

This allows browser refresh on client-side routes without returning an Nginx 404.

---

# Health-Gated Startup

Compose dependencies use service health rather than only container startup.

The sequence is:

```text
postgres container starts
    |
    v
PostgreSQL health check passes
    |
    v
backend container starts
    |
    v
Flyway applies or validates migrations
    |
    v
Hibernate validates the schema
    |
    v
demo seeder runs
    |
    v
backend health check passes
    |
    v
frontend container starts
    |
    v
Nginx health check passes
```

This prevents:

- the backend from connecting before PostgreSQL is ready;
- the frontend from becoming the primary entry point before the backend is healthy.

---

# One-Command Startup

From the repository root:

```bash
docker compose up --build
```

This command:

1. starts PostgreSQL;
2. builds the backend image;
3. starts the backend after PostgreSQL is healthy;
4. builds the frontend image;
5. starts the frontend after the backend is healthy;
6. creates the named volume if necessary;
7. applies Flyway migrations;
8. validates Hibernate mappings;
9. seeds the Docker demo when appropriate.

To run in detached mode:

```bash
docker compose up -d --build
```

To start already-built images without rebuilding:

```bash
docker compose up -d
```

---

# Service Access

After startup:

```text
Kolo frontend:       http://localhost:5173
Direct backend:      http://localhost:8080
PostgreSQL host port: localhost:5433
```

Primary reviewer entry point:

```text
http://localhost:5173
```

Direct backend health:

```text
http://localhost:8080/api/health
```

Proxied backend health:

```text
http://localhost:5173/api/health
```

---

# Prepared Demo Environment

## Demo Profile

The backend service sets:

```text
SPRING_PROFILES_ACTIVE=demo
```

`DemoDataSeeder` runs only when this profile is active.

## Demo Credentials

### Demo Owner

```text
Email:    owner@kolo.local
Password: KoloDemo123!
```

### Demo Collaborator

```text
Email:    collaborator@kolo.local
Password: KoloDemo123!
```

The demo password is encoded through BCrypt before persistence.

The plain password is intentionally public because these are local Docker demonstration accounts.

The demo accounts still use:

- the normal login endpoint;
- JWT authentication;
- protected REST requests;
- authenticated WebSocket connections;
- normal authorization checks.

There is no authentication bypass.

## Prepared Boards

The demo contains:

```text
Kolo Release Workspace
Owner Planning Notes
```

### `Kolo Release Workspace`

Shared between:

```text
Demo Owner
Demo Collaborator
```

Prepared workflow columns:

```text
Backlog
In Progress
Review
Done
```

The workspace includes ordered tasks and seeded Activity history.

### `Owner Planning Notes`

Private to:

```text
Demo Owner
```

Demo Collaborator cannot access this board.

## Real-Time Walkthrough

1. Open Kolo in a normal browser window.
2. Sign in as Demo Owner.
3. Open a private browser window.
4. Sign in as Demo Collaborator.
5. Open `Kolo Release Workspace` in both windows.
6. Move or reorder a task in one window.
7. Confirm that the other window updates without refreshing.
8. Confirm the Activity entry uses the correct actor.
9. Confirm Demo Collaborator cannot see `Owner Planning Notes`.
10. Confirm Demo Collaborator cannot use owner-only membership controls.

---

# Demo Seeder Behavior

`DemoDataSeeder` is:

- profile-controlled;
- transactional;
- deterministic;
- idempotent.

## First Startup

When both demo accounts are absent, the seeder creates:

- Demo Owner;
- Demo Collaborator;
- shared workspace;
- private owner board;
- membership;
- ordered columns;
- ordered tasks;
- seeded Activity.

## Normal Restart

When both demo accounts already exist, the seeder returns without creating duplicate data.

Normal restart preserves the current database state.

## Partial Initialization

If only one demo account exists, startup fails with a clear partial-initialization error.

This prevents a silently incomplete demo environment.

## Repository-Based Seeding

The seeder uses repositories directly rather than request-oriented services.

Application services assume an authenticated browser context and may publish interactive real-time events.

Startup seeding is not an interactive session and should not create a false authenticated principal.

## Transaction Boundary

The complete initial dataset is created within one transaction.

If startup seeding fails, the transaction prevents partially persisted demo content.

---

# Persistent Data Lifecycle

## Stop While Preserving Data

```bash
docker compose down
```

This removes the containers and default network but preserves:

```text
postgres_data
```

## Restart Existing Data

```bash
docker compose up -d
```

or rebuild:

```bash
docker compose up -d --build
```

Existing accounts, boards, tasks, memberships, and Activity remain available.

## Destructive Reset

```bash
docker compose down -v
```

This deletes the named PostgreSQL volume.

All stored data is removed, including:

- registered accounts;
- boards;
- memberships;
- columns;
- tasks;
- Activity;
- demo changes.

Rebuild after reset:

```bash
docker compose up --build
```

Flyway recreates the schema and the demo seeder recreates the prepared Docker dataset.

## Safety Rule

Do not run:

```bash
docker compose down -v
```

unless a complete database reset is intentional.

---

# Build Commands

## Build All Images

```bash
docker compose build
```

## Build Backend Only

```bash
docker compose build backend
```

## Build Frontend Only

```bash
docker compose build frontend
```

## Rebuild Without Layer Cache

```bash
docker compose build --no-cache
```

Use `--no-cache` only when diagnosing a stale build-layer problem. Normal builds should preserve Docker and BuildKit caching.

## Build and Start

```bash
docker compose up -d --build
```

---

# Service Management

## View Service State

```bash
docker compose ps
```

Include stopped containers:

```bash
docker compose ps -a
```

## Start Services

```bash
docker compose up -d
```

## Stop Services

```bash
docker compose stop
```

## Restart Services

```bash
docker compose restart
```

## Stop and Remove Containers

```bash
docker compose down
```

## View Logs

All services:

```bash
docker compose logs
```

Follow all logs:

```bash
docker compose logs -f
```

Backend only:

```bash
docker compose logs -f backend
```

Frontend only:

```bash
docker compose logs -f frontend
```

PostgreSQL only:

```bash
docker compose logs -f postgres
```

## Inspect One Container

```bash
docker inspect kolo-backend
```

Health only:

```bash
docker inspect kolo-backend \
  --format '{{.State.Status}} {{if .State.Health}}{{.State.Health.Status}}{{end}}'
```

---

# Health Verification

## Compose State

```bash
docker compose ps
```

Expected services:

```text
kolo-postgres
kolo-backend
kolo-frontend
```

Expected state after startup:

```text
healthy
```

The frontend may briefly show `running` before its health check completes.

## Direct Backend Health

```bash
curl -fsS http://localhost:8080/api/health
```

Expected response:

```json
{
  "status": "UP",
  "service": "taskboard-backend"
}
```

## Proxied Backend Health

```bash
curl -fsS http://localhost:5173/api/health
```

Expected response:

```json
{
  "status": "UP",
  "service": "taskboard-backend"
}
```

A successful proxied response verifies:

- Nginx is serving;
- `/api` proxying works;
- the backend is reachable from Nginx;
- the backend health endpoint is responding.

## Frontend HTML

```bash
curl -fsS http://localhost:5173/
```

Check Kolo branding:

```bash
curl -fsS http://localhost:5173/ \
  | grep -E 'rel="icon"|<title>'
```

Expected entries include the Kolo favicon and browser title.

---

# Compose Validation

Validate the resolved Compose configuration:

```bash
docker compose config --quiet
```

Successful validation normally produces no output.

Print service names:

```bash
docker compose config --services
```

Expected:

```text
postgres
backend
frontend
```

Print images:

```bash
docker compose config --images
```

Expected:

```text
kolo-frontend:local
postgres:17
kolo-backend:local
```

Print named volumes:

```bash
docker compose config --volumes
```

Expected:

```text
postgres_data
```

Inspect the resolved demo profile:

```bash
docker compose config \
  | grep -n -A 8 -B 4 'SPRING_PROFILES_ACTIVE'
```

Expected configuration:

```text
SPRING_PROFILES_ACTIVE: demo
```

---

# PostgreSQL Inspection

## Open `psql`

```bash
docker exec -it kolo-postgres \
  psql -U taskboard_user -d taskboard_db
```

Exit:

```text
\q
```

## List Tables

```bash
docker exec kolo-postgres \
  psql -U taskboard_user -d taskboard_db \
  -c '\dt'
```

Expected domain tables include:

```text
activity_events
board_columns
board_members
boards
tasks
user_accounts
```

Flyway also creates:

```text
flyway_schema_history
```

## Check Flyway History

```bash
docker exec kolo-postgres \
  psql -U taskboard_user -d taskboard_db \
  -c 'SELECT installed_rank, version, description, success FROM flyway_schema_history ORDER BY installed_rank;'
```

Expected application migrations:

```text
1  initial schema
2  add board ownership
3  rename activity owner to actor
4  add board members
```

## Check Demo Accounts

```bash
docker exec kolo-postgres \
  psql -U taskboard_user -d taskboard_db \
  -c "SELECT display_name, email FROM user_accounts WHERE email IN ('owner@kolo.local', 'collaborator@kolo.local') ORDER BY email;"
```

Expected accounts:

```text
Demo Collaborator
Demo Owner
```

## Check BCrypt Storage

```bash
docker exec kolo-postgres \
  psql -U taskboard_user -d taskboard_db \
  -c "SELECT email, password_hash LIKE '\$2%' AS bcrypt FROM user_accounts WHERE email IN ('owner@kolo.local', 'collaborator@kolo.local') ORDER BY email;"
```

Expected:

```text
bcrypt = true
```

for both demo accounts.

## Check Prepared Boards

```bash
docker exec kolo-postgres \
  psql -U taskboard_user -d taskboard_db \
  -c "SELECT b.name, u.email AS owner_email FROM boards b JOIN user_accounts u ON u.id = b.owner_id WHERE u.email = 'owner@kolo.local' ORDER BY b.name;"
```

Expected:

```text
Kolo Release Workspace
Owner Planning Notes
```

## Check Shared Membership

```bash
docker exec kolo-postgres \
  psql -U taskboard_user -d taskboard_db \
  -c "SELECT b.name, u.email FROM board_members bm JOIN boards b ON b.id = bm.board_id JOIN user_accounts u ON u.id = bm.user_account_id WHERE u.email = 'collaborator@kolo.local';"
```

Expected:

```text
Kolo Release Workspace | collaborator@kolo.local
```

---

# Backend Verification Outside the Image Build

The Dockerfile skips tests while packaging because verification is a separate stage.

Run the complete backend suite using the isolated local test database:

```bash
cd backend
./run-tests-local.sh
```

The tracked `backend/run-tests-local.sh` script uses the running
`kolo-postgres` container and creates the `taskboard_test` database
on first use. Tests connect through host port `5433`, keeping them
separate from the application's `taskboard_db` database.

Start PostgreSQL from the repository root before running the script:

```bash
docker compose up -d postgres
```

GitHub Actions uses its own test configuration and does not depend
on this local helper script.

Verified result:

```text
Tests run: 168
Failures: 0
Errors: 0
Skipped: 0
BUILD SUCCESS
```

The host port is `5433`, not the container-internal port `5432`.

---

# Frontend Verification Outside the Image Build

Run the full frontend lint:

```bash
cd frontend
npm run lint
```

Verified result:

```text
0 warnings
0 errors
```

Run the full frontend test suite:

```bash
npm test -- --run
```

Verified result:

```text
25 test files passed
291 tests passed
```

Run the production build:

```bash
npm run build
```

Verified result:

```text
successful production build
```

The frontend Dockerfile also runs the production build during image creation.

---

# Fresh-Environment Verification

A repository reviewer starts from an empty Docker environment.

The expected workflow is:

```bash
git clone <repository-url>
cd kolo-collaborative-task-board
docker compose up --build
```

Then:

1. wait for all services to become healthy;
2. open `http://localhost:5173`;
3. open `View demo access`;
4. sign in with Demo Owner;
5. verify both prepared boards;
6. sign in with Demo Collaborator in a private window;
7. verify only the shared board is visible;
8. test real-time task movement;
9. restart the stack;
10. confirm the dataset is not duplicated.

This fresh-environment procedure documents the expected reviewer workflow. The verified local Docker baseline covers clean database initialization, image builds, health-gated startup, authentication, authorization isolation, real-time synchronization, restart persistence, and deterministic demo seeding.

---

# Restart Idempotency Check

## First State Check

Record the current demo counts:

```bash
docker exec kolo-postgres \
  psql -U taskboard_user -d taskboard_db \
  -c "SELECT COUNT(*) FROM user_accounts WHERE email IN ('owner@kolo.local', 'collaborator@kolo.local');"
```

Expected count:

```text
2
```

## Restart Backend

```bash
docker compose restart backend
```

Wait for health:

```bash
docker compose ps
```

## Repeat State Check

Run the count query again.

The demo accounts should still appear exactly once each.

Prepared boards, memberships, columns, tasks, and seeded Activity should not be duplicated.

---

# Troubleshooting

## Docker Daemon Is Not Running

Error:

```text
Cannot connect to the Docker daemon
```

macOS solution:

```bash
open -a Docker
```

Wait until Docker is ready:

```bash
docker info >/dev/null && echo "Docker is ready"
```

## Port 5433 Is Already in Use

Check the port:

```bash
lsof -nP -iTCP:5433 -sTCP:LISTEN
```

Stop the conflicting process, or update the host-side Compose port mapping.

Do not change the container-side PostgreSQL port unless the backend JDBC URL is updated consistently.

## Port 8080 Is Already in Use

Check:

```bash
lsof -nP -iTCP:8080 -sTCP:LISTEN
```

Stop the conflicting local backend or change the host-side backend mapping.

Nginx inside Compose still reaches:

```text
backend:8080
```

## Port 5173 Is Already in Use

Check:

```bash
lsof -nP -iTCP:5173 -sTCP:LISTEN
```

Stop a local Vite server or other conflicting process.

## PostgreSQL Is Unhealthy

Inspect logs:

```bash
docker compose logs postgres
```

Inspect health:

```bash
docker inspect kolo-postgres \
  --format '{{json .State.Health}}'
```

Possible causes:

- file permission failure;
- corrupted local volume;
- invalid environment changes;
- interrupted initialization.

Do not delete the volume until the stored data is intentionally disposable.

## Backend Is Unhealthy

Inspect logs:

```bash
docker compose logs backend
```

Check direct health:

```bash
curl -i http://localhost:8080/api/health
```

Possible causes:

- PostgreSQL connection failure;
- Flyway migration failure;
- invalid JWT configuration;
- partial demo initialization;
- insufficient memory;
- failed application startup.

## Frontend Is Unhealthy

Inspect logs:

```bash
docker compose logs frontend
```

Check HTML directly:

```bash
curl -i http://localhost:5173/
```

Validate Nginx configuration inside the container:

```bash
docker exec kolo-frontend nginx -t
```

## API Works Directly but Not Through Frontend

Direct check:

```bash
curl -fsS http://localhost:8080/api/health
```

Proxy check:

```bash
curl -fsS http://localhost:5173/api/health
```

If the direct request works and the proxy fails:

- inspect `frontend/nginx.conf`;
- inspect frontend logs;
- confirm the backend service name is `backend`;
- confirm both services are on the same Compose network.

## WebSocket Does Not Connect

Check:

- backend health;
- Nginx `/ws/` proxy configuration;
- browser JWT session;
- STOMP `CONNECT` authorization header;
- browser developer-console errors;
- backend WebSocket authentication logs.

The browser should connect through:

```text
/ws
```

Nginx forwards to:

```text
backend:8080
```

## Source Changes Are Not Visible

Rebuild the affected image:

```bash
docker compose up -d --build backend
```

or:

```bash
docker compose up -d --build frontend
```

For both:

```bash
docker compose up -d --build
```

Then hard-refresh the browser.

## Dependency Download Failure

The backend Dockerfile already uses:

```text
BuildKit Maven cache
five Maven HTTP retries
```

Retry the build:

```bash
docker compose build backend
```

If a stale partial layer is suspected:

```bash
docker compose build --no-cache backend
```

Use `--no-cache` only when normal retries fail.

## Partial Demo Initialization

If startup reports that only one demo account exists, the seeder has intentionally rejected a partial state.

Do not manually create the missing account without understanding the database state.

For a disposable local demo environment, perform a destructive reset:

```bash
docker compose down -v
docker compose up --build
```

This removes all PostgreSQL data.

## Stored Browser Session Uses Old State

Kolo stores the authenticated session in browser `localStorage`.

If the Docker database was reset while an old browser session remains:

1. log out if possible;
2. clear site storage;
3. hard-refresh;
4. sign in again.

---

# Security Notes

The Compose file contains local-only demonstration credentials.

These include:

- PostgreSQL password;
- JWT signing secret;
- demo account password.

They are intentionally committed for reproducible local evaluation.

For production:

- supply secrets through a secure secret manager;
- rotate the JWT signing secret;
- use production database credentials;
- terminate TLS;
- restrict direct database exposure;
- restrict or remove direct backend host exposure;
- define backup and recovery procedures;
- use environment-specific configuration;
- review token lifetime;
- remove or replace the local demo profile.

The current Docker configuration is not presented as a hardened public-cloud deployment.

---

# Verified Docker Baseline

The verified Kolo Docker environment has demonstrated:

```text
PostgreSQL service healthy
Spring Boot backend healthy
Nginx frontend healthy
direct backend health successful
proxied backend health successful
Flyway migrations successful
Hibernate schema validation successful
JWT login successful
WebSocket synchronization successful
demo accounts unique
BCrypt demo password storage confirmed
private-board isolation confirmed
owner-only membership controls confirmed
normal restart persistence confirmed
demo seeder idempotency confirmed
desktop, tablet, and mobile presentation approved
```

Current automated verification:

```text
Backend tests:       168 passed
Frontend test files: 25 passed
Frontend tests:      291 passed
Frontend lint:       0 warnings and 0 errors
Production build:    successful
```

---

# Current Docker Boundaries

Kolo is fully containerized for its current local portfolio and evaluation scope.

The verified target is:

```text
one Docker Compose host
one PostgreSQL instance
one Spring Boot backend instance
one Nginx frontend instance
```

Current boundaries include:

- no public cloud deployment;
- no TLS termination in the repository Compose stack;
- local demonstration credentials in Compose;
- no Docker Swarm or Kubernetes configuration;
- no horizontal backend scaling;
- no external distributed STOMP broker;
- no automated production backup schedule;
- no production secret-manager integration.

These boundaries do not block the verified Kolo workflow. They identify infrastructure required only for a public, horizontally scaled production deployment.
