import {
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from 'vitest'
import { authenticatedFetch } from './authenticatedFetch'
import { API_BASE_URL } from './config'
import { updateDisplayName } from './userAccount'

vi.mock('./authenticatedFetch', () => ({
  authenticatedFetch: vi.fn(),
}))

const mockedAuthenticatedFetch =
  vi.mocked(authenticatedFetch)

const updatedUser = {
  id: 20,
  displayName: 'Saife',
  email: 'student@example.com',
  createdAt: '2026-07-20T10:00:00Z',
  updatedAt: '2026-07-20T10:05:00Z',
}

describe('updateDisplayName', () => {
  beforeEach(() => {
    mockedAuthenticatedFetch.mockReset()
  })

  it('sends the authenticated display-name update and returns the account', async () => {
    mockedAuthenticatedFetch.mockResolvedValue(
      new Response(
        JSON.stringify(updatedUser),
        {
          status: 200,
          headers: {
            'Content-Type': 'application/json',
          },
        },
      ),
    )

    await expect(
      updateDisplayName({
        displayName: 'Saife',
      }),
    ).resolves.toEqual(updatedUser)

    expect(mockedAuthenticatedFetch).toHaveBeenCalledOnce()
    expect(mockedAuthenticatedFetch).toHaveBeenCalledWith(
      `${API_BASE_URL}/api/users/me`,
      {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          displayName: 'Saife',
        }),
      },
    )
  })

  it('uses the display-name field error when validation fails', async () => {
    mockedAuthenticatedFetch.mockResolvedValue(
      new Response(
        JSON.stringify({
          message: 'Validation failed',
          fieldErrors: {
            displayName:
              'Display name must be at most 120 characters',
          },
        }),
        {
          status: 400,
          headers: {
            'Content-Type': 'application/json',
          },
        },
      ),
    )

    await expect(
      updateDisplayName({
        displayName: 'A'.repeat(121),
      }),
    ).rejects.toThrow(
      'Display name must be at most 120 characters',
    )
  })

  it('uses the general backend message when no field error exists', async () => {
    mockedAuthenticatedFetch.mockResolvedValue(
      new Response(
        JSON.stringify({
          message: 'Account update is unavailable',
        }),
        {
          status: 503,
          headers: {
            'Content-Type': 'application/json',
          },
        },
      ),
    )

    await expect(
      updateDisplayName({
        displayName: 'Saife',
      }),
    ).rejects.toThrow(
      'Account update is unavailable',
    )
  })

  it('uses a generic message when the error body is unreadable', async () => {
    mockedAuthenticatedFetch.mockResolvedValue(
      new Response(
        'not-json',
        {
          status: 500,
          headers: {
            'Content-Type': 'text/plain',
          },
        },
      ),
    )

    await expect(
      updateDisplayName({
        displayName: 'Saife',
      }),
    ).rejects.toThrow(
      'Could not update the display name. Please try again.',
    )
  })
})
