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
      GET /api/boards/{boardId}/activity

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

    User moves task
      -> backend records TASK_MOVED
      -> backend broadcasts event
      -> connected clients update automatically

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

The backend activity event system is intentionally designed to support this research.

Current event types include:

- BOARD_CREATED
- COLUMN_CREATED
- TASK_CREATED
- TASK_MOVED

These events can later be used as WebSocket messages.

This allows the same event history system to support both:

- persistent activity history
- real-time client synchronization

## Current Status

Implemented:

- React TypeScript frontend app shell
- frontend board listing through REST API
- frontend board creation through REST API
- browser-tested frontend-backend board flow
- frontend board detail selection
- frontend column listing through REST API
- frontend column creation through REST API
- browser-tested frontend-backend column flow
- frontend task listing through REST API
- frontend task creation through REST API
- browser-tested frontend-backend task flow
- frontend task movement through REST API
- frontend board-specific activity feed through REST API
- frontend WebSocket/STOMP dependency setup
- frontend board-specific WebSocket activity subscription
- real-time activity feed updates across browser tabs
- real-time board refresh after activity events
- browser-tested WebSocket activity update flow
- Vite `globalThis` compatibility fix for `sockjs-client`
- improved WebSocket connection status handling
- browser-tested WebSocket reconnect behavior after backend restart
- duplicate board activity subscription prevention during reconnects
- browser-tested frontend activity feed UI
- REST-based activity refresh after frontend actions
- browser-tested frontend-backend task movement flow
- backend transactional fix for task movement activity-event recording
- optional HTTP polling synchronization comparison mode
- polling request count and last-checked activity metrics
- browser-tested polling comparison UI
- manual refresh baseline mode for synchronization comparison
- browser-tested manual refresh baseline UI
- three-mode synchronization comparison setup
- completed manual-refresh, HTTP polling, and WebSocket synchronization experiment
- recorded manual refresh baseline experiment result
- recorded HTTP polling experiment result
- recorded WebSocket live update experiment result
- recorded WebSocket reconnect experiment result
- final synchronization research report
- research screenshot evidence
- research evidence README
- Spring Boot backend
- PostgreSQL persistence
- board API
- column API
- task API
- task movement API
- activity event history
- backend WebSocket/STOMP foundation
- backend activity event broadcasting
- CORS configuration for local frontend integration
- structured not-found error responses
- structured validation error responses
- Docker Compose PostgreSQL service
- environment-based database configuration
- controller tests
- service tests
- broadcaster tests
- backend CI workflow
- API documentation
- database schema documentation
- architecture documentation
- WebSocket design documentation
- Docker documentation

Planned:

- drag-and-drop task movement improvement
- authentication and authorization research follow-up if needed
- deployed-environment synchronization measurements if the project is later hosted
- larger multi-user synchronization scenarios if required
