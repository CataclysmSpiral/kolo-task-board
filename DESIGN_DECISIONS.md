# Design Decisions

This document records the major engineering decisions made during the development of the Real-Time Collaborative Engineering Board.

The purpose of this document is to show not only what was built, but why specific technical choices were made.

## Decision 1: Full-Stack Browser-Based Application

A browser-based interface was chosen because it makes the system immediately understandable and easy to interact with.

Instead of requiring users to run a command-line tool, users can interact with the system visually through the browser.

## Decision 2: Java Spring Boot Backend

Java and Spring Boot were chosen for the backend because they support strong object-oriented design, layered architecture, REST APIs, database integration, validation, and testing.

This fits the software engineering focus of the project.

## Decision 3: React TypeScript Frontend

React with TypeScript was chosen for the frontend because it provides a structured way to build interactive user interfaces.

TypeScript adds static typing, which helps reduce mistakes as the frontend grows.

The frontend has now been started with React, TypeScript, and Vite. It currently connects to the Spring Boot backend board API, displays boards from PostgreSQL, and allows new boards to be created from the browser.

## Decision 4: PostgreSQL Database

PostgreSQL was chosen because the project needs reliable persistent storage for boards, columns, tasks, and activity history.

A relational database also allows the project to demonstrate schema design, relationships, ordering strategies, and query behavior.

## Decision 5: DTO-Based API Design

The backend uses request and response DTOs instead of exposing database entities directly through the API.

This keeps the internal database model separate from the public API contract.

Examples include:

- CreateBoardRequest
- BoardResponse
- CreateBoardColumnRequest
- BoardColumnResponse
- CreateTaskRequest
- MoveTaskRequest
- TaskResponse
- ActivityEventResponse

## Decision 6: Activity Event History

The system records important actions as activity events.

Current event types include:

- BOARD_CREATED
- COLUMN_CREATED
- TASK_CREATED
- TASK_MOVED

This makes the project more than a basic CRUD task board.

Activity events provide a foundation for:

- activity feeds
- audit/history views
- real-time WebSocket broadcasting
- synchronization research

## Decision 7: WebSockets for Real-Time Collaboration

A backend WebSocket/STOMP foundation has been implemented for real-time collaboration.

The backend exposes a WebSocket endpoint at:

    /ws

Activity events are currently broadcast to:

    /topic/activity

Board-specific activity events are also broadcast to:

    /topic/boards/{boardId}/activity

This design allows important backend events, such as task creation and task movement, to be pushed to connected clients.

Frontend WebSocket integration is planned for a later phase.

This approach is more suitable for collaboration than making the frontend repeatedly ask the backend for updates through polling.

## Decision 8: Layered Backend Architecture

The backend is organized into clear layers:

- Controller layer
- DTO layer
- Service layer
- Repository layer
- Model/entity layer

This separation keeps the code easier to understand, test, and extend.

## Decision 9: Automated Testing

The backend includes automated controller and service tests.

Controller tests verify API behavior.

Service tests verify business logic, including activity-event recording and task movement.

## Decision 10: Step-by-Step Incremental Development

The project is built in small, meaningful increments.

Each major step is tested and committed separately.

This creates a clear development history and reduces the risk of large untested changes.

## Decision 11: Structured API Error Responses

The backend uses structured JSON error responses for not-found resources.

Instead of returning empty HTTP 404 responses, the API returns useful error information such as:

    {
      "status": 404,
      "error": "Not Found",
      "message": "Board not found with ID: 999",
      "path": "/api/boards/999",
      "timestamp": "2026-07-03T12:30:57.813144Z"
    }

This decision improves frontend integration because client applications can show clear error messages to users and developers.

The structured error response system currently uses:

- ApiErrorResponse
- ResourceNotFoundException
- GlobalExceptionHandler

This keeps error handling consistent across the REST API.

## Decision 12: Frontend-Backend REST Integration

The first frontend integration milestone uses REST API calls from the React frontend to the Spring Boot backend.

The frontend currently calls:

```text
GET /api/boards
POST /api/boards
GET /api/boards/{boardId}/columns
POST /api/boards/{boardId}/columns
GET /api/columns/{columnId}/tasks
POST /api/columns/{columnId}/tasks
```

This allows the browser interface to display persisted board data, create new boards, show selected board details, display board columns, create new columns, display tasks inside columns, and create new tasks through the backend instead of using mock data.

This decision keeps the frontend connected to the real backend contract early in development. It also prepares the project for task movement, activity feeds, WebSocket-based activity updates, authentication, and multi-user collaboration features.
