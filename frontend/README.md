# Frontend — Real-Time Collaborative Engineering Board

This folder contains the React TypeScript frontend for the Real-Time Collaborative Engineering Board.

The frontend connects to the Spring Boot backend through JWT-protected REST APIs and authenticated WebSocket/STOMP activity subscriptions. Board data, activity history, and real-time notifications are scoped to the signed-in user.

---

## Purpose

The frontend provides the browser interface for:

- registering a user account through the backend authentication API
- logging in through the backend authentication API
- persisting the auth session in localStorage
- synchronizing login/logout state across browser tabs
- sending JWT bearer tokens with protected REST and STOMP requests
- viewing only boards owned by the signed-in user
- creating boards that are automatically assigned to the signed-in user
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
- viewing owner-scoped board activity history
- receiving authenticated, user-specific real-time activity updates
- preventing cross-account board and activity access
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

```bash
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
│   ├── authenticatedFetch.ts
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

The shared authenticated request utility is implemented in:

```text
src/api/authenticatedFetch.ts
```

This utility reads the persisted authentication session and adds the JWT bearer token to protected REST requests.

The authentication types are implemented in:

```text
src/types/auth.ts
```

Current frontend authentication behavior:

1. When no auth session exists, the app shows the register/login panel instead of the board list.
2. A successful registration signs the user in immediately.
3. A successful login signs the user in.
4. The signed-in panel shows the user's display name and email.
5. The auth session is written to localStorage before authenticated board and WebSocket components render.
6. This immediate write prevents the STOMP client from starting before the JWT is available.
7. Refreshing the page keeps the user signed in.
8. Logging out removes the auth session.
9. Login/logout changes synchronize across browser tabs through the browser storage event.
10. Protected REST API clients read the stored auth session and send `Authorization: Bearer <token>`.
11. The STOMP client sends the same bearer token in its `CONNECT` headers.
12. The backend authenticates the WebSocket principal and delivers activity through private `/user/queue/...` destinations.

Manual browser testing verified:

- invalid login shows `Invalid email or password`
- duplicate registration shows `Email is already registered`
- registered users can sign in again
- successful login renders the authenticated UI immediately without requiring a manual refresh
- refresh preserves the auth session
- logout returns the app to the auth panel
- cross-tab login/logout updates without manual refresh
- the original account sees its three migrated boards
- a newly registered second account initially sees an empty board list
- a board created by the second account remains hidden from the original account
- multiple tabs authenticated as the same account receive live updates
- events from the second account remain hidden from the original account
- events from the original account remain hidden from the second account
- real-time status remains `Live` during same-account updates
- existing board, column, task, drag-and-drop, activity, and real-time workflows still work after authentication
- no browser console errors appeared during the two-account isolation test

Current scope note:

```text
Backend register/login authentication is implemented.
Frontend register/login UI is implemented.
JWT tokens are issued after successful authentication.
The frontend sends the stored JWT with protected board, column, task, and activity REST requests.
The frontend sends the JWT in the STOMP CONNECT frame for authenticated WebSocket connections.
Board, column, task, and activity APIs are JWT-protected.
Board lists are user-specific, and new boards are assigned to the authenticated user.
Ownership access control is enforced for boards, columns, tasks, and activity history.
Real-time activity is delivered through authenticated private user queues.
Board membership and shared-board access are planned next.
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

The frontend uses typed REST API clients for authentication and board workflows:

```text
POST /api/auth/register
POST /api/auth/login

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

GET /api/activity
GET /api/boards/{boardId}/activity
```

Registration and login are public. Board, column, task, and activity requests use `authenticatedFetch`, which adds the stored JWT as an `Authorization: Bearer <token>` header.

The backend returns only boards and activity belonging to the authenticated owner. Direct board, column, and task operations are also owner-scoped, so another user's resource cannot be accessed by guessing its numeric ID.

REST remains the reliable source of truth for persisted board state. WebSocket events notify the frontend when owner-accessible state should be refreshed.

---

## WebSocket Integration

The frontend connects to the backend WebSocket/STOMP endpoint:

```text
/ws
```

Before activating the STOMP client, the frontend loads the persisted authentication session. The JWT is sent in the STOMP `CONNECT` headers:

```http
Authorization: Bearer <token>
```

The backend validates the token, loads the matching user account, and establishes the account email as the authenticated WebSocket principal. Connections with missing, blank, malformed, invalid, or unknown-user tokens are rejected.

For user-specific board-list updates, the frontend subscribes to:

```text
/user/queue/activity
```

For a selected board, the frontend subscribes to:

```text
/user/queue/boards/{boardId}/activity
```

The backend sends events with owner-targeted user delivery rather than shared `/topic/...` broadcasts. Multiple tabs authenticated as the same account receive the same live updates, while sessions authenticated as different accounts do not receive each other's board or activity events.

When owner-specific board-level events arrive, the frontend refreshes or updates the board list:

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
Backend records an owner-scoped activity event
→ backend sends the event to the owner's private user queue
→ authenticated frontend receives the event
→ Activity Feed updates
→ board/task state refreshes through protected REST requests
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

SPRING_DATASOURCE_URL=jdbc:postgresql://localhost:5433/taskboard_db \
SPRING_DATASOURCE_USERNAME=taskboard_user \
SPRING_DATASOURCE_PASSWORD=taskboard_password \
./mvnw test
```

The completed ownership and authenticated WebSocket milestone passes 81 backend tests. Frontend verification passes with zero lint warnings or errors and a successful production build.

Drag-and-drop task movement is implemented for moving tasks between columns. The `Move to` dropdown remains available as a fallback movement path.

The next frontend milestone is board membership and shared-board access. Owners will be able to manage members, and existing board, column, task, activity, and real-time authorization will be extended to approved members.
