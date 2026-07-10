# Database Schema Documentation

## Overview

This document describes the database schema for the Real-Time Collaborative Engineering Board backend.

The backend uses PostgreSQL as the relational database.

The current schema is based on five main tables:

- user_accounts
- boards
- board_columns
- tasks
- activity_events

These tables support authentication and the core task board structure:

    UserAccount

    Board
      └── BoardColumn
            └── Task

The activity_events table records important actions that happen in the system, such as board creation, board editing, board deletion, column creation, task creation, task editing, task movement, and task deletion.

---

# Entity Relationship Overview

## High-Level Relationship Model

    user_accounts

    boards
      └── board_columns
            └── tasks

    activity_events
      ├── optional boardId
      ├── optional columnId
      └── optional taskId

## Relationship Summary

- One user account represents one registered application user.
- User accounts currently support backend register/login authentication.
- One board can have many board columns.
- One board column belongs to one board.
- One board column can have many tasks.
- One task belongs to one board column.
- One activity event may reference a board, column, task, or a combination of them.
- Board ownership and board membership relationships are planned next.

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

    UserAccount.java

## Important Design Decisions

The entity is named UserAccount instead of User to avoid confusion with Spring Security's own User type and possible SQL naming ambiguity.

The email field is unique because it is used as the login identity.

Emails are normalized by the authentication service before registration and login lookup.

The password_hash field stores a BCrypt hash. Plain-text passwords are never stored or returned by the API.

The current authentication milestone stores users independently. Board ownership and membership relationships are planned next.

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
| name | VARCHAR(120) | No | Human-readable board name |
| description | VARCHAR(500) | Yes | Optional board description |
| created_at | TIMESTAMP | No | When the board was created |
| updated_at | TIMESTAMP | No | When the board was last updated |

## Java Entity

    Board.java

## Important Design Decisions

The board is the top-level container.

The name field is required because every board must be identifiable to the user.

The description field is optional so users can add context without being forced to write extra information.

The createdAt and updatedAt fields support auditability and make it clear when records were created or modified.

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

    BoardColumn.java

## Relationship

Each board column belongs to one board.

In Java, this is represented by:

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "board_id", nullable = false)
    private Board board;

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

    Task.java

## Relationship

Each task belongs to one board column.

In Java, this is represented by:

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "column_id", nullable = false)
    private BoardColumn column;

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
| event_type | VARCHAR(80) | No | Type of event, such as TASK_CREATED |
| message | VARCHAR(500) | No | Human-readable event message |
| board_id | BIGINT / Long | Yes | Optional board ID connected to the event |
| column_id | BIGINT / Long | Yes | Optional column ID connected to the event |
| task_id | BIGINT / Long | Yes | Optional task ID connected to the event |
| created_at | TIMESTAMP | No | When the event was created |

## Java Entity

    ActivityEvent.java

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

## Important Design Decisions

Activity events are stored separately from boards, columns, and tasks.

This makes the activity log flexible.

An activity event can reference:

- only a board
- a board and a column
- a board, column, and task

The event table does not currently enforce foreign key relationships through JPA associations.

Instead, it stores optional ID references.

This keeps activity events lightweight and avoids loading large object graphs whenever activity history is requested.

This also allows activity history to remain available after a board, column, or task is deleted. For example, a `BOARD_DELETED` event can keep the deleted board ID and message even after the board row itself has been removed.

These events are now used for backend WebSocket broadcasting, frontend real-time activity updates, and synchronization research evidence.

---

# Current Relationship Details

## Board to BoardColumn

Relationship:

    One Board -> Many BoardColumns

Implementation:

    BoardColumn has a many-to-one relationship with Board.

Why:

A board is a container. A board may contain several columns, but each column belongs to one specific board.

---

## BoardColumn to Task

Relationship:

    One BoardColumn -> Many Tasks

Implementation:

    Task has a many-to-one relationship with BoardColumn.

Why:

A column is a workflow stage. A column may contain several tasks, but each task is currently located in one specific column.

---

## ActivityEvent References

Relationship:

    ActivityEvent optionally references boardId, columnId, and taskId.

Why:

Activity events are historical records. They describe what happened at a certain moment.

They do not need full object relationships for the current implementation.

This design keeps the activity history simple, flexible, and suitable for future real-time event broadcasting.

---

# Ordering Strategy

The system uses integer position fields for ordering.

## Column Ordering

Columns are ordered by:

    board_columns.position

Repository method:

    findByBoardIdOrderByPositionAsc(Long boardId)

This returns columns from left to right.

Example:

    0 = To Do
    1 = In Progress
    2 = Done

## Task Ordering

Tasks are ordered by:

    tasks.position

Repository method:

    findByColumnIdOrderByPositionAsc(Long columnId)

This returns tasks from top to bottom inside a column.

Example:

    0 = First task
    1 = Second task
    2 = Third task

---

# Timestamp Strategy

The entities use lifecycle methods to set timestamps automatically.

## Created Timestamp

The createdAt field is set before a record is first saved.

Implemented using:

    @PrePersist

## Updated Timestamp

The updatedAt field is updated before a record is modified.

Implemented using:

    @PreUpdate

This applies to:

- Board
- BoardColumn
- Task

ActivityEvent currently only has createdAt because events are historical records and should not normally be updated.

---

# Current Persistence Strategy

The backend currently uses:

    spring.jpa.hibernate.ddl-auto=update

This allows Hibernate to create and update tables automatically during local development.

This is useful while the schema is still evolving.

For production-quality deployments, this should later be replaced with a controlled migration tool such as Flyway or Liquibase.

---

# Current Database Configuration

The backend uses environment-based database configuration.

Default local development values are defined in:

    backend/src/main/resources/application.properties

The backend supports these environment variables:

    SPRING_DATASOURCE_URL
    SPRING_DATASOURCE_USERNAME
    SPRING_DATASOURCE_PASSWORD

If no environment variables are provided, the backend connects to local PostgreSQL at:

    jdbc:postgresql://localhost:5432/taskboard_db

The Docker PostgreSQL database is available at:

    jdbc:postgresql://localhost:5433/taskboard_db

To run the backend against Docker PostgreSQL, use:

    SPRING_DATASOURCE_URL=jdbc:postgresql://localhost:5433/taskboard_db ./mvnw spring-boot:run

This configuration makes the backend easier to run in different environments, including:

- local development
- Docker-based development
- GitHub Actions
- future production deployment

---

# Future Database Improvements

Planned database improvements include:

- controlled schema migrations using Flyway or Liquibase
- board owner relationship connected to user_accounts
- board membership table for shared boards
- task priority field
- task category field
- task blocked status
- stronger constraints for ordering
- indexes for frequently queried columns, including user-owned board lookup
- improved activity event metadata, possibly including actor/user information
- possible optimistic locking for concurrent updates

---

# Why This Schema Demonstrates Software Engineering Concepts

This database schema demonstrates:

- relational database design
- one-to-many relationships
- entity modeling
- foreign-key style references
- ordering strategies
- audit/history design
- timestamp management
- separation between domain entities and API DTOs
- preparation for real-time collaboration and concurrency handling

The schema now supports backend authentication through persisted user accounts and remains intentionally designed for future features such as user-owned boards, board membership, WebSocket updates, and research-based synchronization experiments.
