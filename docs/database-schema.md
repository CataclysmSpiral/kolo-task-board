# Database Schema Documentation

## Overview

This document describes the PostgreSQL schema for the Real-Time Collaborative Engineering Board backend.

The current application schema contains six main domain tables:

- `user_accounts`
- `boards`
- `board_members`
- `board_columns`
- `tasks`
- `activity_events`

Flyway also maintains:

- `flyway_schema_history`

The domain tables support authentication, authoritative board ownership, shared-board membership, task-board workflows, and actor-attributed activity history:

```text
UserAccount
    |
    | owns
    v
  Board
    |
    | grants additional access through
    v
BoardMember
    |
    v
UserAccount member

Board
    |
    v
BoardColumn
    |
    v
Task

UserAccount
    |
    | performs
    v
ActivityEvent
```

The `boards.owner_id` relationship remains authoritative. A `board_members` row grants an additional registered account collaboration access without transferring ownership or board-administration rights.

The `activity_events` table records board, column, and task actions. Each activity event has a mandatory actor and may retain related board, column, and task IDs for historical context.

---

# Entity Relationship Overview

## High-Level Relationship Model

```text
user_accounts
    ├── owns many boards
    ├── receives access through board_members
    └── performs many activity_events

boards
    ├── has one mandatory owner
    ├── has many additional board_members
    └── has many board_columns
            └── has many tasks

activity_events
    ├── has one mandatory actor
    ├── retains an optional board_id
    ├── retains an optional column_id
    └── retains an optional task_id
```

## Relationship Summary

- One user account represents one registered application user.
- One user account can own many boards.
- Every board has exactly one mandatory owner.
- One user account can receive access to many shared boards.
- One board can have many additional members.
- Each board and user-account pair can have at most one membership row.
- Board ownership remains separate from board membership.
- One board can have many board columns.
- One board column belongs to one board.
- One board column can have many tasks.
- One task belongs to one board column.
- Column and task access is derived through owner-or-member access to the parent board.
- One user account can perform many activity events.
- Every activity event has exactly one mandatory actor.
- One activity event may retain a board ID, column ID, task ID, or a combination of them.
- Board membership deletion does not transfer or change board ownership.

---

# Table: user_accounts

The user_accounts table stores registered application users.

Example users:

- Board Owner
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

Registered users are connected to boards in two distinct ways:

- authoritative ownership through `boards.owner_id`
- additional collaboration access through `board_members.user_account_id`

Registered users are also connected to the activity they perform through `activity_events.actor_id`.

Ownership and membership intentionally remain separate. A membership row allows an approved account to collaborate on board columns, tasks, and activity without granting board deletion, board editing, or membership-administration rights.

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
| owner_id | BIGINT / Long | No | Foreign key reference to user_accounts.id for the authoritative board owner |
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

Board ownership remains the authority for board editing, deletion, and membership administration.

Shared collaboration access is resolved separately through `BoardAccessService`. The service first checks authoritative ownership through `boards.owner_id` and then checks `board_members` when owner-or-member access is allowed.

Missing boards and boards inaccessible to unrelated accounts use the same not-found behavior so the database-backed authorization model does not disclose resource existence.

---

## Table: `board_members`

The `board_members` table stores additional registered accounts that have been granted access to shared boards.

The authoritative board owner is not represented through this table. Ownership remains stored through `boards.owner_id`.

### Columns

| Column | Type | Nullable | Description |
|---|---|---|---|
| `id` | `BIGSERIAL` / `Long` | No | Primary key |
| `board_id` | `BIGINT` / `Long` | No | Foreign key reference to `boards.id` |
| `user_account_id` | `BIGINT` / `Long` | No | Foreign key reference to `user_accounts.id` |
| `created_at` | `TIMESTAMP WITH TIME ZONE` | No | When access to the board was granted |

### Java Entity

```text
BoardMember.java
```

### Relationships

Each membership belongs to one board:

```java
@ManyToOne(fetch = FetchType.LAZY, optional = false)
@JoinColumn(name = "board_id", nullable = false)
private Board board;
```

Each membership also belongs to one registered account:

```java
@ManyToOne(fetch = FetchType.LAZY, optional = false)
@JoinColumn(name = "user_account_id", nullable = false)
private UserAccount userAccount;
```

### Constraints and Index

Board foreign-key constraint:

```text
fk_board_members_board
board_members.board_id -> boards.id
```

Member-account foreign-key constraint:

```text
fk_board_members_user_account
board_members.user_account_id -> user_accounts.id
```

Membership uniqueness constraint:

```text
uk_board_members_board_user
UNIQUE (board_id, user_account_id)
```

Member lookup index:

```text
idx_board_members_user_account_id
```

Both foreign keys use `ON DELETE CASCADE`:

- deleting a board removes its membership rows
- deleting a user account removes that account's membership rows

### Important Design Decisions

A membership row represents additional collaboration access only. It does not represent ownership and does not grant permission to edit or delete the board or administer other memberships.

The unique constraint prevents duplicate membership records for the same board and account.

The table does not contain a role column. The current model has two clear access categories:

- the authoritative owner stored on `boards.owner_id`
- additional collaborators stored in `board_members`

The table contains only `created_at` because membership currently records when access was granted. Membership rows are created or deleted rather than updated.

Repository queries support:

- checking whether an account already belongs to a board
- finding one membership by board and account
- listing a board's members from oldest to newest
- listing an account's shared boards from newest membership to oldest

## Table: `board_columns`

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

- actor-attributed activity history
- audit trail behavior
- participant-targeted WebSocket delivery
- frontend real-time activity updates
- completed synchronization research comparing manual refresh, HTTP polling, and WebSocket updates

## Columns

| Column | Type | Nullable | Description |
|---|---|---|---|
| id | BIGSERIAL / Long | No | Primary key |
| actor_id | BIGINT / Long | No | Foreign key reference to user_accounts.id for the account that performed the activity |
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

### Actor Relationship

Each activity event identifies the registered account that performed the recorded operation.

In Java, this is represented by:

```java
@ManyToOne(fetch = FetchType.LAZY, optional = false)
@JoinColumn(name = "actor_id", nullable = false)
private UserAccount actor;
```

Database constraint:

```text
fk_activity_events_actor
activity_events.actor_id -> user_accounts.id
```

Actor indexes:

```text
idx_activity_events_actor_id
idx_activity_events_actor_board_id
```

Direct actor attribution allows historical activity to remain attributable to the account that performed the operation, even when a related board, column, or task is later deleted.

The actor is not necessarily the board owner. An approved member can perform an operation on a shared board and appear as the activity actor.

## Current Event Types

The backend currently persists these activity event types:

- `BOARD_CREATED`
- `BOARD_UPDATED`
- `BOARD_DELETED`
- `COLUMN_CREATED`
- `COLUMN_UPDATED`
- `COLUMN_DELETED`
- `TASK_CREATED`
- `TASK_UPDATED`
- `TASK_MOVED`
- `TASK_DELETED`

`MEMBER_ADDED` and `MEMBER_REMOVED` currently act as targeted real-time membership-change notifications. They are not yet persisted in the `activity_events` table.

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

Every event has one mandatory `UserAccount` actor. The actor relationship is enforced through a foreign key, while board, column, and task context remains stored as optional scalar IDs.

An activity event can reference:

- only a board
- a board and column
- a board, column, and task
- no board when recording an account-level event

The optional scalar references keep activity records lightweight and avoid requiring large entity graphs when activity history is requested.

This design preserves historical context after related resources are deleted. For example, a `BOARD_DELETED` event retains its actor, deleted board ID, and descriptive message after the board row has been removed.

Activity events currently support:

- actor-attributed REST activity history
- board-specific history for authorized owners and members
- authenticated private WebSocket delivery
- same-account cross-tab updates
- shared-member real-time updates
- unrelated-account event isolation
- synchronization research evidence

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
One UserAccount -> Many performed ActivityEvents
Each ActivityEvent -> One UserAccount actor
```

Implementation:

`ActivityEvent` has a mandatory many-to-one relationship with `UserAccount` through `activity_events.actor_id`.

Why:

Direct actor attribution preserves the identity of the account that performed an operation, including operations performed by approved members on shared boards. Historical attribution remains available after related board, column, or task deletion.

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
ActivityEvent has one mandatory actor.
ActivityEvent may retain boardId, columnId, and taskId.
```

Why:

Activity events are historical records describing what happened at a particular moment.

The actor is a real foreign-key relationship because every persisted activity must remain attributable to the account that performed the operation. Board, column, and task references remain optional scalar IDs so historical records survive deletion without requiring those entities to remain present.

Activity visibility is determined through authenticated access to owned or shared boards. Real-time delivery uses targeted private user destinations for authorized participants.

---

# Ordering Strategy

The system uses integer position fields for ordering.

## Column Ordering

Columns are ordered by:

```text
board_columns.position
```

`BoardAccessService` verifies that the authenticated account is the board owner or an approved member before the column service returns the ordered board data.

Example:

```text
0 = To Do
1 = In Progress
2 = Done
```

### Task Ordering

Tasks are ordered by:

```text
tasks.position
```

Task access is verified through the task's column and parent board. The authenticated account must be the board owner or an approved member.

Example:

```text
0 = First task
1 = Second task
2 = Third task
```

### Membership Ordering

Board members are ordered by:

```text
board_members.created_at
```

Membership administration returns a board's additional members from oldest membership to newest. Shared-board listing queries return an account's memberships from newest to oldest.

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

`BoardMember` has only `createdAt` because a membership records when access was granted and is removed rather than updated.

`ActivityEvent` has only `createdAt` because activity events are historical records and should not normally be updated.

---

# Current Persistence and Migration Strategy

Flyway manages controlled database schema changes.

Current migration files:

```text
backend/src/main/resources/db/migration/
├── V1__initial_schema.sql
├── V2__add_board_ownership.sql
├── V3__rename_activity_owner_to_actor.sql
└── V4__add_board_members.sql
```

The existing development schema was already non-empty when Flyway was introduced. The controlled migration process:

- created `flyway_schema_history`
- baselined the existing schema at version 1
- applied version 2 to add board and activity ownership
- backfilled existing board and activity rows
- added ownership foreign keys and indexes
- applied version 3 to rename activity ownership to actor attribution
- applied version 4 to add shared-board membership
- allowed Hibernate to validate the migrated schema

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

The maintained schema history contains four migration stages:

```text
Version 1
    Initial schema baseline

Version 2
    Add mandatory board ownership and the original activity-owner relationship

Version 3
    Rename activity ownership to actor attribution

Version 4
    Add shared-board membership
```

Version 2 added and backfilled the original ownership columns:

```text
boards.owner_id
    -> added
    -> existing boards backfilled
    -> changed to NOT NULL
    -> foreign key added
    -> owner index added

activity_events.owner_id
    -> added
    -> existing activity events backfilled
    -> changed to NOT NULL
    -> foreign key added
    -> ownership indexes added
```

The controlled ownership migration verified:

```text
3 existing boards assigned to owner ID 1
219 existing activity events assigned to owner ID 1
0 ownerless boards
0 ownerless activity events
```

Version 3 clarified the current activity model by renaming the original activity-owner relationship to actor attribution:

```text
activity_events.owner_id
    -> renamed to actor_id

fk_activity_events_owner
    -> renamed to fk_activity_events_actor

idx_activity_events_owner_id
    -> renamed to idx_activity_events_actor_id

idx_activity_events_owner_board_id
    -> renamed to idx_activity_events_actor_board_id
```

Version 4 added the `board_members` table with:

- mandatory board and user-account foreign keys
- cascade deletion for board and account removal
- a unique constraint on each board and account pair
- an index for retrieving memberships by user-account ID
- a creation timestamp recording when access was granted

A local database backup was created before the first controlled ownership migration:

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

The complete backend test suite currently passes:

```text
Tests run: 136
Failures: 0
Errors: 0
Skipped: 0
BUILD SUCCESS
```

This configuration supports:

- local development
- Docker-based PostgreSQL development
- backend test execution
- the configured GitHub Actions backend workflow
- future full-stack containerization and production deployment

The GitHub Actions workflow is configured but has not yet been executed remotely because the repository is not connected to GitHub.

---

## Future Database Improvements

The board-membership schema is implemented through `board_members`. The current model intentionally does not store an ownership role or an updated timestamp in that table.

Possible future database improvements include:

- persisted activity events for membership addition and removal
- task priority
- task category
- task blocked status
- stronger ordering constraints
- same-column task-position rebalancing
- optimistic locking for concurrent updates
- richer structured activity metadata where required
- database-level protection against inserting the authoritative owner as an additional member, if service-layer enforcement later proves insufficient

---

# Why This Schema Demonstrates Software Engineering Concepts

This database schema demonstrates:

- relational database design;
- one-to-many relationships;
- mandatory board-ownership relationships;
- shared-board membership relationships;
- mandatory activity-actor attribution;
- entity modeling;
- foreign-key constraints;
- uniqueness constraints;
- database indexes;
- owner-only and owner-or-member query design;
- controlled schema migrations;
- safe migration and data backfilling;
- ordering strategies;
- audit and activity-history design;
- timestamp management;
- separation between domain entities and API DTOs;
- implemented shared-board collaboration and preparation for stronger concurrency handling.

The schema now supports persisted authentication, mandatory board ownership, shared-board membership, actor-attributed activity history, owner-only board administration, owner-or-member collaboration access, authenticated participant-targeted real-time delivery, controlled Flyway migrations, and research-based synchronization experiments.

The implemented membership model extends board access without weakening the authoritative ownership relationship. Each board retains one mandatory owner, while unique `board_members` rows grant additional registered accounts collaboration access.
