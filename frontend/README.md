# Frontend — Real-Time Collaborative Engineering Board

This folder contains the React TypeScript frontend for the Real-Time Collaborative Engineering Board.

The frontend connects to the Spring Boot backend through JWT-protected REST APIs and authenticated WebSocket/STOMP subscriptions. Signed-in users can manage owned boards, collaborate on boards shared with them, view actor-attributed activity history, and receive participant-targeted real-time notifications. Unrelated accounts remain isolated.

---

## Purpose

The frontend provides the browser interface for:

- registering and signing in through the backend authentication API
- persisting and validating the authenticated session
- synchronizing login and logout state across browser tabs
- automatically clearing malformed, expired, or backend-rejected sessions
- sending JWT bearer tokens with protected REST and STOMP requests
- viewing boards owned by or shared with the signed-in user
- creating boards owned by the signed-in user
- editing and deleting owned boards
- adding and removing registered board members as the board owner
- receiving real-time board-list updates after membership changes
- selecting an owned or shared board
- viewing, creating, editing, reordering, and deleting columns
- viewing, creating, editing, deleting, and moving tasks
- moving tasks with drag-and-drop or the Move to dropdown fallback
- supporting viewport auto-scroll during task dragging
- viewing actor-attributed board activity history
- receiving authenticated real-time updates as an authorized participant
- displaying inline operation errors and application-level success notifications
- preventing unrelated accounts from accessing board data or real-time events
- comparing manual refresh, HTTP polling, and WebSocket synchronization behavior for research

---

## Technology Stack

The frontend uses:

- React
- TypeScript
- Vite
- Oxlint
- Vitest
- React Testing Library
- user-event
- jest-dom
- jsdom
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

### Run automated tests

```bash
npm test
```

The current suite contains 32 passing tests across seven test files.

### Run tests in watch mode

```bash
npm run test:watch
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
│   ├── boardMembers.ts
│   ├── boards.ts
│   ├── columns.ts
│   ├── config.ts
│   ├── operationSuccess.ts
│   ├── realtimeActivity.ts
│   └── tasks.ts
├── components/
│   ├── OperationFeedbackMessage.tsx
│   └── OperationSuccessToast.tsx
├── features/
│   ├── auth/
│   │   └── AuthPanel.tsx
│   └── boards/
│       ├── ActivityFeed.tsx
│       ├── BoardDetail.tsx
│       ├── BoardList.tsx
│       ├── BoardMembersPanel.tsx
│       ├── ColumnTasks.tsx
│       ├── CreateBoardForm.tsx
│       ├── CreateColumnForm.tsx
│       └── CreateTaskForm.tsx
├── hooks/
│   └── useOperationFeedback.ts
├── test/
│   └── setup.ts
├── types/
│   ├── activity.ts
│   ├── auth.ts
│   ├── board.ts
│   ├── boardMember.ts
│   ├── column.ts
│   └── task.ts
├── App.css
├── App.tsx
├── index.css
└── main.tsx
```

Frontend test files are colocated with the production modules they verify. Vitest configuration is maintained in frontend/vitest.config.ts.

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
10. Stored JWT expiration is decoded and checked before protected application state is restored.
11. Malformed or expired stored sessions are removed automatically.
12. An active session is cleared when its JWT reaches its expiration time.
13. A protected backend response with HTTP 401 clears the stale frontend session.
14. Protected REST API clients read the stored auth session and send `Authorization: Bearer <token>`.
15. The STOMP client sends the same bearer token in its `CONNECT` headers.
16. The backend authenticates the WebSocket principal and delivers events through private `/user/queue/...` destinations.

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
Malformed, expired, and backend-rejected sessions are cleared automatically.
The frontend sends the stored JWT with protected REST requests.
The frontend sends the JWT in the STOMP CONNECT frame.
Board lists include boards owned by or shared with the current account.
New boards are assigned to the authenticated creator.
Board owners retain board administration and membership-management rights.
Owners and approved members can collaborate on columns, tasks, and activity.
Real-time events are delivered through authenticated private user queues.
Unrelated accounts remain isolated.
```

---

## Board Membership and Shared Access

Board owners can manage registered collaborators from the selected board view.

The frontend uses:

```text
GET    /api/boards/{boardId}/members
POST   /api/boards/{boardId}/members
DELETE /api/boards/{boardId}/members/{userAccountId}
```

Membership management remains owner-only. Approved members receive shared-board collaboration access but cannot add or remove other members.

The membership form trims the entered email before submission. Failed additions keep the submitted email available for correction, and changing the email clears the previous inline error. A successful addition clears the input.

Membership changes are synchronized in real time:

- an added account receives the shared board in its board list
- a removed account loses backend access immediately
- unrelated accounts receive no membership notification

A known frontend issue remains after removal. The removed account can retain a stale selected-board shell and board card until manual refresh, even though subsequent board API requests are rejected.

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

## Column Editing and Deletion

Authorized owners and members can edit a column's name and position through:

```text
PATCH /api/columns/{columnId}
```

Column updates record COLUMN_UPDATED activity. The activity message describes name changes, position changes, or both, and identifies the account that performed the operation.

Authorized owners and members can delete a column through:

```text
DELETE /api/columns/{columnId}
```

The frontend asks for confirmation and warns that deleting the column also deletes all contained tasks. The backend performs this child-task cleanup explicitly and records COLUMN_DELETED before removing the column.

Column updates and deletions synchronize to other authorized participants through the existing WebSocket and protected REST refresh flow.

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

The dropdown fallback is retained because it provides a reliable non-drag movement path.

Both movement interactions use the same backend API and report success through the same board-level callback. This prevents dropdown movement from displaying feedback in the source column while drag-and-drop displays it in the destination column.

---

## REST API Integration

The frontend uses typed REST API clients for authentication and board workflows:

```text
POST /api/auth/register
POST /api/auth/login

GET    /api/boards
POST   /api/boards
PATCH  /api/boards/{id}
DELETE /api/boards/{id}

GET    /api/boards/{boardId}/members
POST   /api/boards/{boardId}/members
DELETE /api/boards/{boardId}/members/{userAccountId}

GET    /api/boards/{boardId}/columns
POST   /api/boards/{boardId}/columns
PATCH  /api/columns/{columnId}
DELETE /api/columns/{columnId}

GET    /api/columns/{columnId}/tasks
POST   /api/columns/{columnId}/tasks
PATCH  /api/tasks/{taskId}
PATCH  /api/tasks/{taskId}/move
DELETE /api/tasks/{taskId}

GET /api/activity
GET /api/boards/{boardId}/activity
```

Registration and login are public. Board, column, task, and activity requests use `authenticatedFetch`, which adds the stored JWT as an `Authorization: Bearer <token>` header.

The backend returns boards owned by or shared with the authenticated account. Board administration and membership management remain owner-only, while authorized owners and members can collaborate on columns, tasks, and board activity.

An unrelated account cannot access a board by guessing its numeric ID. Missing and inaccessible resources use the same not-found behavior.

REST remains the reliable source of truth for persisted board state. WebSocket events notify the frontend when authorized state should be refreshed.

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

The backend uses targeted private user delivery rather than shared `/topic/...` broadcasts. Multiple tabs authenticated as the same account receive relevant updates, and approved members receive events for shared boards. Unrelated accounts do not receive those events.

When account-specific board-level events arrive, the frontend refreshes or updates the board list:

1. `BOARD_CREATED`
2. `BOARD_UPDATED`
3. `BOARD_DELETED`
4. `Member added`
5. `Member removed`

Board creation and update events trigger a protected board-list reload. Board deletion removes the deleted board from local state. Membership changes trigger a board-list reload for the affected account so newly shared boards appear and revoked boards can be removed.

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
Backend records an actor-attributed board activity event
→ backend resolves the authorized board participants
→ backend sends the event through targeted private user queues
→ authenticated frontend receives the event
→ Activity Feed updates
→ board, column, or task state refreshes through protected REST requests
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

## Operation Feedback

Operation failures remain inline near the form or control that initiated the request. This keeps validation and backend errors connected to the relevant input.

Successful operations use one application-level notification rendered by `OperationSuccessToast`. The semantic variants are:

- create or add: green with a plus icon
- update or save: sky blue with a check icon
- move: purple with a right-arrow icon
- delete or remove: muted red with a trash icon

Only one success notification is visible at a time. A newer notification replaces the current notification, restarts the dismissal timer, and remains visible for five seconds.

The notification uses a fixed viewport position so operation feedback remains visible while the user scrolls through the board.

Task movement success is reported through a shared board-level callback. Dropdown and drag-and-drop movement therefore use the same destination-based feedback behavior.

Membership feedback follows the same responsibility split:

- successful addition and removal use the global success notification
- validation and backend failures remain inline
- a failed email remains available for correction
- editing the email clears the previous inline error
- successful addition clears the email input

---

## Frontend Automated Testing

The frontend uses:

- Vitest
- React Testing Library
- user-event
- jest-dom
- jsdom

The shared test setup provides deterministic in-memory `localStorage`. Rendered components and stored test sessions are cleared after each test.

The current suite contains 32 passing tests across seven test files.

Current regression coverage includes:

- JWT expiration decoding
- malformed JWT rejection
- future and expired session validation
- malformed and expired stored-session cleanup
- bearer-token request headers
- HTTP 401 session cleanup
- semantic success events and unique notification identities
- semantic notification icons and accessibility attributes
- application-level popup replacement
- five-second popup dismissal
- dismissal-timer restart after replacement
- inline error responsibility
- membership failure and correction behavior
- successful member addition and removal
- cancelled member removal
- required-email validation
- consistent dropdown and drag-and-drop task movement
- inline task-movement failures

The frontend CI workflow is configured to run:

```bash
npm ci
npm test
npm run lint
npm run build
```

The workflow will run after the repository is connected to GitHub. Remote workflow execution has not yet been verified.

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
npm test
npm run lint
npm run build
```

If backend behavior is involved, also run the backend tests:

```bash
cd ../backend

SPRING_DATASOURCE_URL=jdbc:postgresql://localhost:5433/taskboard_db \
SPRING_DATASOURCE_USERNAME=taskboard_user \
SPRING_DATASOURCE_PASSWORD=taskboard_password \
./mvnw test
```

Current verification results:

```text
Backend tests:   136 passed
Frontend tests:  32 passed across seven files
Frontend lint:   0 warnings and 0 errors
Frontend build:  successful
```

Separate backend and frontend GitHub Actions workflows are configured. The workflows have not yet run remotely because the local repository is not connected to GitHub.

Current frontend priorities include:

- automatically closing and removing a selected shared board after the current account's membership is revoked
- adding regression coverage for revoked-board cleanup
- expanding automated coverage alongside future features
- completing the remaining planned features
- completing final UI and responsive-design polish

The complete frontend and backend Docker setup will be created after application behavior and UI work are stable.
