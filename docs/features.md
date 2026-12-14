# Kolo features

The complete feature list. For a short overview, see the [README](../README.md).

## Product Experience

- Kolo product identity across authentication and authenticated workspace views
- Responsive Login and Registration interface
- Public account registration and login through the Spring Boot authentication API
- BCrypt password hashing and JWT bearer-token authentication
- Valid-session restoration from `localStorage`
- Automatic cleanup of malformed, expired, and backend-rejected sessions
- Scheduled logout when an active JWT reaches expiration
- Cross-tab login and logout synchronization
- Focused account profile dialog
- Authenticated display-name updates through `PATCH /api/users/me`
- Current display names in historical Activity presentation after profile changes
- Inline validation and request errors near the initiating controls
- Application-level success notifications with create, update, move, and delete variants
- Five-second success-notification dismissal and replacement by newer notifications
- Account-level workspace statistics showing totals for accessible boards, columns, and tasks
- Responsive desktop, tablet, and mobile layouts
- Accessible focus handling, keyboard interaction, reduced-motion support, and styled scroll containers

## Workspace Search

- Authenticated workspace search through `GET /api/search`
- Case-insensitive matching across accessible workspace content
- Searchable board names and descriptions
- Searchable column names
- Searchable task titles and descriptions
- Collaborator context included in board search results
- Grouped Boards, Columns, and Tasks result sections
- All, Boards, Columns, and Tasks filters
- Debounced search requests
- Keyboard navigation with arrow keys and Enter
- Escape dismissal and focus restoration
- `Command + K` or `Control + K` search access
- Search-result navigation to the exact matching board, column, or task
- Temporary silver destination highlighting with keyboard focus, asynchronous loading support, and reduced-motion accessibility
- Search results restricted to boards owned by or shared with the authenticated account

## Boards and Membership

- Creation and listing of authenticated user-owned boards
- Owned and shared board presentation
- Board lookup for authorized owners and members
- Owner-only board editing and deletion
- Owner-managed membership through registered-account email addresses
- Owner-only member listing, addition, and removal
- Owner-or-member collaboration on shared board content
- Automatic board-list synchronization after membership changes
- Automatic removal of revoked boards from the affected account's board list
- Automatic clearing of selected-board state when access is revoked
- Immediate backend access revocation after membership removal
- Unrelated-account isolation with identical not-found behavior for missing and inaccessible resources
- Persisted `MEMBER_ADDED` and `MEMBER_REMOVED` Activity events
- Membership success notifications and actor-first Activity presentation

## Columns and Tasks

- Column creation, listing, editing, positioning, and deletion
- Detailed column Activity messages for name changes, position changes, or both
- Explicit deletion of tasks contained in a deleted column
- Task creation, listing, editing, movement, ordering, and deletion
- Cross-column drag-and-drop movement
- Move-to-column dropdown fallback
- Viewport auto-scroll during drag operations
- Same-column task ordering through Move up and Move down controls
- Contiguous zero-based task positions after creation, movement, reordering, and deletion
- Position clamping for task movement requests
- A shared backend movement contract for drag-and-drop, dropdown movement, and same-column ordering
- Consistent task-movement success feedback
- Owner-or-member authorization for all collaborative column and task operations

## Activity and Real-Time Collaboration

- Persisted actor-attributed Activity history
- Global Activity restricted to boards accessible to the authenticated account
- Board-specific Activity for authorized owners and members
- Activity filtering for task, column, and membership events
- Actor-first human-readable Activity presentation
- Current actor display-name resolution for historical Activity
- Persisted board, column, task, and membership event types
- Authenticated WebSocket/STOMP connections
- JWT validation for STOMP `CONNECT` frames
- Participant-targeted private user destinations
- Account-specific `/user/queue/activity` subscription
- Board-specific `/user/queue/boards/{boardId}/activity` subscription
- Same-account cross-tab synchronization
- Shared-member real-time synchronization
- Unrelated-account WebSocket isolation
- Real-time board-list, board-state, task-order, and Activity updates
- Connection states for Live, Connecting, Offline, and Connection issue
- Reconnect handling and duplicate-subscription prevention
- Optional HTTP polling and manual-refresh modes preserved for synchronization research comparison

## Persistence, Docker, and Verification

- PostgreSQL 17 persistence
- Flyway-managed schema migrations
- Hibernate schema validation
- Environment-based database configuration
- Three-service Docker Compose architecture
- PostgreSQL database container
- Java 21 Spring Boot backend container
- React production bundle served through Nginx
- Same-origin Nginx proxying for `/api` and `/ws`
- Health-gated service startup
- Persistent named PostgreSQL volume
- Non-root backend runtime
- Maven BuildKit dependency caching and download retries
- Docker-only `demo` Spring profile
- Deterministic transactional demo seeding
- Idempotent demo restart behavior
- BCrypt-hashed demo-account credentials
- Prepared shared and private demo workspaces
- Automated backend, frontend, security, repository, service, controller, and component tests
- Separate backend and frontend GitHub Actions workflow configurations

