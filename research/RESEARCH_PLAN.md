# Research Plan

## Project

Kolo, originally introduced as the Real-Time Collaborative Engineering Board

## Research Topic

Real-time synchronization strategies in collaborative web applications.

## Research Question

How does WebSocket-based synchronization compare with HTTP polling for keeping a collaborative engineering workflow board updated across multiple users?

## Background

Collaborative web applications need to keep multiple clients synchronized when users create, update, or move shared data.

In this project, users interact with boards, columns, tasks, and activity history.

The backend already records important actions as activity events, such as:

- BOARD_CREATED
- COLUMN_CREATED
- TASK_CREATED
- TASK_MOVED

These activity events provide a natural foundation for real-time synchronization because each event represents a meaningful change in the system.

## Motivation

A task board is a practical case for studying synchronization because multiple users may interact with the same board at the same time.

Examples include:

- one user creating a task
- another user moving a task to a different column
- multiple browser sessions viewing the same board
- an activity feed that should update when changes happen

Without real-time synchronization, users may see outdated board state.

## Planned Comparison

This project will compare two update strategies:

1. HTTP polling
2. WebSocket-based updates

## Strategy 1: HTTP Polling

With HTTP polling, the frontend repeatedly asks the backend for updated data at a fixed interval.

Example:

Every 2 seconds:
```http
GET /api/boards/{boardId}/activity
```
Advantages:

- simple to implement
- easy to debug
- works with standard HTTP

Disadvantages:

- creates repeated requests even when nothing changes
- may increase backend workload
- updates may feel delayed depending on polling interval

## Strategy 2: WebSocket Updates

With WebSockets, the frontend opens a persistent connection to the backend.

When an important event happens, the backend pushes an update to connected clients.

Example:

```text
    User moves task
      -> backend records TASK_MOVED
      -> backend broadcasts event
      -> connected clients update automatically
```

Advantages:

- near real-time updates
- fewer unnecessary requests
- better user experience for collaboration

Disadvantages:

- more complex to implement
- requires connection management
- needs careful handling of reconnects and concurrent updates

## Evaluation Criteria

The comparison will consider:

- update delay
- number of network requests
- backend workload
- implementation complexity
- user experience
- suitability for collaborative task movement
- ability to reuse activity events as synchronization messages

## Planned Experiment

The experiment will compare polling and WebSocket synchronization under controlled conditions.

Possible test scenario:

1. Open two browser sessions connected to the same board.
2. Create or move a task in one session.
3. Measure how long it takes for the second session to receive the update.
4. Repeat the test using polling.
5. Repeat the test using WebSocket broadcasting.
6. Compare the results.

## Planned Measurements

The project may measure:

- average update delay in milliseconds
- number of HTTP requests per minute
- number of WebSocket messages per event
- perceived responsiveness
- implementation complexity
- backend log/output observations

## Expected Outcome

The expectation is that WebSocket-based synchronization will provide faster updates and fewer unnecessary network requests than polling.

However, polling may be simpler to implement and easier to debug.

The research will evaluate whether the added complexity of WebSockets is justified for a collaborative engineering workflow board.

## Research Methodology

The project will use an experimental comparison.

Both approaches were implemented or simulated under controlled conditions.

The results will be compared using measured observations and engineering analysis.

The final research report includes:

- research question
- experiment setup
- implementation approach
- measured results
- comparison table
- discussion
- conclusion
- limitations
- further investigation

## Connection to System Architecture

The backend Activity-event system was intentionally designed to support this research.

Experiment-relevant event types included:

- `BOARD_CREATED`
- `COLUMN_CREATED`
- `TASK_CREATED`
- `TASK_MOVED`

The final persisted event model includes:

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
- `MEMBER_ADDED`
- `MEMBER_REMOVED`

Persisted Activity provides a common foundation for:

- durable actor-attributed history
- WebSocket live synchronization
- HTTP polling comparison
- manual-refresh comparison
- protected REST reconciliation after real-time notifications

The original synchronization experiment used a shared board-specific WebSocket topic:

```text
/topic/boards/{boardId}/activity
```

After the experiment, Kolo evolved to JWT-authenticated STOMP connections, authoritative board ownership, shared-board membership, persisted membership Activity, and participant-targeted private user destinations:

```text
/user/queue/activity
/user/queue/boards/{boardId}/activity
```

The account-specific queue supports board-list and membership-change synchronization. The board-specific queue supports Activity and board-state synchronization for authorized owners and members.

The final architecture also provides automatic revoked-board cleanup. A removed account receives a global membership-change notification but no future board-specific delivery.

This later architecture preserves the original synchronization principle. REST remains authoritative for persisted state, while WebSocket notifications tell authorized clients when relevant state has changed.

## Current Status

The planned synchronization research has been completed.

### Research Outputs

Completed research outputs include:

- manual-refresh baseline experiment
- HTTP polling experiment using a five-second interval
- WebSocket live-update experiment
- WebSocket reconnect experiment
- combined result analysis
- final synchronization research report
- eight required evidence screenshots
- evidence-scope documentation

The recorded results remain:

```text
Manual refresh
    -> user-triggered update

HTTP polling
    -> approximately 3-second observed delay
    -> request count increased from 57 to 58
    -> repeated checks every 5 seconds

WebSocket live
    -> almost-instant observed update
    -> no manual refresh required

WebSocket reconnect
    -> Live -> Connecting -> Live
    -> real-time updates continued after reconnect
```

### Current Product Implementation

The product has evolved into Kolo and now includes:

- React 19 and TypeScript frontend
- Spring Boot and Java 21 backend
- PostgreSQL 17 persistence
- Flyway migrations `V1` through `V4`
- Hibernate schema validation
- responsive Kolo Login and Registration
- registered user accounts and BCrypt password hashing
- JWT-protected REST and STOMP communication
- persisted frontend sessions with expiration and HTTP 401 cleanup
- cross-tab login and logout synchronization
- account profile and display-name editing
- current display names in historical Activity
- authenticated workspace search across accessible boards, columns, and tasks
- authoritative board ownership
- owner-managed shared-board membership
- owned, shared, and private boards
- owner-only board and membership administration
- owner-or-member collaboration access
- persisted `MEMBER_ADDED` and `MEMBER_REMOVED` Activity
- automatic board-list synchronization after membership changes
- automatic revoked-board and selected-board cleanup
- complete column creation, editing, positioning, and deletion
- explicit child-task cleanup during column deletion
- task creation, editing, deletion, and cross-column movement
- same-column Move up and Move down ordering
- contiguous zero-based task positions
- actor-attributed Activity history
- JWT-authenticated STOMP connections
- participant-targeted private user destinations
- same-account and shared-member real-time updates
- unrelated-account REST and WebSocket isolation
- inline request errors and application-level success feedback
- responsive desktop, tablet, and mobile layouts
- three-service Docker Compose architecture
- Nginx same-origin `/api` and `/ws` proxying
- deterministic Docker-only demo seeding
- separate backend and frontend GitHub Actions workflow configurations

### Current Verification

Current automated verification includes:

```text
Backend tests:       168 passed
Backend failures:    0
Backend errors:      0
Backend skipped:     0

Frontend test files: 25 passed
Frontend tests:      291 passed
Frontend lint:       0 warnings and 0 errors
Production build:    successful
```

Three-account acceptance testing distinguishes:

```text
Account A: authoritative board owner
Account B: approved board member
Account C: unrelated account
```

Acceptance testing has also verified:

- JWT login for the Docker demo accounts
- owner-only board and membership administration
- owner-or-member workflow collaboration
- persisted membership Activity
- automatic revoked-board cleanup
- current display names in historical Activity
- authenticated workspace-search isolation
- same-column and cross-column task movement
- contiguous task positions
- same-account and shared-member real-time synchronization
- unrelated-account REST and WebSocket isolation
- healthy PostgreSQL, backend, and frontend containers
- deterministic demo restart behavior
- desktop, tablet, and mobile presentation

The repository includes separate GitHub Actions workflow configurations for backend and frontend verification. The documented verification baseline reflects completed local execution; remote CI status is outside the scope of the completed local research experiment.

### Further Investigation

Further investigation beyond the completed Kolo portfolio scope could examine:

- deployed-environment synchronization measurements
- larger authenticated multi-user scenarios
- more precise timestamp-based delay measurements
- simultaneous-update conflict experiments
- external-broker behavior in a multi-instance deployment
- synchronization behavior across horizontally scaled backend instances
- long-duration reconnect and message-loss experiments

## Post-Experiment Implementation Note

The synchronization experiment was completed before the final secured Kolo collaboration architecture was introduced.

The original experiment used:

```text
/topic/boards/{boardId}/activity
```

The current product uses:

```text
/user/queue/activity
/user/queue/boards/{boardId}/activity
```

The post-experiment architecture adds:

- Kolo product identity and responsive authentication
- JWT-authenticated REST and STOMP communication
- authoritative board ownership
- owner-managed shared-board membership
- owner-or-member collaboration
- actor-attributed Activity
- persisted `MEMBER_ADDED` and `MEMBER_REMOVED` Activity
- participant-targeted private delivery
- automatic revoked-board cleanup
- account profile and display-name updates
- current display names in historical Activity
- authenticated workspace search
- normalized same-column task ordering
- full-stack Docker Compose startup
- deterministic Docker demonstration data
- unrelated-account isolation

These additions do not change the original synchronization comparison:

```text
Manual refresh
    -> user-triggered

HTTP polling
    -> interval-triggered

WebSocket
    -> backend-pushed
```

The original experiment results and screenshots remain valid historical evidence for synchronization behavior only.

The later Kolo functionality was verified separately through automated tests, multi-account acceptance testing, and Docker runtime verification. It must not be presented as though it existed during the original experiment.
