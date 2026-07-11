# Database Schema Documentation

## Overview

This document describes the PostgreSQL schema for the Real-Time Collaborative Engineering Board backend.

The current application schema contains five main domain tables:

- `user_accounts`
- `boards`
- `board_columns`
- `tasks`
- `activity_events`

Flyway also maintains:

- `flyway_schema_history`

The domain tables support authentication, mandatory resource ownership, task-board workflows, and owner-scoped activity history:

```text
UserAccount
    |
    | owns
    v
  Board
    |
    v
BoardColumn
    |
    v
   Task

UserAccount
    |
    | owns
    v
ActivityEvent
```

The `activity_events` table records board, column, and task actions. Each activity event has a mandatory owner and may retain related board, column, and task IDs for historical context.

---

# Entity Relationship Overview

## High-Level Relationship Model

```text
user_accounts
    ├── owns many boards
    │       └── board_columns
    │               └── tasks
    │
    └── owns many activity_events
            ├── optional board_id
            ├── optional column_id
            └── optional task_id
```

## Relationship Summary

- One user account represents one registered application user.
- One user account can own many boards.
- Every board has exactly one mandatory owner.
- One board can have many board columns.
- One board column belongs to one board.
- One board column can have many tasks.
- One task belongs to one board column.
- Task and column access is derived through the owning board.
- One user account can own many activity events.
- Every activity event has exactly one mandatory owner.
- One activity event may retain a board ID, column ID, task ID, or a combination of them.
- Board membership is not implemented yet and is the next schema milestone

---

# Table: user_accounts

The user_accounts table stores registered application users.

Example users:

- Portfolio Student
- Engineering Board User

## Columns

| Column | Type | Nullable | Description |
|---|---|---|---|
| id | BIGSERIAL / Long | No | Primary key |
| display_name | VARCHAR(120) | No | Human-readable user display name |
| email | VARCHAR(254) | No | Unique email address used for login |
| password_hash | VARCHAR(100) | No | BCrypt password hash |
| created_at | TIMESTAMP | No | When the user account was created |
| updated_at | TIMESTAMP | No | When the user account was last updated |

## Java Entity

```text
UserAccount.java
```

## Important Design Decisions

The entity is named UserAccount instead of User to avoid confusion with Spring Security's own User type and possible SQL naming ambiguity.

The email field is unique because it is used as the login identity.

Emails are normalized by the authentication service before registration and login lookup.

The password_hash field stores a BCrypt hash. Plain-text passwords are never stored or returned by the API.

Registered users are connected directly to owned boards through `boards.owner_id` and to owned activity history through `activity_events.owner_id`.

The current authorization model is owner-only. A future board-membership table will allow approved users to access shared boards without replacing the existing owner relationship.

---

# Table: boards

The boards table stores top-level task boards.

Example boards:

- Engineering Workflow Board
- Engineering Workflow Demo
- Frontend Development

## Columns

| Column | Type | Nullable | Description |
|---|---|---|---|
| id | BIGSERIAL / Long | No | Primary key |
| owner_id | BIGINT / Long | No | Foreign key reference to user_accounts.id |
| name | VARCHAR(120) | No | Human-readable board name |
| description | VARCHAR(500) | Yes | Optional board description |
| created_at | TIMESTAMP WITH TIME ZONE | No | When the board was created |
| updated_at | TIMESTAMP WITH TIME ZONE | No | When the board was last updated |

## Java Entity

```text
Board.java
```

## Owner Relationship

Each board belongs to one registered user account.

In Java, this is represented by:

```java
@ManyToOne(fetch = FetchType.LAZY, optional = false)
@JoinColumn(name = "owner_id", nullable = false)
private UserAccount owner;
```

Database constraint:

```text
fk_boards_owner
boards.owner_id -> user_accounts.id
```

Ownership index:

```text
idx_boards_owner_id
```

## Important Design Decisions

The board is the top-level task container.

Every board must have an owner. The `owner_id` column is `NOT NULL`, and its foreign key requires the owner to exist in `user_accounts`.

Board creation does not accept an owner ID from the client. `BoardService` resolves the authenticated user and assigns that account as the owner.

The name field is required because every board must be identifiable to the user.

The description field is optional so users can add context without being forced to write extra information.

The `createdAt` and `updatedAt` fields support auditability and make it clear when records were created or modified.

Owner-aware repository queries use `owner_id` to prevent one user from retrieving or modifying another user's board.

---

# Table: board_columns

The board_columns table stores columns that belong to boards.

Example columns:

- To Do
- In Progress
- Done
- Research Backlog

## Columns

| Column | Type | Nullable | Description |
|---|---|---|---|
| id | BIGSERIAL / Long | No | Primary key |
| board_id | BIGINT / Long | No | Foreign key reference to boards.id |
| name | VARCHAR(120) | No | Human-readable column name |
| position | INTEGER | No | Display order inside the board |
| created_at | TIMESTAMP | No | When the column was created |
| updated_at | TIMESTAMP | No | When the column was last updated |

## Java Entity

```text
BoardColumn.java
```

## Relationship

Each board column belongs to one board.

In Java, this is represented by:

```java
@ManyToOne(fetch = FetchType.LAZY, optional = false)
@JoinColumn(name = "board_id", nullable = false)
private Board board;
```

## Important Design Decisions

The class is named BoardColumn instead of Column because JPA already has an annotation named @Column.

Using BoardColumn avoids confusion between the domain model and the JPA annotation.

The position field is used to order columns from left to right.

Example:

    0 = To Do
    1 = In Progress
    2 = Done

---

# Table: tasks

The tasks table stores individual work items inside board columns.

Example tasks:

- Create backend API
- Write backend tests
- Compare WebSockets and polling

## Columns

| Column | Type | Nullable | Description |
|---|---|---|---|
| id | BIGSERIAL / Long | No | Primary key |
| column_id | BIGINT / Long | No | Foreign key reference to board_columns.id |
| title | VARCHAR(160) | No | Required task title |
| description | VARCHAR(1000) | Yes | Optional longer task description |
| position | INTEGER | No | Display order inside the column |
| created_at | TIMESTAMP | No | When the task was created |
| updated_at | TIMESTAMP | No | When the task was last updated |

## Java Entity

```text
Task.java
```

## Relationship

Each task belongs to one board column.

In Java, this is represented by:

```java
@ManyToOne(fetch = FetchType.LAZY, optional = false)
@JoinColumn(name = "column_id", nullable = false)
private BoardColumn column;
```

## Important Design Decisions

The title field is required because every task must have a clear purpose.

The description field is optional because some tasks may be simple and not need extra detail.

The position field supports ordering tasks from top to bottom inside a column.

Task movement is implemented by updating:

- the task column
- the task position
- the updatedAt timestamp

---

# Table: activity_events

The activity_events table stores important events that happen inside the system.

This table makes the project more than a basic CRUD task board.

It supports:

- activity history
- audit trail behavior
- backend WebSocket broadcasting
- frontend real-time activity updates
- completed synchronization research comparing manual refresh, HTTP polling, and WebSocket updates

## Columns

| Column | Type | Nullable | Description |
|---|---|---|---|
| id | BIGSERIAL / Long | No | Primary key |
| owner_id | BIGINT / Long | No | Foreign key reference to user_accounts.id |
| event_type | VARCHAR(80) | No | Type of event, such as TASK_CREATED |
| message | VARCHAR(500) | No | Human-readable event message |
| board_id | BIGINT / Long | Yes | Optional related board ID retained for history |
| column_id | BIGINT / Long | Yes | Optional related column ID retained for history |
| task_id | BIGINT / Long | Yes | Optional related task ID retained for history |
| created_at | TIMESTAMP WITH TIME ZONE | No | When the event was created |

## Java Entity

```text
ActivityEvent.java
```

## Owner Relationship

Each activity event belongs to one registered user account.

In Java, this is represented by:

```java
@ManyToOne(fetch = FetchType.LAZY, optional = false)
@JoinColumn(name = "owner_id", nullable = false)
private UserAccount owner;
```

Database constraint:

```text
fk_activity_events_owner
activity_events.owner_id -> user_accounts.id
```

Ownership indexes:

```text
idx_activity_events_owner_id
idx_activity_events_owner_board_id
```

Direct ownership allows historical activity to remain attributable to its user even when a related board or task is later deleted.

## Current Event Types

The backend currently records these event types:

- BOARD_CREATED
- BOARD_UPDATED
- BOARD_DELETED
- COLUMN_CREATED
- TASK_CREATED
- TASK_UPDATED
- TASK_MOVED
- TASK_DELETED

## Example Activity Events

```text
    BOARD_CREATED:
    Board "Engineering Workflow Demo" was created.

    BOARD_UPDATED:
    Board "Updated Engineering Board" was updated.

    BOARD_DELETED:
    Board "Old Engineering Board" was deleted.

    COLUMN_CREATED:
    Column "Research Backlog" was created in board "Engineering Workflow Demo".

    TASK_CREATED:
    Task "Compare WebSockets and polling" was created in column "Research Backlog".

    TASK_UPDATED:
    Task "Update backend API documentation" was updated in column "To Do".

    TASK_MOVED:
    Task "Create backend API" was moved from column "To Do" to column "In Progress".

    TASK_DELETED:
    Task "Remove outdated task" was deleted from column "Done".
```

## Important Design Decisions

Activity events are stored separately from boards, columns, and tasks.

Every event has a mandatory `UserAccount` owner. The owner relationship is enforced through a foreign key, while board, column, and task context remains stored as optional scalar IDs.

An activity event can reference:

- only a board;
- a board and column;
- a board, column, and task;
- no board when recording a system-level owner event.

The optional scalar references keep activity records lightweight and avoid requiring large entity graphs when activity history is requested.

This design also preserves historical context after related resources are deleted. For example, a `BOARD_DELETED` event retains its owner, deleted board ID, and descriptive message after the board row has been removed.

Activity events currently support:

- owner-scoped REST activity history;
- authenticated private WebSocket delivery;
- same-account cross-tab updates;
- cross-account event isolation;
- synchronization research evidence.

---

# Current Relationship Details

## UserAccount to Board

Relationship:

```text
One UserAccount -> Many owned Boards
Each Board -> One UserAccount owner
```

Implementation:

```text
Board has a mandatory many-to-one relationship with UserAccount.
```

Why:

Board ownership is the primary authorization boundary. Columns and tasks inherit access control through their parent board.

## UserAccount to ActivityEvent

Relationship:

```text
One UserAccount -> Many owned ActivityEvents
Each ActivityEvent -> One UserAccount owner
```

Implementation:

```text
ActivityEvent has a mandatory many-to-one relationship with UserAccount.
```

Why:

Direct event ownership preserves owner-scoped historical activity after related board or task deletion.

## Board to BoardColumn

Relationship:

```text
One Board -> Many BoardColumns
```

Implementation:

```text
BoardColumn has a many-to-one relationship with Board.
```

Why:

A board is a container. A board may contain several columns, but each column belongs to one specific board.

---

## BoardColumn to Task

Relationship:

```text
One BoardColumn -> Many Tasks
```

Implementation:

```text
Task has a many-to-one relationship with BoardColumn.
```

Why:

A column is a workflow stage. A column may contain several tasks, but each task is currently located in one specific column.

---

## ActivityEvent Context References

Relationship:

```text
ActivityEvent has one mandatory owner.
ActivityEvent may retain boardId, columnId, and taskId.
```

Why:

Activity events are historical records describing what happened at a particular moment.

The owner is a real foreign-key relationship because owner-scoped access must remain enforceable. Board, column, and task references remain optional scalar IDs so historical records survive deletion without requiring those entities to remain present.

This design supports the current owner-scoped activity API and authenticated private real-time delivery.

---

# Ordering Strategy

The system uses integer position fields for ordering.

## Column Ordering

Columns are ordered by:

```text
board_columns.position
```

Owner-aware repository method:

```text
findByBoardIdAndBoardOwnerIdOrderByPositionAsc(
    Long boardId,
    Long ownerId
)
```

This returns columns from left to right only when the parent board belongs to the authenticated owner.

Example:

```text
0 = To Do
1 = In Progress
2 = Done
```

## Task Ordering

Tasks are ordered by:

```text
tasks.position
```

Owner-aware repository method:

```text
findByColumnIdAndColumnBoardOwnerIdOrderByPositionAsc(
    Long columnId,
    Long ownerId
)
```

This returns tasks from top to bottom only when the column belongs to a board owned by the authenticated user.

Example:

```text
0 = First task
1 = Second task
2 = Third task
```

---

# Timestamp Strategy

The entities use lifecycle methods to set timestamps automatically.

## Created Timestamp

The `createdAt` field is set before a record is first saved.

Implemented using:

```java
@PrePersist
```

## Updated Timestamp

The `updatedAt` field is updated before a mutable record is modified.

Implemented using:

```java
@PreUpdate
```

Created and updated timestamps apply to:

- `UserAccount`
- `Board`
- `BoardColumn`
- `Task`

`ActivityEvent` has only `createdAt` because activity events are historical records and should not normally be updated.

---

# Current Persistence and Migration Strategy

Flyway manages controlled database schema changes.

Current migration files:

```text
backend/src/main/resources/db/migration/
├── V1__initial_schema.sql
└── V2__add_board_ownership.sql
```

The existing development schema was already non-empty when Flyway was introduced. The controlled migration process therefore:

1. created `flyway_schema_history`;
2. baselined the existing schema at version `1`;
3. applied version `2`;
4. added board and activity ownership;
5. backfilled existing rows;
6. added foreign-key constraints and ownership indexes;
7. allowed Hibernate to validate the migrated schema.

Current Hibernate configuration:

```properties
spring.jpa.hibernate.ddl-auto=validate
```

Hibernate no longer creates or modifies the application schema automatically. Hibernate validates that the entity mappings match the Flyway-managed database schema.

Current Flyway configuration includes:

```properties
spring.flyway.enabled=true
spring.flyway.baseline-on-migrate=${SPRING_FLYWAY_BASELINE_ON_MIGRATE:false}
```

`baseline-on-migrate` was enabled only for the first controlled migration of the existing development database. It is not required during normal application startup because the Flyway history table now exists.

## Applied Migration History

The migrated development database currently contains:

```text
Version 1
    Type: BASELINE
    Description: << Flyway Baseline >>
    Success: true

Version 2
    Type: SQL
    Description: add board ownership
    Success: true
```

Version `2` performed the following ownership migration:

```text
boards.owner_id
    -> added
    -> existing boards backfilled to the existing user account
    -> changed to NOT NULL
    -> foreign key added
    -> owner index added

activity_events.owner_id
    -> added
    -> existing activity events backfilled to the existing user account
    -> changed to NOT NULL
    -> foreign key added
    -> owner indexes added
```

The controlled migration verified:

```text
3 existing boards assigned to owner ID 1
219 existing activity events assigned to owner ID 1
0 ownerless boards
0 ownerless activity events
```

A local database backup was created before the first migration:

```text
/tmp/taskboard-before-board-ownership.sql
```

This backup path is local development evidence and is not a version-controlled project artifact.

---

# Current Database Configuration

The backend uses environment-based database configuration.

Default local development values are defined in:

```text
backend/src/main/resources/application.properties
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

If no datasource environment variables are provided, the backend connects to:

```text
jdbc:postgresql://localhost:5432/taskboard_db
```

Docker PostgreSQL is exposed on the host at:

```text
jdbc:postgresql://localhost:5433/taskboard_db
```

Run the backend against Docker PostgreSQL with:

```bash
SPRING_DATASOURCE_URL=jdbc:postgresql://localhost:5433/taskboard_db \
SPRING_DATASOURCE_USERNAME=taskboard_user \
SPRING_DATASOURCE_PASSWORD=taskboard_password \
./mvnw spring-boot:run
```

Run the complete backend test suite against Docker PostgreSQL with:

```bash
SPRING_DATASOURCE_URL=jdbc:postgresql://localhost:5433/taskboard_db \
SPRING_DATASOURCE_USERNAME=taskboard_user \
SPRING_DATASOURCE_PASSWORD=taskboard_password \
./mvnw test
```

The completed ownership and authenticated WebSocket milestone passes:

```text
Tests run: 81
Failures: 0
Errors: 0
Skipped: 0
BUILD SUCCESS
```

This configuration supports:

- local development;
- Docker-based PostgreSQL development;
- GitHub Actions;
- future production deployment.

---

# Future Database Improvements

The next major schema milestone is board membership for shared-board collaboration.

Expected table direction:

```text
board_members
├── id
├── board_id
├── user_account_id
├── role
├── created_at
└── updated_at
```

Initial role direction:

```text
OWNER
MEMBER
```

The existing `boards.owner_id` relationship remains the authoritative board owner. The membership table will add access for approved registered users rather than replacing direct ownership.

Expected membership constraints and indexes include:

- foreign key from `board_members.board_id` to `boards.id`;
- foreign key from `board_members.user_account_id` to `user_accounts.id`;
- unique constraint on `(board_id, user_account_id)`;
- index for boards accessible to one user;
- index for members of one board;
- prevention of duplicate membership records;
- defined behavior when an owner attempts to add the owner account as a member.

Additional possible improvements include:

- task priority;
- task category;
- task blocked status;
- stronger ordering constraints;
- same-column task-position rebalancing;
- optimistic locking for concurrent updates;
- richer activity metadata where required.

---

# Why This Schema Demonstrates Software Engineering Concepts

This database schema demonstrates:

- relational database design;
- one-to-many relationships;
- mandatory ownership relationships;
- entity modeling;
- foreign-key constraints;
- database indexes;
- owner-scoped query design;
- controlled schema migrations;
- safe migration and data backfilling;
- ordering strategies;
- audit and activity-history design;
- timestamp management;
- separation between domain entities and API DTOs;
- preparation for shared-board collaboration and concurrency handling.

The schema now supports persisted authentication, mandatory board ownership, mandatory activity ownership, owner-scoped data access, authenticated real-time delivery, controlled Flyway migrations, and research-based synchronization experiments.

Board membership remains the next database milestone. The future membership model will extend access from owner-only to owner-or-member without weakening the existing ownership constraints.
