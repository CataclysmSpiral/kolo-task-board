import './App.css'
import { BoardList } from './features/boards/BoardList'

function App() {
  return (
    <main className="app-shell">
      <section className="hero-section">
        <div className="hero-content">
          <p className="eyebrow">Real-time engineering workflow</p>

          <h1>Collaborative Engineering Board</h1>

          <p className="hero-description">
            A full-stack project management board with a tested Spring Boot backend,
            PostgreSQL persistence, activity history, structured API errors, Docker
            database support, browser-based board workflows, task movement, and
            backend WebSocket foundations.
          </p>

          <div className="hero-actions" aria-label="Project status actions">
            <a href="#frontend-roadmap" className="action-button">
              View frontend roadmap
            </a>

            <a href="#backend-foundation" className="action-button secondary">
              Review backend foundation
            </a>
          </div>
        </div>

        <div className="status-panel" aria-label="Current project status">
          <div className="status-card">
            <span className="status-label">Backend</span>
            <strong>Phase 1 ready</strong>
            <p>
              REST APIs, PostgreSQL, structured errors, tests, and WebSocket
              foundation.
            </p>
          </div>

          <div className="status-card">
            <span className="status-label">Database</span>
            <strong>PostgreSQL</strong>
            <p>
              Local and Docker-based database options with environment
              configuration.
            </p>
          </div>

          <div className="status-card">
            <span className="status-label">Frontend</span>
            <strong>Board workflow active</strong>
            <p>
              React, TypeScript, Vite, board/column/task workflows, task movement,
              and activity history UI.
            </p>
          </div>
        </div>
      </section>

      <section id="backend-foundation" className="content-grid">
        <article className="info-card">
          <h2>Backend foundation</h2>
          <ul>
            <li>Board, column, and task APIs</li>
            <li>Task movement workflow</li>
            <li>Activity event history</li>
            <li>Structured 404 and validation errors</li>
            <li>Controller, service, and broadcaster tests</li>
          </ul>
        </article>

        <article className="info-card">
          <h2>Real-time direction</h2>
          <ul>
            <li>WebSocket/STOMP endpoint at /ws</li>
            <li>Global activity topic</li>
            <li>Board-specific activity topics</li>
            <li>Frontend WebSocket integration planned</li>
            <li>Research comparison with HTTP polling</li>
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

      <BoardList />

      <section id="frontend-roadmap" className="roadmap-section">
        <div>
          <p className="eyebrow">Next frontend milestones</p>
          <h2>From project shell to working board UI</h2>
        </div>

        <ol className="roadmap-list">
          <li>Completed board, column, and task REST integration.</li>
          <li>Completed browser-based board, column, and task creation.</li>
          <li>Completed task movement between columns.</li>
          <li>Display persisted activity history in the browser.</li>
          <li>Connect activity events through WebSocket subscriptions.</li>
          <li>Improve task movement later with a drag-and-drop experience.</li>
        </ol>
      </section>
    </main>
  )
}

export default App
