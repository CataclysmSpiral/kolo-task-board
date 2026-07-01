# Architecture

## Overview

The Real-Time Collaborative Task Board will use a full-stack architecture.

The system will have three main parts:

1. React TypeScript frontend
2. Java Spring Boot backend
3. PostgreSQL database

## Planned High-Level Architecture

```text
Browser Client
     |
     | HTTP REST requests
     | WebSocket connection
     |
Spring Boot Backend
     |
     | SQL queries through application services/repositories
     |
PostgreSQL Database
```

## Frontend Responsibilities

The frontend will be responsible for:

- Showing boards, columns, and tasks
- Sending user actions to the backend
- Receiving real-time updates
- Updating the user interface

## Backend Responsibilities

The backend will be responsible for:

- Handling REST API requests
- Managing business rules
- Persisting data in PostgreSQL
- Broadcasting real-time updates through WebSockets
- Validating data
- Running tests

## Database Responsibilities

The database will store:

- Boards
- Columns
- Tasks
- Task positions
- Activity history

## Development Approach

The project will be developed incrementally:

1. Create backend foundation
2. Connect backend to PostgreSQL
3. Build REST API
4. Build frontend interface
5. Add WebSocket real-time updates
6. Add testing
7. Add research evaluation
8. Polish documentation and GitHub repository
