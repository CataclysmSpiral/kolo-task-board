import type { ReactNode } from 'react'
import type { WorkspaceSummary as WorkspaceSummaryData } from '../../types/workspaceSummary'

type WorkspaceSummaryProps = {
  summary: WorkspaceSummaryData
}

type SummaryItem = {
  key: keyof WorkspaceSummaryData
  label: string
  icon: ReactNode
}

const SUMMARY_ITEMS: SummaryItem[] = [
  {
    key: 'boards',
    label: 'Boards',
    icon: (
      <>
        <rect x="3" y="4" width="18" height="16" rx="2" />
        <path d="M9 4v16" />
        <path d="M6 8h1M6 12h1M6 16h1" />
      </>
    ),
  },
  {
    key: 'columns',
    label: 'Columns',
    icon: (
      <>
        <rect x="3" y="4" width="18" height="16" rx="2" />
        <path d="M9 4v16M15 4v16" />
      </>
    ),
  },
  {
    key: 'tasks',
    label: 'Tasks',
    icon: (
      <>
        <rect x="4" y="4" width="16" height="16" rx="3" />
        <path d="m8.5 12.5 2.5 2.5 4.5-5" />
      </>
    ),
  },
]

/**
 * Shows the total boards, columns and tasks the user can access.
 */
export function WorkspaceSummary({ summary }: WorkspaceSummaryProps) {
  return (
    <ul className="workspace-summary" aria-label="Workspace totals">
      {SUMMARY_ITEMS.map((item) => (
        <li key={item.key}>
          <svg
            aria-hidden="true"
            className="workspace-summary-icon"
            fill="none"
            viewBox="0 0 24 24"
          >
            {item.icon}
          </svg>
          <span className="workspace-summary-value">
            {summary[item.key].toLocaleString()}
          </span>
          <span className="workspace-summary-label">{item.label}</span>
        </li>
      ))}
    </ul>
  )
}
