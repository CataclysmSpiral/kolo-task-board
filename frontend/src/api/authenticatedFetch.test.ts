import {
  afterEach,
  describe,
  expect,
  it,
  vi,
} from 'vitest'
import {
  AUTH_SESSION_CLEARED_EVENT,
  AUTH_SESSION_STORAGE_KEY,
  authenticatedFetch,
  getAuthSessionExpirationTime,
  getStoredAuthSession,
  isAuthSessionValid,
} from './authenticatedFetch'
import type { AuthSession } from '../types/auth'

function encodeJwtPart(value: object): string {
  return window
    .btoa(JSON.stringify(value))
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/g, '')
}

function createToken(expirationSeconds: number): string {
  return [
    encodeJwtPart({
      alg: 'HS256',
      typ: 'JWT',
    }),
    encodeJwtPart({
      exp: expirationSeconds,
    }),
    'test-signature',
  ].join('.')
}

function createAuthSession(
  expirationSeconds: number,
): AuthSession {
  return {
    token: createToken(expirationSeconds),
    tokenType: 'Bearer',
    user: {
      id: 1,
      displayName: 'Portfolio Student',
      email: 'student@example.com',
      createdAt: '2026-07-16T00:00:00Z',
      updatedAt: '2026-07-16T00:00:00Z',
    },
  }
}

function storeSession(authSession: AuthSession): void {
  window.localStorage.setItem(
    AUTH_SESSION_STORAGE_KEY,
    JSON.stringify(authSession),
  )
}

afterEach(() => {
  vi.restoreAllMocks()
})

describe('authenticatedFetch session lifecycle', () => {
  it('returns the JWT expiration timestamp in milliseconds', () => {
    const authSession = createAuthSession(1_800_000_000)

    expect(
      getAuthSessionExpirationTime(authSession),
    ).toBe(1_800_000_000_000)
  })

  it('rejects malformed JWT payloads', () => {
    const authSession = createAuthSession(1_800_000_000)
    authSession.token = 'not-a-valid-jwt'

    expect(
      getAuthSessionExpirationTime(authSession),
    ).toBeNull()
    expect(
      isAuthSessionValid(authSession, 1_700_000_000_000),
    ).toBe(false)
  })

  it('distinguishes future and expired sessions', () => {
    const authSession = createAuthSession(1_800_000_000)

    expect(
      isAuthSessionValid(authSession, 1_700_000_000_000),
    ).toBe(true)
    expect(
      isAuthSessionValid(authSession, 1_900_000_000_000),
    ).toBe(false)
  })

  it('removes malformed stored JSON and emits the cleared event', () => {
    const clearedListener = vi.fn()

    window.addEventListener(
      AUTH_SESSION_CLEARED_EVENT,
      clearedListener,
    )
    window.localStorage.setItem(
      AUTH_SESSION_STORAGE_KEY,
      '{invalid-json',
    )

    expect(getStoredAuthSession()).toBeNull()
    expect(
      window.localStorage.getItem(AUTH_SESSION_STORAGE_KEY),
    ).toBeNull()
    expect(clearedListener).toHaveBeenCalledOnce()

    window.removeEventListener(
      AUTH_SESSION_CLEARED_EVENT,
      clearedListener,
    )
  })

  it('removes expired stored sessions and emits the cleared event', () => {
    const clearedListener = vi.fn()
    const expiredSession = createAuthSession(1)

    window.addEventListener(
      AUTH_SESSION_CLEARED_EVENT,
      clearedListener,
    )
    storeSession(expiredSession)

    expect(getStoredAuthSession()).toBeNull()
    expect(
      window.localStorage.getItem(AUTH_SESSION_STORAGE_KEY),
    ).toBeNull()
    expect(clearedListener).toHaveBeenCalledOnce()

    window.removeEventListener(
      AUTH_SESSION_CLEARED_EVENT,
      clearedListener,
    )
  })

  it('adds the stored bearer token while preserving request headers', async () => {
    const futureExpiration =
      Math.floor(Date.now() / 1000) + 3600
    const authSession =
      createAuthSession(futureExpiration)
    const fetchMock = vi
      .spyOn(globalThis, 'fetch')
      .mockResolvedValue(
        new Response(null, {
          status: 200,
        }),
      )

    storeSession(authSession)

    await authenticatedFetch('/api/boards', {
      headers: {
        'X-Test-Header': 'preserved',
      },
    })

    expect(fetchMock).toHaveBeenCalledOnce()

    const [, requestInit] = fetchMock.mock.calls[0]
    const requestHeaders = new Headers(
      requestInit?.headers,
    )

    expect(
      requestHeaders.get('Authorization'),
    ).toBe(`Bearer ${authSession.token}`)
    expect(
      requestHeaders.get('X-Test-Header'),
    ).toBe('preserved')
  })

  it('clears a stored session when the backend returns 401', async () => {
    const futureExpiration =
      Math.floor(Date.now() / 1000) + 3600
    const authSession =
      createAuthSession(futureExpiration)
    const clearedListener = vi.fn()

    vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      new Response(null, {
        status: 401,
      }),
    )
    window.addEventListener(
      AUTH_SESSION_CLEARED_EVENT,
      clearedListener,
    )
    storeSession(authSession)

    const response =
      await authenticatedFetch('/api/boards')

    expect(response.status).toBe(401)
    expect(
      window.localStorage.getItem(AUTH_SESSION_STORAGE_KEY),
    ).toBeNull()
    expect(clearedListener).toHaveBeenCalledOnce()

    window.removeEventListener(
      AUTH_SESSION_CLEARED_EVENT,
      clearedListener,
    )
  })
})
