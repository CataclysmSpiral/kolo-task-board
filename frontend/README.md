# Kolo Frontend

## Overview

This directory contains the React and TypeScript frontend for Kolo, a real-time collaborative task board.

The frontend provides:

- responsive Login and Registration;
- JWT-backed session handling;
- account profile and display-name editing;
- authenticated workspace search;
- account-level workspace totals for accessible boards, columns, and tasks;
- owned and shared board navigation;
- owner-only membership controls;
- column and task workflows;
- same-column task ordering;
- cross-column drag-and-drop;
- actor-attributed Activity;
- WebSocket, polling, and manual synchronization modes;
- a deterministic Docker demo-access experience;
- responsive desktop, tablet, and mobile layouts.

The browser communicates with the Spring Boot backend through typed REST clients and authenticated STOMP/SockJS connections.

---

# Technology Stack

## Runtime Dependencies

The frontend currently uses:

```text
React               19.2.7
React DOM           19.2.7
STOMP.js            7.3.0
SockJS client       1.6.1
```

## Development Dependencies

The frontend toolchain includes:

```text
TypeScript          6.0.2
Vite                8.1.1
Vitest              4.1.10
React Testing Library 16.3.2
user-event          14.6.1
jest-dom            6.9.1
jsdom               29.1.1
Oxlint              1.71.0
```

The exact installed versions remain locked through `package-lock.json`.

---

# Local Development Requirements

Install:

- Node.js 22 or newer (the Docker image uses Node 22 and GitHub Actions uses Node 24), compatible with the repository lock file and Vite 8;
- npm;
- the Kolo Spring Boot backend;
- PostgreSQL through the repository Docker Compose environment or another compatible local setup.

The recommended full-stack path is Docker Compose from the repository root.

For frontend-only local development, install dependencies from this directory:

```bash
npm ci
```

---

# Environment Configuration

The frontend API base URL is defined in:

```text
src/api/config.ts
```

Current behavior:

```ts
export const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL ?? 'http://localhost:8080'
```

## Local Vite Development

Without a configured environment value, the frontend calls:

```text
http://localhost:8080
```

Optional local override:

```text
VITE_API_BASE_URL=http://localhost:8080
```

## Docker Production Build

The frontend Dockerfile builds with:

```text
VITE_API_BASE_URL=""
```

An empty base URL produces relative browser paths such as:

```text
/api/boards
/api/search
/ws
```

Nginx proxies these same-origin paths to the backend container.

---

# Available Scripts

## Install locked dependencies

```bash
npm ci
```

## Start development server

```bash
npm run dev
```

Vite prints the local development URL in the terminal.

The Spring Boot backend must be reachable through the configured API base URL.

## Run automated tests

```bash
npm test
```

The package script runs:

```text
vitest run
```

## Run tests in watch mode

```bash
npm run test:watch
```

## Run lint checks

```bash
npm run lint
```

The package script runs Oxlint.

## Build production bundle

```bash
npm run build
```

The build performs:

```text
TypeScript project build
Vite production build
```

Generated assets are written to:

```text
dist
```

## Preview production build

```bash
npm run preview
```

This starts Vite's local production-preview server. The Docker production path uses Nginx instead.

---

# Frontend Source Structure

```text
src/
├── api/
├── components/
├── features/
│   ├── auth/
│   └── boards/
├── hooks/
├── test/
├── types/
├── App.tsx
├── App.css
├── App.test.tsx
├── index.css
└── main.tsx
```

## `api/`

Typed clients and shared communication behavior:

```text
activity.ts
auth.ts
boards.ts
boardMembers.ts
columns.ts
tasks.ts
userAccount.ts
workspaceSearch.ts
workspaceSummary.ts
authenticatedFetch.ts
realtimeActivity.ts
operationSuccess.ts
config.ts
```


Responsibilities include:

- registration and login;
- authenticated HTTP requests;
- session cleanup after HTTP 401;
- boards and membership;
- columns and tasks;
- account profile updates;
- workspace search;
- workspace totals;
- Activity retrieval;
- STOMP/SockJS communication;
- semantic success-message generation.

## `components/`

Shared interface components include:

```text
KoloBrand
AccountProfileDialog
WorkspaceSearchDialog
DemoAccessDialog
BoardWorkspaceNavigation
IconActionButton
ConfirmationDialog
CollapsibleForm
Presence
OperationFeedbackMessage
OperationSuccessToast
```

## `features/auth/`

Contains the signed-out authentication experience:

```text
AuthPanel.tsx
AuthPanel.test.tsx
```

## `features/boards/`

Contains the authenticated collaboration workspace:

```text
BoardList
BoardDetail
BoardMembersPanel
ColumnTasks
CreateBoardForm
CreateColumnForm
CreateTaskForm
WorkspaceSummary
ActivityFeed
activityPresentation
```

## `hooks/`

Shared React behavior currently includes:

```text
useOperationFeedback
useAutoCollapse
useWorkspaceSummary
```

## `types/`

Typed frontend contracts include:

```text
activity
auth
board
boardMember
column
search
task
workspaceSummary
```

---

# Root Application Architecture

`App.tsx` coordinates the application shell and shared authenticated state.

Current responsibilities include:

- restoring the stored session;
- current account state;
- owned and shared boards;
- selected board;
- selected-board content;
- membership state;
- Activity state;
- account profile dialog;
- workspace search;
- WebSocket connection state;
- global account notifications;
- selected-board notifications;
- operation success feedback;
- logout and expired-session cleanup.

REST remains the authoritative source of persisted state.

WebSocket events notify the frontend that relevant state changed. The application then reloads protected REST resources instead of attempting to reconstruct all domain state from event payloads.

---

# Kolo Product Experience

`KoloBrand` provides the current product identity across signed-out and authenticated views.

The final product experience includes:

- Kolo logo and wordmark;
- browser title and favicon;
- responsive authentication layout;
- focused authenticated workspace;
- consistent neutral graphite visual language with a violet accent;
- semantic success and error presentation;
- styled scroll containers;
- reduced-motion behavior;
- keyboard-accessible dialogs and controls.

Technical identifiers such as API paths, Java package names, database names, and backend service values are not renamed for visual branding.

---

# Authentication UI

`AuthPanel` provides Login and Registration modes within one responsive signed-out experience.

## Login

Login submits:

```text
email
password
```

Successful login stores:

- JWT token;
- token type;
- safe authenticated-account information.

## Registration

Registration submits:

```text
display name
email
password
```

Successful registration returns an authenticated session through the normal backend authentication flow.

## Validation and Feedback

The authentication interface provides:

- required-field validation;
- email validation;
- backend conflict feedback;
- authentication-failure feedback;
- disabled submission while a request is active;
- mode-specific labels and guidance;
- responsive mobile and desktop presentation.

## Demo-Access Entry

The signed-out interface includes:

```text
Want to explore first? View demo access
```

This opens `DemoAccessDialog`.

The entry does not bypass authentication. Reviewers still sign in through the real backend login endpoint.

---

# Authenticated Session Lifecycle

The frontend persists the authenticated session in:

```text
localStorage
```

Before restoring a session, the frontend validates the JWT expiration value.

The session is removed when:

- stored JSON is malformed;
- required session fields are missing;
- the token is expired before restoration;
- a protected request returns HTTP 401;
- the token expires during an active session;
- the user logs out.

## HTTP 401 Cleanup

`authenticatedFetch` adds the stored bearer token to protected requests.

When a protected request returns HTTP 401, the frontend clears the invalid session instead of repeatedly using an unusable token.

## Cross-Tab Synchronization

Browser storage events synchronize login and logout state across tabs for the same origin.

## Session-Safe WebSocket Startup

The real-time client is created only after an authenticated session exists.

Attempting to connect without a session is rejected with a clear error.

---

# Account Profile and Display-Name Editing

`AccountProfileDialog` presents the signed-in account in a focused modal.

The dialog supports:

- current display name;
- account email presentation;
- editable display name;
- validation;
- authenticated update request;
- request errors;
- success feedback;
- Escape dismissal;
- backdrop dismissal;
- focus containment;
- body-scroll locking;
- focus restoration.

The update endpoint is:

```text
PATCH /api/users/me
```

Display-name rules include:

```text
required
non-whitespace
maximum 120 characters
```

Email remains the stable login identity.

## Current Names in Historical Activity

Activity responses resolve the actor account's current display name.

After a successful display-name change, historical Activity can show the updated name without rewriting every historical event row.

The frontend refreshes relevant account and Activity presentation after the update.

---

# Workspace Search

`WorkspaceSearchDialog` provides authenticated search through:

```text
GET /api/search
```

Search is limited to boards owned by or shared with the authenticated account.

## Searchable Content

Search matches accessible:

- board names;
- board descriptions;
- column names;
- task titles;
- task descriptions;
- collaborator context used for board-result matching.

Matching is case-insensitive.

## Result Groups

The backend returns:

```text
boards
columns
tasks
```

The frontend presents:

```text
All
Boards
Columns
Tasks
```

Each backend result group contains at most five results.

## Search Interaction

The dialog supports:

- debounced requests;
- loading and empty states;
- grouped results;
- arrow-key navigation;
- Enter activation;
- Escape dismissal;
- focus containment;
- focus restoration;
- `Command + K` access;
- `Control + K` access.

## Search Navigation

Search results navigate to the exact accessible destination:

- Board results open the matching board.
- Column results scroll to and focus the matching column.
- Task results scroll to and focus the matching task card.

Navigation waits for asynchronously loaded columns and tasks.

The matching destination receives a temporary neutral-silver highlight
for two seconds, followed by a 300 ms fade. Selecting another search
result removes the previous highlight.

If the exact destination does not appear within ten seconds, navigation
falls back to the board workflow without highlighting an unrelated item.

Keyboard focus is preserved. Scrolling and highlight transitions respect
reduced-motion preferences.

Unrelated-account resources never enter the search result set.

---

# Board Navigation

`BoardWorkspaceNavigation` and `BoardList` present boards accessible to the authenticated account.

The frontend distinguishes:

- owned boards;
- shared boards;
- selected board;
- loading, empty, and error states.

Board selection triggers protected loading of:

- board detail;
- columns;
- tasks;
- Activity;
- membership data when the current account is the owner.

---

# Board Creation, Editing, and Deletion

## Creation

`CreateBoardForm` creates a board owned by the authenticated account.

The backend assigns ownership from the JWT-backed security context.

The client does not submit an owner ID.

After creation:

- the board list refreshes;
- the board can be selected;
- `BOARD_CREATED` appears in Activity;
- operation success feedback is shown.

## Editing

Board editing is owner-only.

Editable values include:

```text
name
description
```

After update:

- authoritative board data refreshes;
- owner and connected members receive real-time notification;
- `BOARD_UPDATED` appears in Activity;
- operation success feedback is shown.

## Deletion

Board deletion is owner-only and requires confirmation.

The frontend removes the board using `event.boardId` when real-time `BOARD_DELETED` arrives, because the deleted board can no longer be loaded through REST.

If the selected board is deleted, selected-board state is cleared.

---

# Board Membership and Shared Access

`BoardMembersPanel` is available only to the authoritative board owner.

## Member Listing

The owner can load registered accounts currently granted access to the board.

## Member Addition

The owner adds an existing registered account by email.

The frontend handles:

- email input;
- request state;
- validation errors;
- missing-account response;
- owner-as-member conflict;
- duplicate membership conflict;
- operation success feedback.

Successful addition:

- persists `MEMBER_ADDED` Activity;
- notifies current participants;
- notifies the newly added account;
- reloads the affected account's board list;
- makes the shared board available without manual page refresh.

## Member Removal

The owner can remove an additional member.

Successful removal:

- persists `MEMBER_REMOVED` Activity;
- removes backend access immediately;
- updates the owner and remaining participants;
- sends one global-only notification to the removed account;
- reloads the removed account's accessible boards;
- removes the revoked board card;
- clears selected-board state when the revoked board was selected;
- shows operation success feedback to the initiating owner.

Removed accounts do not receive future board-specific Activity.

---

# Column Workflows

## Column Creation

`CreateColumnForm` creates a column for the selected board.

Owners and approved members can create columns.

After creation:

- columns reload;
- `COLUMN_CREATED` appears in Activity;
- participant sessions receive real-time notification;
- operation success feedback is shown.

## Column Editing

Column editing supports:

```text
name
position
```

Activity messages describe:

- name-only changes;
- position-only changes;
- combined name and position changes.

## Column Deletion

Column deletion requires confirmation.

The backend explicitly deletes tasks contained in the column before deleting the column.

After deletion:

- workflow state reloads;
- `COLUMN_DELETED` appears in Activity;
- connected participants synchronize;
- operation success feedback is shown.

---

# Task Workflows

`ColumnTasks` presents ordered tasks within one board column.

## Task Creation

`CreateTaskForm` submits:

```text
title
description
position
```

After creation:

- task data reloads;
- positions remain normalized;
- `TASK_CREATED` appears in Activity;
- connected participants synchronize;
- operation success feedback is shown.

## Task Editing

Editable values include:

```text
title
description
```

After update:

- task data reloads;
- `TASK_UPDATED` appears in Activity;
- connected participants synchronize;
- operation success feedback is shown.

## Task Deletion

Task deletion requires confirmation.

After deletion:

- remaining task positions are normalized;
- `TASK_DELETED` appears in Activity;
- connected participants synchronize;
- operation success feedback is shown.

---

# Destructive-Action Confirmation

`ConfirmationDialog` provides one reusable Kolo confirmation experience for:

- board deletion;
- column deletion;
- task deletion;
- board-member removal.

The component replaces browser-native confirmation windows with an accessible application dialog that provides:

- action-specific titles, impact descriptions, and button labels;
- initial focus on the safer **Cancel** action;
- Tab and Shift+Tab focus containment;
- Escape and backdrop dismissal before submission;
- focus restoration to the initiating control;
- body-scroll locking;
- disabled dismissal while the request is in progress;
- action-specific progress labels;
- responsive desktop and mobile layouts;
- reduced-motion support.

Deletion dialogs identify the affected resource and explain that the action cannot be undone.

Member removal uses different copy because access can be granted again. The dialog explains that the member will immediately lose board access and stop receiving board updates.

Confirmation copy uses concise interface labels without terminal full stops.

---

# Unified Task Movement and Ordering

All task movement interactions use:

```text
PATCH /api/tasks/{taskId}/move
```

The request contains:

```text
targetColumnId
newPosition
```

The backend remains authoritative for validation, clamping, and normalization.

## Cross-Column Drag-and-Drop

A task can be dragged into another column.

The destination column initiates the movement request and delegates success feedback to the board-level handler.

Viewport auto-scroll allows the pointer to reach workflow content outside the current viewport.

Auto-scroll stops when movement ends or is cancelled.

## Move-to-Column Dropdown

The dropdown remains available as a reliable non-drag fallback.

Dropdown movement and drag-and-drop share:

- the same backend endpoint;
- the same authorization rules;
- the same Activity event;
- the same board-level success-feedback path.

## Same-Column Ordering

Kolo uses explicit controls:

```text
Move up
Move down
```

These controls are the official same-column ordering interaction.

They provide deterministic and keyboard-accessible movement without requiring precision drag behavior.

## Position Normalization

Positions are zero-based in API responses and persistence.

The backend:

- rejects negative positions;
- clamps oversized positions;
- closes source-column gaps;
- inserts at the requested destination;
- rewrites affected positions contiguously.

A normalized task list uses:

```text
0, 1, 2, 3, ...
```

## No-Op Movement

Moving a task to its existing column and position is a no-op.

A no-op:

- does not write task data;
- does not create `TASK_MOVED`;
- returns the existing task response.

## Activity Position Presentation

The API and database use zero-based positions.

Human-readable Activity uses one-based positions.

---

# REST API Integration

The frontend uses typed request modules instead of embedding request code throughout components.

## Public Requests

Public authentication requests use the auth API module.

Public routes include:

```text
POST /api/auth/register
POST /api/auth/login
GET  /api/health
```

## Protected Requests

`authenticatedFetch`:

1. reads the stored session;
2. adds the bearer-token header;
3. sends the request;
4. clears the session after HTTP 401;
5. returns the response for feature-specific handling.

Protected route areas include:

```text
/api/users/me
/api/search
/api/boards
/api/columns
/api/tasks
/api/activity
```

## Structured Errors

The frontend consumes structured backend errors for:

- validation;
- authentication;
- missing or inaccessible resources;
- duplicate resources;
- membership conflicts.

Feature components keep request errors near the interaction that caused the request.

---

# WebSocket Integration

The real-time client uses:

```text
@stomp/stompjs
sockjs-client
```

The client connects to:

```text
/ws
```

The JWT is sent in STOMP `CONNECT` headers.

## Private Subscriptions

Global account queue:

```text
/user/queue/activity
```

Selected-board queue:

```text
/user/queue/boards/{boardId}/activity
```

## Global Events

The global subscription handles:

- board creation;
- board update;
- board deletion;
- membership addition;
- membership removal;
- accessible board-list synchronization.

## Board Events

The board subscription handles:

- board Activity;
- column changes;
- task changes;
- task ordering;
- membership Activity;
- authoritative state reloads.

## Reconnect Behavior

The STOMP reconnect delay is:

```text
5000 milliseconds
```

On reconnect, the frontend unsubscribes any previous board subscription reference before creating a new one.

This prevents duplicate event processing.

## Connection States

The frontend models:

```text
connecting
connected
disconnected
error
```

Readable UI states include:

```text
Connecting
Live
Offline
Connection issue
```

---

# Activity Feed

`ActivityFeed` presents durable actor-attributed history.

## Event Presentation

Activity is displayed:

- newest first;
- with actor-first messages;
- with current actor display names;
- with relative timestamps;
- with filters for supported event groups;
- with a short highlight for newly received items.

## Event Deduplication

The feed tracks known Activity IDs.

A WebSocket event already loaded through REST is not inserted twice.

## Supported Persisted Events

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

---

# Activity Synchronization Modes

The Activity Feed supports three modes for the synchronization research.

## WebSocket Live Mode

In WebSocket mode:

- existing Activity loads through REST;
- a board-specific STOMP subscription is active;
- new events appear immediately;
- parent board state refreshes after relevant events;
- connection status remains visible.

## HTTP Polling Mode

Polling mode refreshes through protected REST every:

```text
5000 milliseconds
```

The interface displays:

- polling request count;
- last polling-check time;
- polling mode status.

## Manual Refresh Mode

Manual mode disables automatic WebSocket and polling updates for the board feed.

Activity changes appear only when the user requests refresh.

These three modes preserve the original comparison between:

```text
manual refresh
HTTP polling
WebSocket live updates
```

---

# Demo-Access Dialog

`DemoAccessDialog` presents the prepared Docker accounts.

## Demo Owner

```text
Email:    owner@kolo.local
Password: KoloDemo123!
```

## Demo Collaborator

```text
Email:    collaborator@kolo.local
Password: KoloDemo123!
```

## Prepared Workspaces

```text
Kolo Release Workspace
Owner Planning Notes
```

The shared release workspace supports a two-browser real-time demonstration.

The private owner board demonstrates authorization isolation.

## Copy Controls

The dialog provides separate copy controls for:

- email address;
- password.

Clipboard success and failure feedback is presented in the dialog.

## Accessibility

The dialog includes:

- portal rendering;
- `role="dialog"` semantics;
- initial close-button focus;
- focus containment;
- Escape dismissal;
- backdrop dismissal;
- body-scroll locking;
- focus restoration;
- reduced-motion behavior.

The dialog does not perform automatic login or bypass normal JWT authentication.

---

# Responsive and Accessible Interface

Kolo is designed for:

- desktop;
- tablet;
- mobile.

## Responsive Behavior

The interface adapts:

- authentication layout;
- board navigation;
- task columns;
- dialogs;
- copy controls;
- operation feedback;
- search results;
- account profile;
- Activity presentation.

At narrow mobile widths, demo credential values and copy controls stack vertically.

## Scroll Behavior

The demo dialog uses:

- internal scrolling;
- a restrained dark scrollbar;
- a sticky close control;
- no horizontal overflow.

The signed-out mobile authentication page uses a narrow Kolo-styled scrollbar instead of the bright browser-default treatment.

## Keyboard Behavior

Keyboard support includes:

- form submission;
- dialog dismissal;
- focus containment;
- search arrow navigation;
- Enter activation;
- `Command + K` and `Control + K`;
- Move up and Move down task ordering;
- non-drag task movement fallback.

## Reduced Motion

Motion-sensitive behavior respects reduced-motion preferences where applicable.

---

# Operation Feedback

Kolo separates:

```text
inline errors
application-level success messages
```

`OperationFeedbackMessage` presents feature-level error or status feedback near the initiating control.

`OperationSuccessToast` presents application-level success confirmation.

`useOperationFeedback` coordinates message lifecycle.

Success messages:

- use create, update, move, or delete variants;
- replace older success messages;
- dismiss automatically after five seconds;
- remain separate from durable Activity history.

Activity history records domain actions. Success feedback confirms the result of the initiating interaction.

---

# Vite Compatibility

The Vite configuration defines:

```ts
global: 'globalThis'
```

This supports the SockJS browser dependency when the dependency references a Node-style `global` variable.

The fix is applied at build time through:

```text
vite.config.ts
```

---

# Docker and Nginx Production Frontend

The frontend Dockerfile uses two stages.

## Build Stage

```text
node:22-alpine
```

The build stage:

- runs `npm ci`;
- copies frontend source;
- receives `VITE_API_BASE_URL` as a build argument;
- runs `npm run build`.

## Runtime Stage

```text
nginx:1.27-alpine
```

The runtime stage:

- copies `nginx.conf`;
- copies `dist` into the Nginx document root;
- serves port 80;
- defines a health check.

## Nginx Routing

Nginx proxies:

```text
/api/ -> backend:8080
/ws/  -> backend:8080
```

Nginx also provides:

- WebSocket upgrade headers;
- single-page application fallback;
- immutable caching for hashed assets;
- `no-store` for `index.html`;
- basic browser security headers.

The Docker browser entry point is:

```text
http://localhost:5173
```

---

# Frontend Automated Testing

The current verified frontend suite contains:

```text
25 test files
291 tests
0 lint warnings
0 lint errors
successful production build
```

## Test Areas

Coverage includes:

- root application behavior;
- authenticated fetch and HTTP 401 cleanup;
- operation-success message generation;
- profile API requests;
- workspace-search API requests;
- account profile dialog;
- workspace navigation;
- demo-access dialog;
- reusable destructive-action confirmation dialog;
- board, column, task, and member-removal confirmation flows;
- confirmation cancellation, success, failure, loading, focus, and dismissal behavior;
- icon action buttons;
- operation feedback;
- success toast behavior;
- workspace-search dialog;
- Login and Registration;
- Activity Feed modes;
- board detail;
- board list;
- membership controls;
- task rendering and movement;
- board creation;
- column creation;
- task creation;
- Activity presentation.

## Testing Libraries

The suite uses:

```text
Vitest
React Testing Library
user-event
jest-dom
jsdom
```

## Test Commands

Run once:

```bash
npm test
```

Watch mode:

```bash
npm run test:watch
```

Lint:

```bash
npm run lint
```

Production build:

```bash
npm run build
```

---

# Workspace Totals, Auto-Collapsing Forms and Dialog Motion

## Workspace totals

`WorkspaceSummary` shows the number of accessible boards, columns, and tasks above the board list. It is hidden until the account has at least one board.

`useWorkspaceSummary` loads the totals from `GET /api/workspace/summary` through `api/workspaceSummary.ts`. The totals use the same owner-or-member access rule as the board list and workspace search, and they reload when real-time activity changes the workspace.

## Auto-collapsing forms

`CollapsibleForm` wraps the board, column, and task creation forms. The form stays mounted while collapsed, so text that was already typed is preserved when it is opened again.

`useAutoCollapse` collapses an open form after about 30 seconds without activity inside it, or when the form has been scrolled far out of view.

## Dialog motion

`Presence` keeps a dialog mounted for about 150 ms after it closes, so the exit animation can finish before the dialog is removed. The same wrapper element is rendered while open and while closing, which prevents a remount flash. The closing dialog is `inert`, so it cannot receive focus or clicks while it fades out.

All of these animations are disabled when the user prefers reduced motion.

---

# Verified Frontend Baseline

Automated verification:

```text
Test files:       25 passed
Tests:            291 passed
Lint warnings:    0
Lint errors:      0
Production build: successful
```

Manual and automated acceptance testing has verified:

- Login and Registration;
- session restoration and expiration cleanup;
- account profile updates;
- current display names in historical Activity;
- authenticated workspace search;
- owned and shared board presentation;
- private-board isolation;
- owner-only membership controls;
- membership success feedback;
- membership Activity;
- revoked-board cleanup;
- column create, edit, and delete behavior;
- task create, edit, move, order, and delete behavior;
- same-column Move up and Move down controls;
- cross-column drag-and-drop;
- participant-targeted WebSocket updates;
- unrelated-account isolation;
- desktop, tablet, and mobile presentation;
- demo-access copy controls;
- styled authentication and dialog scrollbars;
- production Nginx delivery.

---

# Research Support

The frontend preserves synchronization modes used in the original research:

```text
WebSocket live updates
HTTP polling
manual refresh
```

The original experiment predates the final secured Kolo interface.

Research documents preserve experiment-time behavior and measurements.

The current frontend adds:

- JWT-authenticated sessions;
- participant-targeted private queues;
- board ownership and membership;
- workspace search;
- profile updates;
- normalized task ordering;
- responsive product identity;
- deterministic Docker demo access.

Historical evidence must not be rewritten as though all later features existed during the original experiment.

---

# Current Frontend Boundaries

The Kolo frontend is complete for the current portfolio scope.

The verified deployment target is the Nginx frontend in the local Docker Compose environment.

Current boundaries include:

- no public cloud deployment;
- no offline-first state cache;
- no service worker;
- no optimistic conflict-resolution interface for simultaneous writes;
- no external design-system package;
- no end-to-end browser automation suite in the repository;
- no generated API client from OpenAPI;
- local demonstration credentials in the Docker demo dialog.

These boundaries do not block the verified Kolo workflow. They describe additions relevant only to a larger public production deployment.
