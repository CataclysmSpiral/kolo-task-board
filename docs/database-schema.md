# Kolo Database Schema

## Overview

Kolo uses PostgreSQL 17 for durable application data.

The schema is managed through Flyway migrations and validated by Hibernate at application startup. Hibernate does not create or update the production schema.

The current schema stores:

- registered user accounts;
- owned boards;
- shared-board memberships;
- ordered board columns;
- ordered tasks;
- actor-attributed Activity events;
- Flyway migration history.

The current domain tables are:

```text
user_accounts
boards
board_members
board_columns
tasks
activity_events
```

Flyway also maintains:

```text
flyway_schema_history
```

The schema supports:

- normalized email-based authentication;
- BCrypt password storage;
- mutable display names;
- authoritative board ownership;
- additional shared-board membership;
- ordered columns and tasks;
- actor-attributed Activity history;
- current display-name resolution for historical Activity;
- owner-or-member authorization queries;
- authenticated workspace search;
- deterministic Docker demo data.

---

# High-Level Relationship Model

```text
user_accounts
    |
    | 1
    |
    +--------------------------< boards
    |                              |
    |                              | 1
    |                              |
    |                              +----------< board_columns
    |                              |                 |
    |                              |                 | 1
    |                              |                 |
    |                              |                 +----------< tasks
    |                              |
    |                              +----------< board_members >----------+
    |                                                                  |
    +------------------------------------------------------------------+
    |
    +--------------------------< activity_events
```

A more explicit relationship view is:

```text
UserAccount
    |
    | owns
    v
Board
    |
    | contains
    v
BoardColumn
    |
    | contains
    v
Task

UserAccount
    |
    | receives shared access through
    v
BoardMember
    |
    | refers to
    v
Board

UserAccount
    |
    | performs
    v
ActivityEvent
```

## Relationship Summary

| Parent | Child | Relationship |
|---|---|---|
| `user_accounts` | `boards` | One account can own many boards |
| `user_accounts` | `board_members` | One account can hold many board memberships |
| `boards` | `board_members` | One board can have many additional members |
| `boards` | `board_columns` | One board can contain many columns |
| `board_columns` | `tasks` | One column can contain many tasks |
| `user_accounts` | `activity_events` | One account can perform many Activity events |

The authoritative owner remains stored in:

```text
boards.owner_id
```

Additional collaborators are stored separately in:

```text
board_members
```

The board owner is not duplicated as a membership row.

---

# Table: `user_accounts`

## Purpose

Stores registered Kolo accounts.

Each account has:

- a mutable display name;
- a unique normalized email address;
- a BCrypt password hash;
- creation and update timestamps.

## Columns

| Column | PostgreSQL type | Null allowed | Key or constraint | Purpose |
|---|---|---:|---|---|
| `id` | `BIGINT` | No | Primary key, identity-generated | Account identifier |
| `created_at` | `TIMESTAMP(6) WITH TIME ZONE` | No |  | Creation time |
| `display_name` | `VARCHAR(120)` | No |  | Public name shown in Kolo |
| `email` | `VARCHAR(254)` | No | Unique | Normalized login email |
| `password_hash` | `VARCHAR(100)` | No |  | BCrypt password hash |
| `updated_at` | `TIMESTAMP(6) WITH TIME ZONE` | No |  | Last account update |

## Constraints

```text
PRIMARY KEY (id)
UNIQUE (email)
```

The named unique constraint is:

```text
uk_user_accounts_email
```

## Email Behavior

Registration and login normalize email addresses before persistence or lookup.

The stored email is used as:

- the unique registration identity;
- the login identity;
- the JWT subject;
- the authenticated WebSocket principal name;
- the target identifier for private user destinations.

## Password Behavior

Kolo stores only BCrypt password hashes.

The database never stores:

- plain-text passwords;
- reversible encrypted passwords;
- authentication tokens.

The API never returns `password_hash`.

## Mutable Display Names

`display_name` is mutable presentation data.

Authenticated accounts can update the value through:

```text
PATCH /api/users/me
```

The update:

- applies only to the authenticated account;
- trims surrounding whitespace;
- rejects blank values;
- allows at most 120 characters;
- updates `updated_at`.

Changing `display_name` does not change:

- the account ID;
- the email login identity;
- board ownership;
- board memberships;
- Activity actor relationships.

## Historical Activity Names

Activity events reference the actor through:

```text
activity_events.actor_id
```

When Activity is loaded, the response resolves the actor account's current `display_name`.

Therefore, historical Activity can display the account's latest name without rewriting every historical event row.

---

# Table: `boards`

## Purpose

Stores top-level Kolo boards.

Every board has exactly one authoritative owner.

## Columns

| Column | PostgreSQL type | Null allowed | Key or constraint | Purpose |
|---|---|---:|---|---|
| `id` | `BIGINT` | No | Primary key, identity-generated | Board identifier |
| `created_at` | `TIMESTAMP(6) WITH TIME ZONE` | No |  | Creation time |
| `description` | `VARCHAR(500)` | Yes |  | Optional board description |
| `name` | `VARCHAR(120)` | No |  | Board name |
| `updated_at` | `TIMESTAMP(6) WITH TIME ZONE` | No |  | Last board update |
| `owner_id` | `BIGINT` | No | Foreign key | Authoritative owner |

## Foreign Key

```text
boards.owner_id
    -> user_accounts.id
```

The named foreign-key constraint is:

```text
fk_boards_owner
```

## Index

```text
idx_boards_owner_id
```

This index supports ownership-based board lookup.

## Ownership Behavior

Board creation assigns the authenticated account as owner.

The client does not submit `owner_id`.

The owner can:

- edit the board;
- delete the board;
- list members;
- add members;
- remove members.

Membership does not overwrite or duplicate ownership.

## Accessible Board Queries

The board repository supports a combined owned-or-shared query.

A board is accessible when:

```text
board.owner_id = authenticated account ID
```

or a corresponding membership exists in:

```text
board_members
```

Accessible boards are returned newest first.

## Workspace Search

Board search matches accessible boards by:

- lowercased board name;
- lowercased board description.

Authorization is applied inside the repository query so unrelated boards do not enter the result set.

---

# Table: `board_members`

## Purpose

Stores additional registered accounts that can collaborate on shared boards.

The table does not represent board ownership.

## Columns

| Column | PostgreSQL type | Null allowed | Key or constraint | Purpose |
|---|---|---:|---|---|
| `id` | `BIGSERIAL` | No | Primary key | Membership identifier |
| `board_id` | `BIGINT` | No | Foreign key | Shared board |
| `user_account_id` | `BIGINT` | No | Foreign key | Additional member account |
| `created_at` | `TIMESTAMP WITH TIME ZONE` | No | Default current timestamp | Time access was granted |

## Foreign Keys

```text
board_members.board_id
    -> boards.id
    ON DELETE CASCADE
```

Named constraint:

```text
fk_board_members_board
```

```text
board_members.user_account_id
    -> user_accounts.id
    ON DELETE CASCADE
```

Named constraint:

```text
fk_board_members_user_account
```

## Unique Constraint

A board and account pair can appear only once:

```text
UNIQUE (board_id, user_account_id)
```

Named constraint:

```text
uk_board_members_board_user
```

This prevents duplicate membership rows.

## Index

```text
idx_board_members_user_account_id
```

The index supports lookup of boards shared with one account.

## Membership Rules

The service layer enforces:

- the submitted email is normalized;
- the account must already exist;
- the authoritative owner cannot be added as a member;
- duplicate membership is rejected;
- only the owner can list, add, or remove members.

## Membership Ordering

Members are retrieved by:

```text
created_at ASC
```

This presents members in the order access was granted.

Memberships belonging to one account can also be retrieved newest first for accessible-board behavior.

## Membership Activity

Successful addition persists:

```text
MEMBER_ADDED
```

Successful removal persists:

```text
MEMBER_REMOVED
```

The authenticated board owner is stored as the Activity actor.

Membership persistence and Activity persistence occur transactionally before targeted synchronization is delivered.

## Deletion Behavior

Deleting a board removes its membership rows through:

```text
ON DELETE CASCADE
```

Deleting an account also removes membership rows through:

```text
ON DELETE CASCADE
```

The owner relationship in `boards.owner_id` does not use cascade deletion.

---

# Table: `board_columns`

## Purpose

Stores ordered workflow columns inside boards.

Examples include:

```text
Backlog
In Progress
Review
Done
```

## Columns

| Column | PostgreSQL type | Null allowed | Key or constraint | Purpose |
|---|---|---:|---|---|
| `id` | `BIGINT` | No | Primary key, identity-generated | Column identifier |
| `created_at` | `TIMESTAMP(6) WITH TIME ZONE` | No |  | Creation time |
| `name` | `VARCHAR(120)` | No |  | Visible column name |
| `position` | `INTEGER` | No |  | Zero-based board ordering |
| `updated_at` | `TIMESTAMP(6) WITH TIME ZONE` | No |  | Last column update |
| `board_id` | `BIGINT` | No | Foreign key | Parent board |

The SQL identifier is quoted in the migration:

```sql
"position"
```

This avoids conflicts with SQL terminology.

## Foreign Key

```text
board_columns.board_id
    -> boards.id
```

Named constraint:

```text
fk_board_columns_board
```

The migration does not declare `ON DELETE CASCADE` for this relationship.

## Column Ordering

Columns are retrieved through:

```text
findByBoardIdOrderByPositionAsc
```

Positions are zero-based:

```text
0 = first column
1 = second column
2 = third column
```

Column position is an application-managed ordering value.

The current database does not define a unique constraint on:

```text
(board_id, position)
```

Validation and ordering behavior are enforced by the service layer.

## Column Updates

The application can update:

- name;
- position;
- both name and position.

`updated_at` changes through JPA lifecycle handling.

Activity messages describe the actual old and new values.

## Column Deletion

The `tasks.column_id` foreign key does not use database cascade deletion.

The service therefore explicitly deletes tasks contained in the column before deleting the column.

This makes deletion behavior clear, transactional, and directly testable.

---

# Table: `tasks`

## Purpose

Stores ordered work items inside board columns.

## Columns

| Column | PostgreSQL type | Null allowed | Key or constraint | Purpose |
|---|---|---:|---|---|
| `id` | `BIGINT` | No | Primary key, identity-generated | Task identifier |
| `created_at` | `TIMESTAMP(6) WITH TIME ZONE` | No |  | Creation time |
| `description` | `VARCHAR(1000)` | Yes |  | Optional detailed description |
| `position` | `INTEGER` | No |  | Zero-based column ordering |
| `title` | `VARCHAR(160)` | No |  | Task title |
| `updated_at` | `TIMESTAMP(6) WITH TIME ZONE` | No |  | Last task update |
| `column_id` | `BIGINT` | No | Foreign key | Parent column |

The SQL identifier is quoted in the migration:

```sql
"position"
```

## Foreign Key

```text
tasks.column_id
    -> board_columns.id
```

Named constraint:

```text
fk_tasks_column
```

The migration does not declare `ON DELETE CASCADE`.

## Task Ordering

Tasks are retrieved through:

```text
findByColumnIdOrderByPositionAsc
```

Positions are zero-based:

```text
0 = first task
1 = second task
2 = third task
```

The database does not define a unique constraint on:

```text
(column_id, position)
```

Task ordering is maintained as a service invariant.

## Normalized Position Invariant

The task service maintains contiguous positions after:

- task creation;
- same-column movement;
- cross-column movement;
- task deletion.

A normalized column uses:

```text
0, 1, 2, 3, ...
```

without gaps.

## Same-Column Movement

For same-column movement, the service:

1. loads tasks ordered by position;
2. removes the moved task from the list;
3. clamps the requested position;
4. inserts the task at the destination;
5. rewrites every affected position contiguously.

Move up and Move down controls use this behavior.

## Cross-Column Movement

For cross-column movement, the service:

1. removes the task from the source ordering;
2. normalizes the source column;
3. clamps the target position;
4. inserts the task into the target ordering;
5. normalizes the target column;
6. updates the task's column relationship.

## Position Clamping

The service:

- rejects negative positions;
- clamps oversized same-column positions to the final valid index;
- clamps oversized cross-column positions to the target-column end.

## No-Op Movement

Moving a task to its current column and position is a no-op.

A no-op:

- does not write task data;
- does not create `TASK_MOVED`;
- returns the existing task response.

## Workspace Search

Task search matches accessible tasks by:

- lowercased title;
- lowercased description.

Authorization is included in the repository query.

Task search results include:

- task ID and title;
- optional description;
- parent column context;
- parent board context.

---

# Table: `activity_events`

## Purpose

Stores durable actor-attributed history for important Kolo operations.

## Columns

| Column | PostgreSQL type | Null allowed | Key or constraint | Purpose |
|---|---|---:|---|---|
| `id` | `BIGINT` | No | Primary key, identity-generated | Activity identifier |
| `board_id` | `BIGINT` | Yes | Scalar context only | Related board ID |
| `column_id` | `BIGINT` | Yes | Scalar context only | Related column ID |
| `created_at` | `TIMESTAMP(6) WITH TIME ZONE` | No |  | Event creation time |
| `event_type` | `VARCHAR(80)` | No |  | Event classification |
| `message` | `VARCHAR(500)` | No |  | Human-readable event description |
| `task_id` | `BIGINT` | Yes | Scalar context only | Related task ID |
| `actor_id` | `BIGINT` | No | Foreign key | Account that performed the action |

## Actor Foreign Key

```text
activity_events.actor_id
    -> user_accounts.id
```

Named constraint:

```text
fk_activity_events_actor
```

The migration does not use cascade deletion for the actor relationship.

## Indexes

```text
idx_activity_events_actor_id
idx_activity_events_actor_board_id
```

These indexes support actor-specific and actor-plus-board access patterns.

## Scalar Context IDs

The following columns are not declared as foreign keys:

```text
board_id
column_id
task_id
```

They are optional scalar context identifiers.

This allows Activity history to survive deletion of the related:

- board;
- column;
- task.

## Persisted Event Types

Kolo persists:

```text
BOARD_CREATED
BOARD_UPDATED
BOARD_DELETED
COLUMN_CREATED
COLUMN_UPDATED
COLUMN_DELETED
TASK_CREATED
TASK_UPDATED
TASK_MOVED
TASK_DELETED
MEMBER_ADDED
MEMBER_REMOVED
```

## Actor-Name Resolution

Activity rows store the actor relationship, not a copied display-name string.

When Activity is loaded:

```text
activity_events.actor_id
    -> user_accounts.display_name
```

The response therefore uses the actor's current display name.

Changing an account's display name does not rewrite Activity rows.

## Activity Ordering

Activity is retrieved:

```text
created_at DESC
```

This presents newest events first.

## Accessible Global Activity

The repository returns Activity when:

- the event belongs to a board currently owned by the account;
- the event belongs to a board currently shared with the account;
- the event is boardless and was created by the account;
- the event refers to a deleted board and was created by the account.

This preserves useful personal history while preventing unrelated-account exposure.

## Board-Specific Activity

Board-specific Activity is retrieved by:

```text
board_id
```

The service verifies owner-or-member board access before querying the events.

---

# Table: `flyway_schema_history`

## Purpose

Flyway manages its own schema-history table.

The table records:

- migration version;
- migration description;
- script name;
- checksum;
- installation time;
- execution duration;
- success state.

Application code does not write this table directly.

---

# Constraints and Deletion Behavior

## Constraint Summary

| Relationship or value | Constraint behavior |
|---|---|
| `user_accounts.email` | Unique |
| `boards.owner_id` | Required foreign key |
| `board_members.board_id` | Required foreign key, delete cascade |
| `board_members.user_account_id` | Required foreign key, delete cascade |
| Board/member pair | Unique |
| `board_columns.board_id` | Required foreign key |
| `tasks.column_id` | Required foreign key |
| `activity_events.actor_id` | Required foreign key |
| Activity board/column/task IDs | Optional scalar values, not foreign keys |

## Database Cascades

The schema declares database-level cascade deletion only for:

```text
board_members.board_id
board_members.user_account_id
```

Other child cleanup is controlled by application services.

This separation keeps important deletion behavior explicit and testable.

## Service-Controlled Cleanup

The application explicitly handles:

- tasks before column deletion;
- board-related child data during board deletion;
- task-position normalization after task deletion;
- source and target normalization during task movement;
- Activity recording before destructive operations.

---

# Ordering Strategy

## Column Positions

Column positions are:

- stored as integers;
- zero-based;
- ordered ascending when loaded;
- editable through column updates.

The database does not enforce contiguous column positions.

## Task Positions

Task positions are:

- stored as integers;
- zero-based;
- ordered ascending when loaded;
- normalized by the service layer.

The service maintains contiguous task positions.

## Human-Readable Positions

Task movement Activity uses one-based positions for readability.

Example:

```text
database position 0
    -> Activity position 1
```

---

# Timestamp Strategy

The original domain tables use:

```text
TIMESTAMP(6) WITH TIME ZONE
```

for creation and update timestamps.

The `board_members` migration uses:

```text
TIMESTAMP WITH TIME ZONE
```

with:

```text
DEFAULT CURRENT_TIMESTAMP
```

JPA entities use:

```text
java.time.Instant
```

## Creation Timestamps

`@PrePersist` assigns creation timestamps for the original JPA entities.

Creation timestamps are not updated after insertion.

## Update Timestamps

Mutable entities update `updated_at` through `@PreUpdate`.

Mutable entities include:

- user accounts;
- boards;
- board columns;
- tasks.

Memberships and Activity events are append-style records and do not have `updated_at`.

---

# Flyway Migration History

## V1: Initial Schema

File:

```text
V1__initial_schema.sql
```

Creates:

- `activity_events`;
- `boards`;
- `board_columns`;
- `tasks`;
- `user_accounts`.

The initial Activity table did not yet have an actor relationship.

The initial board table did not yet have an owner relationship.

## V2: Add Board Ownership

File:

```text
V2__add_board_ownership.sql
```

Adds:

```text
boards.owner_id
activity_events.owner_id
```

The migration safely backfills existing rows only when exactly one account exists.

It then:

- makes both columns non-null;
- adds account foreign keys;
- creates ownership and Activity indexes.

## V3: Rename Activity Owner to Actor

File:

```text
V3__rename_activity_owner_to_actor.sql
```

Renames:

```text
activity_events.owner_id
    -> activity_events.actor_id
```

It also renames:

- the foreign-key constraint;
- the actor index;
- the actor-plus-board index.

This separates event attribution from board ownership.

A board member can perform Activity without becoming the board owner.

## V4: Add Board Memberships

File:

```text
V4__add_board_members.sql
```

Creates:

```text
board_members
```

The migration adds:

- board foreign key with delete cascade;
- account foreign key with delete cascade;
- unique board/account membership constraint;
- member-account lookup index.

---

# Hibernate Schema Validation

The application uses Flyway as the schema authority.

Hibernate validates the entity mappings against the migrated schema.

This prevents Hibernate from silently creating or changing production tables.

Schema changes must be introduced through a new Flyway migration.

---

# PostgreSQL and Docker Persistence

The Docker Compose environment runs:

```text
postgres:17
```

The database configuration uses:

```text
Database: taskboard_db
User:     taskboard_user
Host port: 5433
```

PostgreSQL data is stored in a named Docker volume.

Normal shutdown preserves data:

```bash
docker compose down
```

This command removes the PostgreSQL volume and stored application data:

```bash
docker compose down -v
```

The backend waits for PostgreSQL to become healthy before starting.

---

# Deterministic Demo Data

Demo data is not part of a Flyway migration.

It is created by:

```text
DemoDataSeeder
```

under the Spring profile:

```text
demo
```

The Docker backend activates this profile.

## Seeded Accounts

```text
Demo Owner
owner@kolo.local

Demo Collaborator
collaborator@kolo.local
```

The prepared password is encoded through the configured BCrypt password encoder before persistence.

## Seeded Boards

```text
Kolo Release Workspace
Owner Planning Notes
```

The shared workspace includes:

- one membership;
- four ordered workflow columns;
- ordered tasks;
- seeded Activity.

The private workspace remains visible only to Demo Owner.

## Seeder Idempotency

At startup:

- if both demo accounts are absent, the full dataset is created transactionally;
- if both demo accounts exist, no duplicate data is created;
- if only one demo account exists, startup fails with a partial-initialization error.

## Why Demo Data Is Not a Migration

Flyway migrations define schema evolution.

The demo seeder defines optional application data for one runtime profile.

Keeping demo data outside Flyway avoids:

- inserting reviewer accounts into every environment;
- coupling demonstration content to schema history;
- requiring an artificial authenticated request during startup;
- publishing interactive real-time events before browser sessions exist.

---

# Repository Query Responsibilities

## User Accounts

The account repository supports:

```text
findByEmail
existsByEmail
```

The application supplies normalized email values.

## Boards

The board repository supports:

- owned-board lookup;
- owner-loaded board lookup;
- owned-or-shared board listing;
- owner-only lookup;
- accessible board search by name or description.

## Memberships

The membership repository supports:

- duplicate membership checks;
- exact board/account membership lookup;
- members ordered by grant time;
- memberships belonging to one account.

## Columns

The column repository supports:

- board columns ordered by position;
- ownership-aware legacy lookups;
- accessible search by column name.

## Tasks

The task repository supports:

- column tasks ordered by position;
- ownership-aware legacy lookups;
- accessible search by title or description.

## Activity

The Activity repository supports:

- board Activity ordered newest first;
- global Activity ordered newest first;
- accessible Activity across owned and shared boards;
- actor access to boardless or deleted-board history.

Repository-level authorization in search queries prevents unrelated content from entering the service result set.

---

# Data Integrity Invariants

The application maintains the following invariants:

```text
Every board has one owner.
The owner is not duplicated as a member.
A board/account membership pair is unique.
Every column belongs to one board.
Every task belongs to one column.
Every Activity event has one actor.
Task positions remain contiguous within each column.
Emails are normalized before persistence and lookup.
Passwords are stored only as BCrypt hashes.
Protected search returns only owned or shared content.
```

Some invariants are database constraints.

Others are service-layer invariants because they involve authorization, ordering, or multi-row normalization.

---

# Verification Baseline

The verified backend suite contains:

```text
165 tests
0 failures
0 errors
0 skipped
```

Database-related coverage includes:

- application context and migration startup;
- account persistence;
- unique email behavior;
- board ownership;
- board membership;
- accessible-board queries;
- owner-or-member authorization;
- member addition and removal;
- membership Activity persistence;
- revoked-access behavior;
- column ordering;
- task ordering;
- same-column movement;
- cross-column movement;
- position clamping;
- contiguous-position normalization;
- Activity persistence;
- accessible Activity queries;
- workspace-search queries;
- deterministic demo seeding.

The Docker acceptance baseline also confirms:

- PostgreSQL 17 starts healthy;
- Flyway applies the schema;
- Hibernate validates the schema;
- demo accounts are unique;
- demo password values are BCrypt hashes;
- demo restarts do not duplicate data;
- the named volume preserves state during normal restart.

---

# Current Database Boundaries

The database schema is complete for the current Kolo portfolio scope.

Current boundaries include:

- task and column ordering invariants are service-managed rather than enforced by unique position constraints;
- simultaneous writes do not use optimistic-lock version columns;
- the verified runtime uses one PostgreSQL instance;
- public deployment backup and recovery procedures are not configured;
- demo data is designed for the local Docker profile;
- schema documentation is maintained manually rather than generated from migrations.

These boundaries do not block the verified Kolo workflow. They identify additional controls that would be relevant only for a larger production deployment.
