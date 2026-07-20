import { authenticatedFetch } from './authenticatedFetch'
import { API_BASE_URL } from './config'
import type { UserAccount } from '../types/auth'

type UpdateDisplayNameRequest = {
  displayName: string
}

type ApiErrorResponse = {
  message?: string
  fieldErrors?: {
    displayName?: string
  }
}

async function parseDisplayNameError(
  response: Response,
): Promise<string> {
  try {
    const body =
      (await response.json()) as ApiErrorResponse

    if (body.fieldErrors?.displayName) {
      return body.fieldErrors.displayName
    }

    if (body.message) {
      return body.message
    }
  } catch {
    // Fall back to the generic user-facing message below.
  }

  return 'Could not update the display name. Please try again.'
}

export async function updateDisplayName(
  request: UpdateDisplayNameRequest,
): Promise<UserAccount> {
  const response = await authenticatedFetch(
    `${API_BASE_URL}/api/users/me`,
    {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(request),
    },
  )

  if (!response.ok) {
    throw new Error(
      await parseDisplayNameError(response),
    )
  }

  return response.json() as Promise<UserAccount>
}
