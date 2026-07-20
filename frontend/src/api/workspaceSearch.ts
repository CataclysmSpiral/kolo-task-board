import { authenticatedFetch } from './authenticatedFetch'
import { API_BASE_URL } from './config'
import type { WorkspaceSearchResponse } from '../types/search'

type ApiErrorResponse = {
  message?: string
}

async function parseSearchError(
  response: Response,
): Promise<string> {
  try {
    const body =
      (await response.json()) as ApiErrorResponse

    if (body.message) {
      return body.message
    }
  } catch {
    // Use the generic user-facing message below.
  }

  return 'Could not search the workspace. Please try again.'
}

export async function searchWorkspace(
  query: string,
): Promise<WorkspaceSearchResponse> {
  const searchParameters = new URLSearchParams({
    q: query,
  })

  const response = await authenticatedFetch(
    `${API_BASE_URL}/api/search?${searchParameters.toString()}`,
  )

  if (!response.ok) {
    throw new Error(
      await parseSearchError(response),
    )
  }

  return response.json() as Promise<WorkspaceSearchResponse>
}
