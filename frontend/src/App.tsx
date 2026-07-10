import { useEffect, useState } from 'react'
import './App.css'
import { AuthPanel } from './features/auth/AuthPanel'
import { BoardList } from './features/boards/BoardList'
import type { AuthSession } from './types/auth'

const AUTH_SESSION_STORAGE_KEY = 'engineering-board-auth-session'

function loadStoredAuthSession(): AuthSession | null {
  const storedSession = window.localStorage.getItem(AUTH_SESSION_STORAGE_KEY)

  if (!storedSession) {
    return null
  }

  try {
    return JSON.parse(storedSession) as AuthSession
  } catch {
    window.localStorage.removeItem(AUTH_SESSION_STORAGE_KEY)
    return null
  }
}

function App() {
  const [authSession, setAuthSession] = useState<AuthSession | null>(() =>
    loadStoredAuthSession(),
  )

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

      if (!event.newValue) {
        setAuthSession(null)
        return
      }

      try {
        setAuthSession(JSON.parse(event.newValue) as AuthSession)
      } catch {
        window.localStorage.removeItem(AUTH_SESSION_STORAGE_KEY)
        setAuthSession(null)
      }
    }

    window.addEventListener('storage', handleStorageChange)

    return () => {
      window.removeEventListener('storage', handleStorageChange)
    }
  }, [])

  function handleAuthenticated(session: AuthSession) {
    setAuthSession(session)
  }

  function handleLogout() {
    setAuthSession(null)
  }

  return (
    <main className="app-shell">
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

      {authSession ? (
        <>
          <section className="auth-session-panel" aria-label="Signed in user">
            <div>
              <p className="eyebrow">Signed in</p>
              <h2>{authSession.user.displayName}</h2>
              <p className="auth-description">{authSession.user.email}</p>
              <p className="auth-scope-note">
                Backend authentication is active. User-specific boards and
                protected API access are the next milestones.
              </p>
            </div>

            <button
              className="secondary-button"
              type="button"
              onClick={handleLogout}
            >
              Logout
            </button>
          </section>

          <BoardList />
        </>
      ) : (
        <AuthPanel onAuthenticated={handleAuthenticated} />
      )}

      <section id="frontend-roadmap" className="roadmap-section">
        <div>
          <p className="eyebrow">Next frontend milestones</p>
          <h2>From authentication to user-specific collaboration</h2>
        </div>

        <ol className="roadmap-list">
          <li>Completed board, column, and task REST integration.</li>
          <li>Completed browser-based board, column, and task creation.</li>
          <li>Completed task movement with dropdown and drag-and-drop.</li>
          <li>Completed persisted activity history and WebSocket updates.</li>
          <li>Connect frontend auth state to JWT-protected API requests.</li>
          <li>Add user-specific boards and ownership-aware workflows.</li>
        </ol>
      </section>
    </main>
  )
}

export default App
