import type { AuthSession } from '../types/auth'

export const AUTH_SESSION_STORAGE_KEY = 'engineering-board-auth-session'
export const AUTH_SESSION_CLEARED_EVENT =
  'engineering-board-auth-session-cleared'

type JwtPayload = {
  exp?: number
}

function decodeJwtPayload(token: string): JwtPayload | null {
  const tokenParts = token.split('.')

  if (tokenParts.length !== 3) {
    return null
  }

  try {
    const encodedPayload = tokenParts[1]
      .replace(/-/g, '+')
      .replace(/_/g, '/')
    const paddedPayload = encodedPayload.padEnd(
      Math.ceil(encodedPayload.length / 4) * 4,
      '=',
    )

    return JSON.parse(window.atob(paddedPayload)) as JwtPayload
  } catch {
    return null
  }
}

/**
 * Returns the JWT expiration timestamp in milliseconds.
 *
 * Missing, malformed, or unsupported tokens return null and must not be
 * treated as valid authenticated sessions.
 */
export function getAuthSessionExpirationTime(
  authSession: AuthSession,
): number | null {
  const payload = decodeJwtPayload(authSession.token)

  if (
    !payload ||
    typeof payload.exp !== 'number' ||
    !Number.isFinite(payload.exp)
  ) {
    return null
  }

  return payload.exp * 1000
}

/**
 * Checks whether an authentication session has a valid future expiration.
 */
export function isAuthSessionValid(
  authSession: AuthSession,
  now = Date.now(),
): boolean {
  const expiresAt = getAuthSessionExpirationTime(authSession)

  return expiresAt !== null && expiresAt > now
}

/**
 * Removes the stored authentication session and notifies the current browser
 * document. The native storage event handles other tabs and windows.
 */
export function clearStoredAuthSession(): void {
  window.localStorage.removeItem(AUTH_SESSION_STORAGE_KEY)
  window.dispatchEvent(
    new CustomEvent(AUTH_SESSION_CLEARED_EVENT),
  )
}

/**
 * Loads the current authentication session from localStorage.
 *
 * Corrupted, malformed, or expired sessions are removed immediately so the
 * application never restores a stale authenticated interface.
 */
export function getStoredAuthSession(): AuthSession | null {
  const storedSession = window.localStorage.getItem(
    AUTH_SESSION_STORAGE_KEY,
  )

  if (!storedSession) {
    return null
  }

  try {
    const authSession = JSON.parse(storedSession) as AuthSession

    if (
      !authSession ||
      typeof authSession.token !== 'string' ||
      authSession.tokenType !== 'Bearer' ||
      !authSession.user ||
      !isAuthSessionValid(authSession)
    ) {
      clearStoredAuthSession()
      return null
    }

    return authSession
  } catch {
    clearStoredAuthSession()
    return null
  }
}

/**
 * Sends an HTTP request with the current JWT bearer token when an
 * authentication session exists.
 *
 * Existing request headers are preserved. A 401 response clears the stale
 * session and notifies the application so it can return to the login screen.
 */
export async function authenticatedFetch(
  input: RequestInfo | URL,
  init: RequestInit = {},
): Promise<Response> {
  const authSession = getStoredAuthSession()
  const headers = new Headers(init.headers)

  if (authSession) {
    headers.set(
      'Authorization',
      `${authSession.tokenType} ${authSession.token}`,
    )
  }

  const response = await fetch(input, {
    ...init,
    headers,
  })

  if (response.status === 401 && authSession) {
    clearStoredAuthSession()
  }

  return response
}
