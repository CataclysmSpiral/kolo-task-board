import { useId, useState } from 'react'
import { loginUser, registerUser } from '../../api/auth'
import { DemoAccessDialog } from '../../components/DemoAccessDialog'
import { Presence } from '../../components/Presence'
import { KoloBrand } from '../../components/KoloBrand'
import type { AuthSession } from '../../types/auth'

type AuthPanelProps = {
  onAuthenticated: (session: AuthSession) => void
}

type AuthMode = 'login' | 'register'

type FormStatus =
  | { type: 'idle' }
  | { type: 'submitting' }
  | { type: 'error'; message: string }

function UserIcon() {
  return (
    <svg
      aria-hidden="true"
      className="auth-field-icon"
      fill="none"
      viewBox="0 0 24 24"
    >
      <path
        d="M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8Zm7 8a7 7 0 0 0-14 0"
        stroke="currentColor"
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth="1.8"
      />
    </svg>
  )
}

function EmailIcon() {
  return (
    <svg
      aria-hidden="true"
      className="auth-field-icon"
      fill="none"
      viewBox="0 0 24 24"
    >
      <path
        d="m4 7 8 6 8-6M5 19h14a2 2 0 0 0 2-2V7a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v10a2 2 0 0 0 2 2Z"
        stroke="currentColor"
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth="1.8"
      />
    </svg>
  )
}

function LockIcon() {
  return (
    <svg
      aria-hidden="true"
      className="auth-field-icon"
      fill="none"
      viewBox="0 0 24 24"
    >
      <path
        d="M7 10V8a5 5 0 0 1 10 0v2m-9 11h8a3 3 0 0 0 3-3v-5a3 3 0 0 0-3-3H8a3 3 0 0 0-3 3v5a3 3 0 0 0 3 3Z"
        stroke="currentColor"
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth="1.8"
      />
    </svg>
  )
}

function KoloBoardIllustration() {
  const illustrationId = useId()
  const surfaceGradientId = `${illustrationId}-surface`
  const cardGradientId = `${illustrationId}-card`
  const accentGradientId = `${illustrationId}-accent`
  const shadowFilterId = `${illustrationId}-shadow`

  return (
    <svg
      aria-hidden="true"
      className="auth-board-illustration"
      fill="none"
      viewBox="0 0 420 270"
    >
      <defs>
        <linearGradient
          id={surfaceGradientId}
          x1="62"
          x2="358"
          y1="38"
          y2="244"
          gradientUnits="userSpaceOnUse"
        >
          <stop stopColor="#2a2054" stopOpacity="0.92" />
          <stop offset="1" stopColor="#13152b" stopOpacity="0.96" />
        </linearGradient>
        <linearGradient
          id={cardGradientId}
          x1="0"
          x2="1"
          y1="0"
          y2="1"
        >
          <stop stopColor="#5336a5" />
          <stop offset="1" stopColor="#2b2867" />
        </linearGradient>
        <linearGradient
          id={accentGradientId}
          x1="0"
          x2="1"
        >
          <stop stopColor="#a78bfa" />
          <stop offset="1" stopColor="#6d4aff" />
        </linearGradient>
        <filter
          id={shadowFilterId}
          x="-25%"
          y="-25%"
          width="150%"
          height="160%"
        >
          <feDropShadow
            dx="0"
            dy="14"
            floodColor="#020617"
            floodOpacity="0.42"
            stdDeviation="14"
          />
        </filter>
      </defs>

      <g
        className="auth-board-illustration-surface"
        filter={`url(#${shadowFilterId})`}
      >
        <rect
          x="58"
          y="42"
          width="304"
          height="198"
          rx="22"
          fill={`url(#${surfaceGradientId})`}
          stroke="#7657f3"
          strokeOpacity="0.42"
          strokeWidth="1.5"
        />
        <path
          d="M159 78v134M260 78v134"
          stroke="#9f85ff"
          strokeOpacity="0.24"
          strokeWidth="1.5"
        />

        <rect
          x="79"
          y="63"
          width="61"
          height="7"
          rx="3.5"
          fill={`url(#${accentGradientId})`}
        />
        <rect
          x="180"
          y="63"
          width="53"
          height="7"
          rx="3.5"
          fill={`url(#${accentGradientId})`}
        />
        <rect
          x="281"
          y="63"
          width="58"
          height="7"
          rx="3.5"
          fill={`url(#${accentGradientId})`}
        />

        <g className="auth-board-task auth-board-task-one">
          <rect
            x="78"
            y="91"
            width="62"
            height="66"
            rx="9"
            fill={`url(#${cardGradientId})`}
            stroke="#9f85ff"
            strokeOpacity="0.18"
          />
          <rect
            x="90"
            y="105"
            width="33"
            height="5"
            rx="2.5"
            fill="#8b6cff"
          />
          <rect
            x="90"
            y="118"
            width="42"
            height="5"
            rx="2.5"
            fill="#6848df"
          />
          <rect
            x="90"
            y="139"
            width="24"
            height="4"
            rx="2"
            fill="#cbc2ff"
            fillOpacity="0.38"
          />
        </g>

        <g className="auth-board-task auth-board-task-two">
          <rect
            x="179"
            y="91"
            width="62"
            height="49"
            rx="9"
            fill={`url(#${cardGradientId})`}
            stroke="#9f85ff"
            strokeOpacity="0.18"
          />
          <rect
            x="191"
            y="105"
            width="36"
            height="5"
            rx="2.5"
            fill="#8b6cff"
          />
          <circle
            cx="225"
            cy="126"
            r="5"
            fill="#7657f3"
          />
        </g>

        <g className="auth-board-task auth-board-task-three">
          <rect
            x="179"
            y="151"
            width="62"
            height="49"
            rx="9"
            fill={`url(#${cardGradientId})`}
            stroke="#9f85ff"
            strokeOpacity="0.18"
          />
          <rect
            x="191"
            y="165"
            width="31"
            height="5"
            rx="2.5"
            fill="#8b6cff"
          />
          <rect
            x="191"
            y="178"
            width="21"
            height="4"
            rx="2"
            fill="#cbc2ff"
            fillOpacity="0.35"
          />
          <circle
            cx="225"
            cy="185"
            r="5"
            fill="#7657f3"
          />
        </g>

        <g className="auth-board-task auth-board-task-four">
          <rect
            x="280"
            y="91"
            width="62"
            height="58"
            rx="9"
            fill={`url(#${cardGradientId})`}
            stroke="#9f85ff"
            strokeOpacity="0.18"
          />
          <rect
            x="292"
            y="105"
            width="36"
            height="5"
            rx="2.5"
            fill="#8b6cff"
          />
          <rect
            x="292"
            y="118"
            width="29"
            height="4"
            rx="2"
            fill="#cbc2ff"
            fillOpacity="0.38"
          />
          <circle
            cx="327"
            cy="135"
            r="5"
            fill="#7657f3"
          />
        </g>

        <g className="auth-board-task auth-board-task-five">
          <rect
            x="280"
            y="163"
            width="62"
            height="40"
            rx="9"
            fill={`url(#${cardGradientId})`}
            stroke="#9f85ff"
            strokeOpacity="0.18"
          />
          <rect
            x="292"
            y="176"
            width="31"
            height="5"
            rx="2.5"
            fill="#8b6cff"
          />
          <circle
            cx="327"
            cy="190"
            r="5"
            fill="#4f35b8"
          />
        </g>
      </g>

      <g className="auth-board-floating-tile auth-board-people-tile">
        <rect
          x="24"
          y="20"
          width="58"
          height="58"
          rx="16"
          fill="#14152b"
          stroke="#8b6cff"
          strokeOpacity="0.48"
          strokeWidth="1.5"
        />
        <circle
          cx="50"
          cy="42"
          r="7"
          stroke="#c4b5fd"
          strokeWidth="2"
        />
        <path
          d="M37 62c1.8-8 7-12 13-12s11.2 4 13 12M62 42c5 0 8 3.5 8 8"
          stroke="#c4b5fd"
          strokeLinecap="round"
          strokeWidth="2"
        />
      </g>

      <g className="auth-board-floating-tile auth-board-lightning-tile">
        <rect
          x="18"
          y="199"
          width="58"
          height="58"
          rx="16"
          fill="#14152b"
          stroke="#8b6cff"
          strokeOpacity="0.48"
          strokeWidth="1.5"
        />
        <path
          d="m49 212-13 20h11l-3 14 15-22H48l1-12Z"
          stroke="#a78bfa"
          strokeLinejoin="round"
          strokeWidth="2.4"
        />
      </g>

      <g className="auth-board-floating-tile auth-board-done-tile">
        <rect
          x="344"
          y="151"
          width="58"
          height="58"
          rx="16"
          fill="#14152b"
          stroke="#8b6cff"
          strokeOpacity="0.48"
          strokeWidth="1.5"
        />
        <rect
          x="360"
          y="167"
          width="24"
          height="24"
          rx="6"
          stroke="#c4b5fd"
          strokeWidth="2"
        />
        <path
          d="m366 179 5 5 8-10"
          stroke="#c4b5fd"
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeWidth="2.2"
        />
      </g>

      <g
        className="auth-board-dots"
        fill="#7657f3"
        fillOpacity="0.34"
      >
        <circle cx="383" cy="88" r="2" />
        <circle cx="401" cy="88" r="2" />
        <circle cx="383" cy="106" r="2" />
        <circle cx="401" cy="106" r="2" />
        <circle cx="383" cy="124" r="2" />
        <circle cx="401" cy="124" r="2" />
      </g>
    </svg>
  )
}

export function AuthPanel({ onAuthenticated }: AuthPanelProps) {
  const [mode, setMode] = useState<AuthMode>('login')
  const [displayName, setDisplayName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [status, setStatus] = useState<FormStatus>({ type: 'idle' })
  const [isDemoAccessOpen, setIsDemoAccessOpen] =
    useState(false)

  const isRegisterMode = mode === 'register'
  const isSubmitting = status.type === 'submitting'

  function switchMode(nextMode: AuthMode) {
    setMode(nextMode)
    setStatus({ type: 'idle' })
  }

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()

    const trimmedDisplayName = displayName.trim()
    const trimmedEmail = email.trim()
    const trimmedPassword = password.trim()

    if (isRegisterMode && !trimmedDisplayName) {
      setStatus({ type: 'error', message: 'Display name is required.' })
      return
    }

    if (!trimmedEmail) {
      setStatus({ type: 'error', message: 'Email is required.' })
      return
    }

    if (!trimmedPassword) {
      setStatus({ type: 'error', message: 'Password is required.' })
      return
    }

    if (isRegisterMode && trimmedPassword.length < 8) {
      setStatus({
        type: 'error',
        message: 'Password must be at least 8 characters.',
      })
      return
    }

    setStatus({ type: 'submitting' })

    try {
      const response = isRegisterMode
        ? await registerUser({
            displayName: trimmedDisplayName,
            email: trimmedEmail,
            password: trimmedPassword,
          })
        : await loginUser({
            email: trimmedEmail,
            password: trimmedPassword,
          })

      onAuthenticated({
        token: response.token,
        tokenType: response.tokenType,
        user: response.user,
      })

      setDisplayName('')
      setEmail('')
      setPassword('')
      setStatus({ type: 'idle' })
    } catch (error) {
      setStatus({
        type: 'error',
        message:
          error instanceof Error
            ? error.message
            : 'Authentication failed. Please try again.',
      })
    }
  }

  return (
    <section className="auth-section" aria-label="Authentication">
      <KoloBrand alwaysExpanded />

      <div
        className={
          isRegisterMode
            ? 'auth-card auth-card-register'
            : 'auth-card auth-card-login'
        }
      >
        <div
          aria-hidden={isRegisterMode}
          className="auth-panel auth-form-panel auth-login-form-panel"
        >
          <div className="auth-panel-content">
            <h1>Welcome back</h1>

            <form
              aria-label="Sign in"
              className="auth-form"
              onSubmit={handleSubmit}
            >
              <label className="auth-field" htmlFor="login-email">
                <span className="auth-field-label">Email</span>
                <span className="auth-field-control">
                  <input
                    autoComplete="email"
                    disabled={isRegisterMode || isSubmitting}
                    id="login-email"
                    maxLength={254}
                    placeholder=" "
                    type="email"
                    value={email}
                    onChange={(event) => setEmail(event.target.value)}
                  />
                  <EmailIcon />
                </span>
              </label>

              <label className="auth-field" htmlFor="login-password">
                <span className="auth-field-label">Password</span>
                <span className="auth-field-control">
                  <input
                    autoComplete="current-password"
                    disabled={isRegisterMode || isSubmitting}
                    id="login-password"
                    maxLength={72}
                    placeholder=" "
                    type="password"
                    value={password}
                    onChange={(event) => setPassword(event.target.value)}
                  />
                  <LockIcon />
                </span>
              </label>

              {status.type === 'error' && !isRegisterMode ? (
                <p className="form-error auth-form-error" role="alert">
                  {status.message.replace(/\.+$/, '')}
                </p>
              ) : null}

              <button
                className="submit-button auth-submit-button"
                disabled={isRegisterMode || isSubmitting}
                type="submit"
              >
                {isSubmitting ? 'Signing in...' : 'Sign in'}
              </button>

              <p className="auth-mode-link-copy">
                Don&apos;t have an account?{' '}
                <button
                  className="auth-mode-link"
                  disabled={isRegisterMode || isSubmitting}
                  type="button"
                  onClick={() => switchMode('register')}
                >
                  Create one
                </button>
              </p>
            </form>
          </div>
        </div>

        <div
          aria-hidden={isRegisterMode}
          className="auth-panel auth-info-panel auth-login-info-panel"
        >
          <div className="auth-panel-content">
            <p className="auth-info-eyebrow">Engineering workspace</p>
            <h2>
              Pick up where
              <br />
              you left off
            </h2>
            <p className="auth-info-description">
              Your boards, tasks, and collaborators are ready when you are
            </p>

            <KoloBoardIllustration />
          </div>
        </div>

        <div
          aria-hidden={!isRegisterMode}
          className="auth-panel auth-info-panel auth-register-info-panel"
        >
          <div className="auth-panel-content">
            <p className="auth-info-eyebrow">Free to get started</p>
            <h2>
              Build something
              <br />
              together
            </h2>
            <p className="auth-info-description">
              Create boards, organize tasks, and collaborate with your team
              in real time
            </p>

            <KoloBoardIllustration />
          </div>
        </div>

        <div
          aria-hidden={!isRegisterMode}
          className="auth-panel auth-form-panel auth-register-form-panel"
        >
          <div className="auth-panel-content">
            <h1>Create account</h1>

            <form
              aria-label="Create account"
              className="auth-form"
              onSubmit={handleSubmit}
            >
              <label className="auth-field" htmlFor="register-display-name">
                <span className="auth-field-label">Display name</span>
                <span className="auth-field-control">
                  <input
                    autoComplete="name"
                    disabled={!isRegisterMode || isSubmitting}
                    id="register-display-name"
                    maxLength={120}
                    placeholder=" "
                    type="text"
                    value={displayName}
                    onChange={(event) => setDisplayName(event.target.value)}
                  />
                  <UserIcon />
                </span>
              </label>

              <label className="auth-field" htmlFor="register-email">
                <span className="auth-field-label">Email</span>
                <span className="auth-field-control">
                  <input
                    autoComplete="email"
                    disabled={!isRegisterMode || isSubmitting}
                    id="register-email"
                    maxLength={254}
                    placeholder=" "
                    type="email"
                    value={email}
                    onChange={(event) => setEmail(event.target.value)}
                  />
                  <EmailIcon />
                </span>
              </label>

              <label className="auth-field" htmlFor="register-password">
                <span className="auth-field-label">Password</span>
                <span className="auth-field-control">
                  <input
                    autoComplete="new-password"
                    disabled={!isRegisterMode || isSubmitting}
                    id="register-password"
                    maxLength={72}
                    placeholder=" "
                    type="password"
                    value={password}
                    onChange={(event) => setPassword(event.target.value)}
                  />
                  <LockIcon />
                </span>
              </label>

              {status.type === 'error' && isRegisterMode ? (
                <p className="form-error auth-form-error" role="alert">
                  {status.message.replace(/\.+$/, '')}
                </p>
              ) : null}

              <button
                className="submit-button auth-submit-button"
                disabled={!isRegisterMode || isSubmitting}
                type="submit"
              >
                {isSubmitting ? 'Creating account...' : 'Get started'}
              </button>

              <p className="auth-mode-link-copy">
                Already have an account?{' '}
                <button
                  className="auth-mode-link"
                  disabled={!isRegisterMode || isSubmitting}
                  type="button"
                  onClick={() => switchMode('login')}
                >
                  Sign in
                </button>
              </p>
            </form>
          </div>
        </div>
      </div>

      <p className="auth-demo-access-copy">
        Want to explore first?{' '}
        <button
          className="auth-demo-access-button"
          type="button"
          onClick={() => setIsDemoAccessOpen(true)}
        >
          View demo access
        </button>
      </p>

      <Presence>
        {isDemoAccessOpen ? (
          <DemoAccessDialog
            onClose={() => setIsDemoAccessOpen(false)}
          />
        ) : null}
      </Presence>
    </section>
  )
}
