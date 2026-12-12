import {
  act,
  fireEvent,
  render,
  screen,
} from '@testing-library/react'
import {
  afterEach,
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from 'vitest'
import { searchWorkspace } from '../api/workspaceSearch'
import { WorkspaceSearchDialog } from './WorkspaceSearchDialog'

vi.mock('../api/workspaceSearch', () => ({
  searchWorkspace: vi.fn(),
}))

const mockedSearchWorkspace =
  vi.mocked(searchWorkspace)

const searchResponse = {
  query: 'release',
  boards: [
    {
      boardId: 10,
      boardName: 'Release Planning',
      description: 'Coordinate release work',
      ownerDisplayName: 'Board Owner',
    },
  ],
  columns: [
    {
      columnId: 20,
      columnName: 'Release Review',
      boardId: 10,
      boardName: 'Release Planning',
    },
  ],
  tasks: [
    {
      taskId: 30,
      taskTitle: 'Prepare release notes',
      taskDescription: 'Summarize completed work',
      columnId: 20,
      columnName: 'Release Review',
      boardId: 10,
      boardName: 'Release Planning',
    },
  ],
}

describe('WorkspaceSearchDialog', () => {
  beforeEach(() => {
    vi.resetAllMocks()
    vi.useFakeTimers()
    document.body.style.overflow = ''
  })

  afterEach(() => {
    vi.useRealTimers()
    document.body.style.overflow = ''
  })

  it('opens with the search input focused and locks page scrolling', () => {
    const { unmount } = render(
      <WorkspaceSearchDialog
        onClose={vi.fn()}
        onSelectResult={vi.fn()}
      />,
    )

    const input = screen.getByRole(
      'searchbox',
      {
        name: 'Search boards, columns, and tasks',
      },
    )

    expect(input).toHaveFocus()
    expect(document.body.style.overflow).toBe(
      'hidden',
    )
    expect(
      screen.getByRole('dialog', {
        name: 'Find your work',
      }),
    ).toHaveAttribute(
      'aria-modal',
      'true',
    )
    expect(
      screen.getByText(
        'Enter at least 2 characters to find accessible work.',
      ),
    ).toBeInTheDocument()

    unmount()

    expect(document.body.style.overflow).toBe('')
  })

  it('debounces workspace searches for 250 milliseconds', async () => {
    mockedSearchWorkspace.mockResolvedValue(
      searchResponse,
    )

    render(
      <WorkspaceSearchDialog
        onClose={vi.fn()}
        onSelectResult={vi.fn()}
      />,
    )

    fireEvent.change(
      screen.getByRole('searchbox'),
      {
        target: {
          value: 'release',
        },
      },
    )

    expect(
      mockedSearchWorkspace,
    ).not.toHaveBeenCalled()

    await act(async () => {
      await vi.advanceTimersByTimeAsync(249)
    })

    expect(
      mockedSearchWorkspace,
    ).not.toHaveBeenCalled()

    await act(async () => {
      await vi.advanceTimersByTimeAsync(1)
    })

    expect(
      mockedSearchWorkspace,
    ).toHaveBeenCalledOnce()

    expect(
      mockedSearchWorkspace,
    ).toHaveBeenCalledWith('release')
  })

  it('renders grouped results and filters them without another request', async () => {
    mockedSearchWorkspace.mockResolvedValue(
      searchResponse,
    )

    render(
      <WorkspaceSearchDialog
        onClose={vi.fn()}
        onSelectResult={vi.fn()}
      />,
    )

    fireEvent.change(
      screen.getByRole('searchbox'),
      {
        target: {
          value: 'release',
        },
      },
    )

    await act(async () => {
      await vi.advanceTimersByTimeAsync(250)
    })

    expect(
      screen.getByText(
        'Release Planning',
      ),
    ).toBeInTheDocument()
    expect(
      screen.getByText('Release Review'),
    ).toBeInTheDocument()
    expect(
      screen.getByText(
        'Prepare release notes',
      ),
    ).toBeInTheDocument()

    fireEvent.click(
      screen.getByRole('button', {
        name: /Tasks/,
      }),
    )

    expect(
      screen.getByText(
        'Prepare release notes',
      ),
    ).toBeInTheDocument()
    expect(
      screen.queryByText(
        'Owned by Board Owner',
      ),
    ).not.toBeInTheDocument()
    expect(
      mockedSearchWorkspace,
    ).toHaveBeenCalledOnce()
  })

  it('navigates results with arrow keys and opens the active result with Enter', async () => {
    mockedSearchWorkspace.mockResolvedValue(
      searchResponse,
    )
    const onClose = vi.fn()
    const onSelectResult = vi.fn()

    render(
      <WorkspaceSearchDialog
        onClose={onClose}
        onSelectResult={onSelectResult}
      />,
    )

    const input = screen.getByRole('searchbox')

    fireEvent.change(input, {
      target: {
        value: 'release',
      },
    })

    await act(async () => {
      await vi.advanceTimersByTimeAsync(250)
    })

    expect(
      screen.getByText('Release Planning'),
    ).toBeInTheDocument()

    fireEvent.keyDown(input, {
      key: 'ArrowDown',
    })

    expect(input).toHaveAttribute(
      'aria-activedescendant',
      'board-10',
    )
    expect(
      document.getElementById('board-10'),
    ).toHaveClass('keyboard-active')
    expect(input).toHaveFocus()

    fireEvent.keyDown(input, {
      key: 'ArrowUp',
    })

    expect(input).toHaveAttribute(
      'aria-activedescendant',
      'task-30',
    )
    expect(
      document.getElementById('task-30'),
    ).toHaveClass('keyboard-active')

    fireEvent.keyDown(input, {
      key: 'Enter',
    })

    expect(onSelectResult).toHaveBeenCalledWith({
      boardId: 10,
      destination: 'task',
      columnId: 20,
      taskId: 30,
    })
    expect(onClose).toHaveBeenCalledOnce()
  })

  it('selects a task result and closes the dialog', async () => {
    mockedSearchWorkspace.mockResolvedValue(
      searchResponse,
    )
    const onClose = vi.fn()
    const onSelectResult = vi.fn()

    render(
      <WorkspaceSearchDialog
        onClose={onClose}
        onSelectResult={onSelectResult}
      />,
    )

    fireEvent.change(
      screen.getByRole('searchbox'),
      {
        target: {
          value: 'release',
        },
      },
    )

    await act(async () => {
      await vi.advanceTimersByTimeAsync(250)
    })

    fireEvent.click(
      screen.getByRole('button', {
        name: /Prepare release notes/,
      }),
    )

    expect(onSelectResult).toHaveBeenCalledWith({
      boardId: 10,
      destination: 'task',
      columnId: 20,
      taskId: 30,
    })
    expect(onClose).toHaveBeenCalledOnce()
  })

  it('closes with Escape', async () => {
    const onClose = vi.fn()

    render(
      <WorkspaceSearchDialog
        onClose={onClose}
        onSelectResult={vi.fn()}
      />,
    )

    fireEvent.keyDown(
      screen.getByRole('dialog'),
      {
        key: 'Escape',
      },
    )

    expect(onClose).toHaveBeenCalledOnce()
  })

  it('shows a restrained error while preserving the query', async () => {
    mockedSearchWorkspace.mockRejectedValue(
      new Error(
        'Could not search the workspace. Please try again',
      ),
    )

    render(
      <WorkspaceSearchDialog
        onClose={vi.fn()}
        onSelectResult={vi.fn()}
      />,
    )

    const input = screen.getByRole(
      'searchbox',
    )

    fireEvent.change(input, {
      target: {
        value: 'release',
      },
    })

    await act(async () => {
      await vi.advanceTimersByTimeAsync(250)
    })

    expect(
      screen.getByRole('alert'),
    ).toHaveTextContent(
      'Could not search the workspace. Please try again',
    )
    expect(input).toHaveValue('release')
  })
})
