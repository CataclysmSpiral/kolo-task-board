# Research Plan

## Project

Real-Time Collaborative Engineering Board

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

Both approaches will be implemented or simulated under controlled conditions.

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
- future work

## Connection to System Architecture

The backend activity-event system was intentionally designed to support this research.

Experiment-relevant event types included:

- `BOARD_CREATED`
- `COLUMN_CREATED`
- `TASK_CREATED`
- `TASK_MOVED`

The current persisted event model also includes:

- `BOARD_UPDATED`
- `BOARD_DELETED`
- `COLUMN_UPDATED`
- `COLUMN_DELETED`
- `TASK_UPDATED`
- `TASK_DELETED`

Persisted activity provides a common foundation for:

- activity history
- WebSocket live synchronization
- HTTP polling comparison
- manual-refresh comparison

The original synchronization experiment used a shared board-specific WebSocket topic:

```text
/topic/boards/{boardId}/activity
```

After the experiment, the product evolved to JWT-authenticated STOMP connections, actor-attributed activity, shared-board membership, and participant-targeted private user destinations:

```text
/user/queue/activity
/user/queue/boards/{boardId}/activity
```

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

The product has evolved beyond the original experiment and now includes:

- React TypeScript frontend
- Spring Boot backend
- PostgreSQL persistence
- Flyway migrations `V1` through `V4`
- Hibernate schema validation
- registered user accounts
- backend and frontend authentication
- JWT-protected board, membership, column, task, and activity APIs
- authoritative board ownership
- owner-managed shared-board membership
- owned and shared board lists
- owner-only board and membership administration
- owner-or-member collaboration access
- complete column lifecycle, including editing and deletion
- complete task workflows, including drag-and-drop and dropdown movement
- actor-attributed activity history
- JWT-authenticated STOMP connections
- participant-targeted private user destinations
- targeted `MEMBER_ADDED` and `MEMBER_REMOVED` notifications
- same-account and shared-member real-time updates
- unrelated-account REST and WebSocket isolation
- JWT expiration and frontend session cleanup
- inline operation errors
- application-level semantic success notifications
- Docker Compose PostgreSQL service
- separate backend and frontend GitHub Actions workflow configurations

### Current Verification

Current verification includes:

```text
Backend tests:   136 passing
Frontend tests:  32 passing across seven test files
Frontend lint:   0 warnings and 0 errors
Frontend build:  successful
```

Three-account acceptance testing distinguishes:

```text
Account A: authoritative board owner
Account B: approved board member
Account C: unrelated account
```

Remote GitHub Actions execution has not yet been verified because the repository is not connected to GitHub.

### Remaining Product Work

Remaining product work includes:

- automatically removing a revoked shared board from the affected account’s board list
- automatically closing stale selected-board state after membership revocation
- persisting membership additions and removals in board activity history
- adding revoked-board cleanup regression coverage
- completing remaining planned application features
- final UI and responsive-design polish
- final architecture diagrams and supporting technical evidence
- full-stack containerization

### Possible Future Research

Possible future research includes:

- deployed-environment synchronization measurements
- larger authenticated multi-user scenarios
- more precise timestamp-based delay measurements
- simultaneous-update conflict experiments
- external-broker behavior in a multi-instance deployment

## Post-Experiment Implementation Note

The synchronization experiment was completed before the secured collaboration architecture was introduced.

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

- JWT-authenticated REST and STOMP communication
- authoritative board ownership
- owner-managed shared-board membership
- owner-or-member collaboration
- actor-attributed activity
- participant-targeted private delivery
- targeted membership-change notifications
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

The later product functionality was verified separately through automated tests and three-account acceptance testing. It must not be presented as though it existed during the original experiment.
