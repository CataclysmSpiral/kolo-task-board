import {
  useCallback,
  useEffect,
  useState,
} from 'react'
import './App.css'
import {
  AUTH_SESSION_CLEARED_EVENT,
  AUTH_SESSION_STORAGE_KEY,
  clearStoredAuthSession,
  getAuthSessionExpirationTime,
  getStoredAuthSession,
} from './api/authenticatedFetch'
import {
  OPERATION_SUCCESS_EVENT,
  showOperationSuccess,
  type OperationSuccessNotification,
} from './api/operationSuccess'
import { updateDisplayName } from './api/userAccount'
import { AccountProfileDialog } from './components/AccountProfileDialog'
import { BoardWorkspaceNavigation } from './components/BoardWorkspaceNavigation'
import { KoloBrand } from './components/KoloBrand'
import { OperationSuccessToast } from './components/OperationSuccessToast'
import { WorkspaceSearchDialog } from './components/WorkspaceSearchDialog'
import { Presence } from './components/Presence'
import { AuthPanel } from './features/auth/AuthPanel'
import { BoardList } from './features/boards/BoardList'
import type { AuthSession } from './types/auth'
import type {
  WorkspaceSearchRequest,
  WorkspaceSearchTarget,
} from './types/search'

function App() {
  const [authSession, setAuthSession] = useState<AuthSession | null>(() =>
    getStoredAuthSession(),
  )
  const [successNotification, setSuccessNotification] =
    useState<OperationSuccessNotification | null>(null)
  const [hasSelectedBoard, setHasSelectedBoard] =
    useState(false)
  const [
    isAccountProfileOpen,
    setIsAccountProfileOpen,
  ] = useState(false)
  const [
    isWorkspaceSearchOpen,
    setIsWorkspaceSearchOpen,
  ] = useState(false)
  const [
    workspaceSearchRequest,
    setWorkspaceSearchRequest,
  ] = useState<WorkspaceSearchRequest | null>(
    null,
  )
  const [
    isUpdatingDisplayName,
    setIsUpdatingDisplayName,
  ] = useState(false)
  const [
    displayNameUpdateError,
    setDisplayNameUpdateError,
  ] = useState<string | null>(null)
  const [
    profileRefreshKey,
    setProfileRefreshKey,
  ] = useState(0)

  useEffect(() => {
    if (!authSession) {
      window.localStorage.removeItem(AUTH_SESSION_STORAGE_KEY)
      return
    }

    window.localStorage.setItem(
      AUTH_SESSION_STORAGE_KEY,
      JSON.stringify(authSession),
    )
  }, [authSession])

  useEffect(() => {
    function handleStorageChange(event: StorageEvent) {
      if (event.key !== AUTH_SESSION_STORAGE_KEY) {
        return
      }

      const storedSession = getStoredAuthSession()

      setAuthSession(storedSession)

      if (!storedSession) {
        setHasSelectedBoard(false)
        setIsAccountProfileOpen(false)
        setIsWorkspaceSearchOpen(false)
        setWorkspaceSearchRequest(null)
      }
    }

    function handleSessionCleared() {
      setHasSelectedBoard(false)
      setIsAccountProfileOpen(false)
      setIsWorkspaceSearchOpen(false)
      setWorkspaceSearchRequest(null)
      setAuthSession(null)
    }

    window.addEventListener('storage', handleStorageChange)
    window.addEventListener(
      AUTH_SESSION_CLEARED_EVENT,
      handleSessionCleared,
    )

    return () => {
      window.removeEventListener('storage', handleStorageChange)
      window.removeEventListener(
        AUTH_SESSION_CLEARED_EVENT,
        handleSessionCleared,
      )
    }
  }, [])

  useEffect(() => {
    if (!authSession) {
      return undefined
    }

    const expiresAt = getAuthSessionExpirationTime(authSession)

    if (expiresAt === null || expiresAt <= Date.now()) {
      clearStoredAuthSession()
      return undefined
    }

    const expirationTimeout = window.setTimeout(
      clearStoredAuthSession,
      expiresAt - Date.now(),
    )

    return () => {
      window.clearTimeout(expirationTimeout)
    }
  }, [authSession])

  useEffect(() => {
    function handleOperationSuccess(event: Event) {
      const successEvent =
        event as CustomEvent<OperationSuccessNotification>

      setSuccessNotification(successEvent.detail)
    }

    window.addEventListener(
      OPERATION_SUCCESS_EVENT,
      handleOperationSuccess,
    )

    return () => {
      window.removeEventListener(
        OPERATION_SUCCESS_EVENT,
        handleOperationSuccess,
      )
    }
  }, [])

  useEffect(() => {
    if (!successNotification) {
      return undefined
    }

    const timeoutId = window.setTimeout(() => {
      setSuccessNotification((currentNotification) =>
        currentNotification?.id === successNotification.id
          ? null
          : currentNotification,
      )
    }, 5000)

    return () => {
      window.clearTimeout(timeoutId)
    }
  }, [successNotification])

  function handleAuthenticated(session: AuthSession) {
    window.localStorage.setItem(
      AUTH_SESSION_STORAGE_KEY,
      JSON.stringify(session),
    )

    setHasSelectedBoard(false)
    setIsAccountProfileOpen(false)
    setIsWorkspaceSearchOpen(false)
    setWorkspaceSearchRequest(null)
    setAuthSession(session)
  }

  const handleOpenAccount = useCallback(() => {
    setDisplayNameUpdateError(null)
    setIsWorkspaceSearchOpen(false)
    setIsAccountProfileOpen(true)
  }, [])

  const handleCloseAccount = useCallback(() => {
    setDisplayNameUpdateError(null)
    setIsAccountProfileOpen(false)
  }, [])

  const handleOpenSearch = useCallback(() => {
    setIsAccountProfileOpen(false)
    setDisplayNameUpdateError(null)
    setIsWorkspaceSearchOpen(true)
  }, [])

  const handleCloseSearch = useCallback(() => {
    setIsWorkspaceSearchOpen(false)
  }, [])

  useEffect(() => {
    if (!authSession) {
      return undefined
    }

    function handleSearchShortcut(
      event: globalThis.KeyboardEvent,
    ) {
      if (
        event.key.toLowerCase() !== 'k' ||
        (!event.metaKey && !event.ctrlKey)
      ) {
        return
      }

      const target = event.target

      if (
        target instanceof HTMLInputElement ||
        target instanceof HTMLTextAreaElement ||
        target instanceof HTMLSelectElement ||
        (
          target instanceof HTMLElement &&
          target.isContentEditable
        )
      ) {
        return
      }

      event.preventDefault()
      handleOpenSearch()
    }

    window.addEventListener(
      'keydown',
      handleSearchShortcut,
    )

    return () => {
      window.removeEventListener(
        'keydown',
        handleSearchShortcut,
      )
    }
  }, [authSession, handleOpenSearch])

  const handleSearchResultSelected =
    useCallback(
      (target: WorkspaceSearchTarget) => {
        setWorkspaceSearchRequest({
          ...target,
          requestId: Date.now(),
        })
      },
      [],
    )

  const handleLogout = useCallback(() => {
    setHasSelectedBoard(false)
    setIsAccountProfileOpen(false)
    setIsWorkspaceSearchOpen(false)
    setWorkspaceSearchRequest(null)
    setIsUpdatingDisplayName(false)
    setDisplayNameUpdateError(null)
    clearStoredAuthSession()
  }, [])

  const handleUpdateDisplayName = useCallback(
    async (
      displayName: string,
    ): Promise<boolean> => {
      setIsUpdatingDisplayName(true)
      setDisplayNameUpdateError(null)

      try {
        const updatedUser =
          await updateDisplayName({
            displayName,
          })

        setAuthSession((currentSession) =>
          currentSession
            ? {
                ...currentSession,
                user: updatedUser,
              }
            : currentSession,
        )
        setProfileRefreshKey(
          (currentKey) => currentKey + 1,
        )
        showOperationSuccess(
          'Display name updated',
          'update',
        )

        return true
      } catch (error) {
        setDisplayNameUpdateError(
          error instanceof Error
            ? error.message
            : 'An unknown error occurred while updating the display name',
        )

        return false
      } finally {
        setIsUpdatingDisplayName(false)
      }
    },
    [],
  )

  return (
    <main
      className={
        authSession
          ? 'app-shell authenticated-workspace'
          : 'app-shell'
      }
    >
      {!authSession ? (
        <>
      <section className="hero-section">
        <div className="hero-content">
          <p className="eyebrow">Real-time engineering workflow</p>

          <h1>Collaborative Engineering Board</h1>

          <p className="hero-description">
            A full-stack project management board with a tested Spring Boot
            backend, PostgreSQL persistence, activity history, structured API
            errors, backend register/login authentication, Docker database
            support, browser-based board workflows, task movement, and WebSocket
            real-time updates.
          </p>

          <div className="hero-actions" aria-label="Project status actions">
            <a href="#frontend-roadmap" className="action-button">
              Frontend roadmap
            </a>

            <a
              href="#backend-foundation"
              className="action-button secondary"
            >
              Review backend foundation
            </a>
          </div>
        </div>

        <div className="status-panel" aria-label="Current project status">
          <div className="status-card">
            <span className="status-label">Backend</span>
            <strong>Auth API active</strong>
            <p>
              REST APIs, PostgreSQL, structured errors, tests, JWT register/login,
              and WebSocket broadcasting.
            </p>
          </div>

          <div className="status-card">
            <span className="status-label">Database</span>
            <strong>PostgreSQL</strong>
            <p>
              Boards, columns, tasks, activity history, and persisted user
              accounts with Docker-based database support.
            </p>
          </div>

          <div className="status-card">
            <span className="status-label">Frontend</span>
            <strong>Board workflow active</strong>
            <p>
              React, TypeScript, Vite, board/column/task workflows, drag-and-drop
              movement, activity history, and real-time updates.
            </p>
          </div>
        </div>
      </section>

      <section id="backend-foundation" className="content-grid">
        <article className="info-card">
          <h2>Backend foundation</h2>
          <ul>
            <li>Authentication register/login API</li>
            <li>Board, column, and task APIs</li>
            <li>Task movement workflow</li>
            <li>Activity event history</li>
            <li>Structured 404, 400, 401, and 409 errors</li>
            <li>Controller, service, and broadcaster tests</li>
          </ul>
        </article>

        <article className="info-card">
          <h2>Real-time direction</h2>
          <ul>
            <li>WebSocket/STOMP endpoint at /ws</li>
            <li>Global activity topic for board-list refresh</li>
            <li>Board-specific activity topics</li>
            <li>Frontend WebSocket integration active</li>
            <li>Research comparison with HTTP polling completed</li>
          </ul>
        </article>

        <article className="info-card">
          <h2>DevOps foundation</h2>
          <ul>
            <li>Docker Compose PostgreSQL service</li>
            <li>Environment-based database configuration</li>
            <li>GitHub Actions backend CI</li>
            <li>Professional documentation</li>
            <li>Clean incremental commit history</li>
          </ul>
        </article>
      </section>

        </>
      ) : null}

      {authSession ? (
        <>
          <KoloBrand />

          <BoardWorkspaceNavigation
            hasSelectedBoard={hasSelectedBoard}
            onLogout={handleLogout}
            onOpenAccount={handleOpenAccount}
            onOpenSearch={handleOpenSearch}
          />

          <Presence>
            {isAccountProfileOpen ? (
              <AccountProfileDialog
                user={authSession.user}
                isUpdatingDisplayName={
                  isUpdatingDisplayName
                }
                displayNameUpdateError={
                  displayNameUpdateError
                }
                onClose={handleCloseAccount}
                onLogout={handleLogout}
                onDisplayNameDraftChange={() =>
                  setDisplayNameUpdateError(null)
                }
                onUpdateDisplayName={
                  handleUpdateDisplayName
                }
              />
            ) : null}
          </Presence>

          <Presence>
            {isWorkspaceSearchOpen ? (
              <WorkspaceSearchDialog
                onClose={handleCloseSearch}
                onSelectResult={
                  handleSearchResultSelected
                }
              />
            ) : null}
          </Presence>

          <BoardList
            currentUser={authSession.user}
            profileRefreshKey={profileRefreshKey}
            searchRequest={workspaceSearchRequest}
            onSelectedBoardChange={setHasSelectedBoard}
          />
        </>
      ) : (
        <AuthPanel onAuthenticated={handleAuthenticated} />
      )}

      {!authSession ? (
      <section id="frontend-roadmap" className="roadmap-section">
        <div>
          <p className="eyebrow">Next frontend milestones</p>
          <h2>Secure, real-time board collaboration</h2>
        </div>

        <ol className="roadmap-list">
          <li>Completed board, column, and task REST integration.</li>
          <li>Completed browser-based board, column, and task creation.</li>
          <li>Completed task movement with dropdown and drag-and-drop.</li>
          <li>Completed persisted activity history and WebSocket updates.</li>
          <li>Completed JWT-protected frontend API integration.</li>
          <li>Completed owned and shared board permission workflows.</li>
        </ol>
      </section>

      ) : null}

      <OperationSuccessToast notification={successNotification} />
    </main>
  )
}

export default App
