import { render, screen, within } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { WorkspaceSummary } from './WorkspaceSummary'

describe('WorkspaceSummary', () => {
  it('shows the board, column and task totals', () => {
    render(
      <WorkspaceSummary
        summary={{ boards: 5, columns: 13, tasks: 50 }}
      />,
    )

    const list = screen.getByRole('list', { name: 'Workspace totals' })
    const items = within(list).getAllByRole('listitem')

    expect(items).toHaveLength(3)
    expect(within(items[0]).getByText('5')).toBeInTheDocument()
    expect(within(items[0]).getByText('Boards')).toBeInTheDocument()
    expect(within(items[1]).getByText('13')).toBeInTheDocument()
    expect(within(items[1]).getByText('Columns')).toBeInTheDocument()
    expect(within(items[2]).getByText('50')).toBeInTheDocument()
    expect(within(items[2]).getByText('Tasks')).toBeInTheDocument()
  })

  it('formats large totals with separators', () => {
    render(
      <WorkspaceSummary
        summary={{ boards: 1, columns: 2, tasks: 12345 }}
      />,
    )

    expect(
      screen.getByText((12345).toLocaleString()),
    ).toBeInTheDocument()
  })
})
