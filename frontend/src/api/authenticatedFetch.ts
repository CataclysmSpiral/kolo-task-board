import type { AuthSession } from '../types/auth'

export const AUTH_SESSION_STORAGE_KEY = 'engineering-board-auth-session'

/**
 * Loads the current authentication session from localStorage.
 *
 * Invalid stored JSON is removed so callers do not continue using a corrupted
 * authentication session.
 */
export function getStoredAuthSession(): AuthSession | null {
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

/**
 * Sends an HTTP request with the current JWT bearer token when an
 * authentication session exists.
 *
 * Existing request headers are preserved.
 */
export function authenticatedFetch(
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

  return fetch(input, {
    ...init,
    headers,
  })
}
