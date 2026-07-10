# Frontend — Real-Time Collaborative Engineering Board

This folder contains the React TypeScript frontend for the Real-Time Collaborative Engineering Board.

The frontend connects to the Spring Boot backend through REST APIs and WebSocket/STOMP activity subscriptions.

---

## Purpose

The frontend provides the browser interface for:

- registering a user account through the backend authentication API
- logging in through the backend authentication API
- persisting the auth session in localStorage
- synchronizing login/logout state across browser tabs
- viewing boards from the backend after login
- creating boards
- editing boards
- deleting boards
- selecting a board
- refreshing the board list in real time after board creation, editing, and deletion events
- viewing board columns
- creating columns
- viewing tasks inside columns
- creating tasks
- editing tasks
- deleting tasks
- moving tasks between columns using drag-and-drop
- moving tasks between columns using the Move to dropdown fallback
- viewing board-specific activity history
- receiving real-time activity updates
- comparing manual refresh, HTTP polling, and WebSocket synchronization behavior for research

---

## Technology Stack

The frontend uses:

- React
- TypeScript
- Vite
- Oxlint
- STOMP over WebSocket
- SockJS fallback client

Important real-time dependencies:

```text
@stomp/stompjs
sockjs-client
@types/sockjs-client
```

---

## Local Development Requirements

The frontend expects the backend to be running at:

```text
http://localhost:8080
```

The Vite development server runs at:

```text
http://localhost:5173
```

From the project root, the backend should usually be started with Docker PostgreSQL:

```bash
cd backend
SPRING_DATASOURCE_URL=jdbc:postgresql://localhost:5433/taskboard_db ./mvnw spring-boot:run
```

---

## Environment Configuration

The backend API base URL is configured in:

```text
src/api/config.ts
```

Default value:

```text
http://localhost:8080
```

The frontend can also use:

```text
VITE_API_BASE_URL
```

if a different backend URL is needed.

---

## Available Scripts

Run these commands from the `frontend` folder.

### Start development server

```bash
npm run dev
```

Expected local URL:

```text
http://localhost:5173
```

### Run lint checks

```bash
npm run lint
```

Expected successful output:

```text
Found 0 warnings and 0 errors.
```

### Build production bundle

```bash
npm run build
```

Expected successful output:

```text
✓ built
```

### Preview production build

```bash
npm run preview
```

---

## Frontend Structure

Current source structure:

```text
src/
├── api/
│   ├── activity.ts
│   ├── auth.ts
│   ├── boards.ts
│   ├── columns.ts
│   ├── config.ts
│   ├── realtimeActivity.ts
│   └── tasks.ts
├── features/
│   ├── auth/
│   │   └── AuthPanel.tsx
│   └── boards/
│       ├── ActivityFeed.tsx
│       ├── BoardDetail.tsx
│       ├── BoardList.tsx
│       ├── ColumnTasks.tsx
│       ├── CreateBoardForm.tsx
│       ├── CreateColumnForm.tsx
│       └── CreateTaskForm.tsx
├── types/
│   ├── activity.ts
│   ├── auth.ts
│   ├── board.ts
│   ├── column.ts
│   └── task.ts
├── App.css
├── App.tsx
├── index.css
└── main.tsx
```

---

## Authentication UI

The frontend now includes a register/login interface backed by the Spring Boot authentication API.

Authentication endpoints used by the frontend:

```text
POST /api/auth/register
POST /api/auth/login
```

The authentication UI is implemented in:

```text
src/features/auth/AuthPanel.tsx
```

The typed authentication API client is implemented in:

```text
src/api/auth.ts
```

The authentication types are implemented in:

```text
src/types/auth.ts
```

Current frontend authentication behavior:

1. When no auth session exists, the app shows the register/login panel instead of the board list.
2. A successful registration signs the user in immediately.
3. A successful login signs the user in.
4. The signed-in panel shows the user's display name and email.
5. The auth session is stored in localStorage.
6. Refreshing the page keeps the user signed in.
7. Logging out removes the auth session.
8. Login/logout changes synchronize across browser tabs through the browser storage event.

Manual browser testing verified:

- invalid login shows `Invalid email or password`
- duplicate registration shows `Email is already registered`
- registered users can sign in again
- refresh preserves the auth session
- logout returns the app to the auth panel
- cross-tab login/logout updates without manual refresh
- existing board, task, drag-and-drop, and real-time workflows still work after login

Current scope note:

```text
Frontend register/login UI is implemented.
Backend register/login authentication is implemented.
Board, column, task, and activity APIs are not JWT-protected yet.
User-specific boards and ownership access control are planned next.
```

---

## Board Editing and Deletion

Boards can be edited directly from the board card using the `Edit` button. The inline edit form updates the board name and description through:

```text
PATCH /api/boards/{id}
```

Boards can also be deleted from the board card using the `Delete` button. The delete action asks for browser confirmation before calling:

```text
DELETE /api/boards/{id}
```

Deleting a board also deletes its columns and tasks on the backend.

The board list refreshes in real time when board-level activity events arrive from another browser session:

1. BOARD_CREATED
2. BOARD_UPDATED
3. BOARD_DELETED

Board creation and board update events trigger a board-list reload from the REST API. Board deletion events remove the deleted board immediately from frontend state using the event board ID so the UI updates without waiting for a manual refresh.

---

## Task Editing, Deletion, and Movement

Tasks can be edited directly from the task card using the `Edit` button. The edit form updates the task title and description through:

```text
PATCH /api/tasks/{taskId}
```

Tasks can also be deleted from the task card using the `Delete` button. The delete action asks for browser confirmation before calling:

```text
DELETE /api/tasks/{taskId}
```

Task updates and deletions record activity events in the backend and can update other browser tabs through the existing WebSocket activity flow.

Tasks can be moved between columns in two ways:

1. Drag a task card into another column.
2. Use the `Move to` dropdown on the task card.

Drag-and-drop movement uses the same backend API as the dropdown fallback:

```text
PATCH /api/tasks/{taskId}/move
```

The moved task is placed at the bottom of the target column by sending the next available task position.

The drag-and-drop experience includes viewport auto-scroll. When a user drags a task near the top or bottom edge of the viewport, the page scrolls so off-screen columns can be reached more easily.

The dropdown fallback should be kept because it provides a reliable non-drag movement path.

---

## REST API Integration

The frontend uses typed REST API clients for:

```text
GET /api/boards
POST /api/boards
PATCH /api/boards/{id}
DELETE /api/boards/{id}
GET /api/boards/{boardId}/columns
POST /api/boards/{boardId}/columns
GET /api/columns/{columnId}/tasks
POST /api/columns/{columnId}/tasks
PATCH /api/tasks/{taskId}
PATCH /api/tasks/{taskId}/move
DELETE /api/tasks/{taskId}
GET /api/boards/{boardId}/activity
```

REST remains the reliable source for persisted board state.

---

## WebSocket Integration

The frontend connects to the backend WebSocket/STOMP endpoint:

```text
/ws
```

For global board-list updates, the frontend subscribes to:

```text
/topic/activity
```

For a selected board, the frontend subscribes to:

```text
/topic/boards/{boardId}/activity
```

When global board-level events arrive, the frontend refreshes or updates the board list:

1. BOARD_CREATED
2. BOARD_UPDATED
3. BOARD_DELETED

Board creation and board update events trigger a board-list reload through REST. Board deletion events remove the deleted board immediately from frontend state using the event board ID, so another browser tab does not need a manual refresh.

When selected-board activity events arrive, the frontend:

1. updates the Activity Feed
2. refreshes relevant board/task state through existing REST API clients

This keeps REST as the source of truth while using WebSocket events for real-time notifications.

---

## Activity Feed Synchronization Modes

The Activity Feed currently supports three synchronization modes.

### WebSocket live

Default product behavior.

```text
Backend broadcasts activity event
→ frontend receives event
→ Activity Feed updates
→ board/task state refreshes
```

### HTTP polling

Research comparison mode.

```text
Frontend requests GET /api/boards/{boardId}/activity every 5 seconds
```

The UI displays:

- polling request count
- last-checked timestamp
- `Polling 5s` status badge

### Manual refresh

Research baseline mode.

```text
No automatic update
→ user clicks Refresh activity
→ frontend reloads persisted activity through REST
```

This mode is used as the baseline in the synchronization experiment.

---

## Real-Time Connection States

The Activity Feed shows real-time connection states:

```text
Live
Connecting
Offline
Connection issue
```

Known behavior:

- backend running → `Live`
- backend stopped → `Connecting`
- backend restarted → returns to `Live`
- real-time updates continue after reconnect

---

## Important Vite Compatibility Fix

`sockjs-client` expects a Node-style `global` variable.

The browser/Vite environment uses `globalThis`.

To prevent this runtime error:

```text
Uncaught ReferenceError: global is not defined
```

the frontend config includes this in `vite.config.ts`:

```ts
define: {
  global: 'globalThis',
}
```

Do not remove this unless the SockJS setup is replaced.

---

## Research Support

The frontend supports the synchronization research by providing:

- manual refresh baseline mode
- HTTP polling mode
- WebSocket live mode
- polling request count
- last-checked polling timestamp
- visible connection states

Research documents are stored in:

```text
../research/
```

Screenshot evidence is stored in:

```text
../research/evidence/screenshots/
```

---

## Development Notes

Before committing frontend changes, run:

```bash
npm run lint
npm run build
```

If backend behavior is involved, also run backend tests:

```bash
cd ../backend
./mvnw test
```

Drag-and-drop task movement is implemented for moving tasks between columns. The `Move to` dropdown remains available as a fallback movement path.
