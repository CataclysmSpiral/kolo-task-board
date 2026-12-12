import { useEffect, useState } from 'react'
import { getWorkspaceSummary } from '../api/workspaceSummary'
import type { WorkspaceSummary } from '../types/workspaceSummary'

/**
 * Loads the board, column and task totals for the signed-in user.
 *
 * The totals are supplementary, so a failed request keeps the last known
 * values instead of surfacing an error. Changing refreshKey reloads them.
 */
export function useWorkspaceSummary(
  refreshKey: unknown = null,
): WorkspaceSummary | null {
  const [summary, setSummary] = useState<WorkspaceSummary | null>(null)

  useEffect(() => {
    let ignoreResult = false

    async function loadSummary() {
      try {
        const nextSummary = await getWorkspaceSummary()

        if (!ignoreResult) {
          setSummary(nextSummary)
        }
      } catch {
        // Keep the previous totals when a refresh fails.
      }
    }

    void loadSummary()

    return () => {
      ignoreResult = true
    }
  }, [refreshKey])

  return summary
}
