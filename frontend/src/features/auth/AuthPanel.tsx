import { useState } from 'react'
import { loginUser, registerUser } from '../../api/auth'
import type { AuthSession } from '../../types/auth'

type AuthPanelProps = {
  onAuthenticated: (session: AuthSession) => void
}

type AuthMode = 'login' | 'register'

type FormStatus =
  | { type: 'idle' }
  | { type: 'submitting' }
  | { type: 'error'; message: string }

export function AuthPanel({ onAuthenticated }: AuthPanelProps) {
  const [mode, setMode] = useState<AuthMode>('login')
  const [displayName, setDisplayName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [status, setStatus] = useState<FormStatus>({ type: 'idle' })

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
      <div className="auth-card">
        <div className="section-heading">
          <p className="eyebrow">Account access</p>
          <h2>{isRegisterMode ? 'Create account' : 'Sign in'}</h2>
          <p className="auth-description">
            Backend register/login authentication is active. Sign in to prepare
            for user-specific boards and protected API access in the next
            milestones.
          </p>
        </div>

        <div className="auth-mode-toggle" aria-label="Authentication mode">
          <button
            className={mode === 'login' ? 'auth-mode-button active' : 'auth-mode-button'}
            type="button"
            onClick={() => switchMode('login')}
          >
            Login
          </button>

          <button
            className={mode === 'register' ? 'auth-mode-button active' : 'auth-mode-button'}
            type="button"
            onClick={() => switchMode('register')}
          >
            Register
          </button>
        </div>

        <form className="auth-form" onSubmit={handleSubmit}>
          {isRegisterMode ? (
            <label className="form-field">
              <span>Display name</span>
              <input
                maxLength={120}
                placeholder="Example: Portfolio Student"
                type="text"
                value={displayName}
                onChange={(event) => setDisplayName(event.target.value)}
              />
            </label>
          ) : null}

          <label className="form-field">
            <span>Email</span>
            <input
              maxLength={254}
              placeholder="student@example.com"
              type="email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
            />
          </label>

          <label className="form-field">
            <span>Password</span>
            <input
              maxLength={72}
              placeholder={isRegisterMode ? 'At least 8 characters' : 'Your password'}
              type="password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
            />
          </label>

          {status.type === 'error' ? (
            <p className="form-error" role="alert">
              {status.message}
            </p>
          ) : null}

          <button className="submit-button" disabled={isSubmitting} type="submit">
            {isSubmitting
              ? isRegisterMode
                ? 'Creating account...'
                : 'Signing in...'
              : isRegisterMode
                ? 'Create account'
                : 'Sign in'}
          </button>
        </form>
      </div>
    </section>
  )
}
