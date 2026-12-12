import { API_BASE_URL } from './config'
import { authenticatedFetch } from './authenticatedFetch'
import type { WorkspaceSummary } from '../types/workspaceSummary'

const WORKSPACE_SUMMARY_ENDPOINT = `${API_BASE_URL}/api/workspace/summary`

export async function getWorkspaceSummary(): Promise<WorkspaceSummary> {
  const response = await authenticatedFetch(WORKSPACE_SUMMARY_ENDPOINT)

  if (!response.ok) {
    throw new Error(
      `Failed to fetch workspace summary. Status: ${response.status}`,
    )
  }

  return response.json() as Promise<WorkspaceSummary>
}
