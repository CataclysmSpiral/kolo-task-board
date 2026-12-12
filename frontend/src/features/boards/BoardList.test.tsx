import {
  act,
  render,
  screen,
  waitFor,
} from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi, afterEach } from 'vitest'
import {
  deleteBoard,
  getBoards,
  updateBoard,
} from '../../api/boards'
import {
  OPERATION_SUCCESS_EVENT,
  type OperationSuccessNotification,
} from '../../api/operationSuccess'
import { BoardList } from './BoardList'
import type { Board } from '../../types/board'
import type { UserAccount } from '../../types/auth'

vi.mock('../../api/boards', () => ({
  deleteBoard: vi.fn(),
  getBoards: vi.fn(),
  updateBoard: vi.fn(),
}))

vi.mock('../../api/realtimeActivity', () => ({
  subscribeToGlobalActivity: vi.fn(() => vi.fn()),
}))

vi.mock('./CreateBoardForm', () => ({
  CreateBoardForm: ({
    onBoardCreated,
    onCancel,
  }: {
    onBoardCreated: (board: Board) => void
    onCancel: () => void
  }) => (
    <div aria-label="Board creation form">
      <label>
        Board name
        <input autoFocus />
      </label>

      <button
        onClick={() =>
          onBoardCreated({
            id: 77,
            ownerId: 10,
            ownerDisplayName: 'Board Owner',
            name: 'New Delivery Board',
            description: 'Created from compact flow',
            createdAt: '2026-12-09T00:00:00Z',
            updatedAt: '2026-12-09T00:00:00Z',
          })
        }
        type="button"
      >
        Complete board creation
      </button>

      <button onClick={onCancel} type="button">
        Cancel
      </button>
    </div>
  ),
}))

vi.mock('./BoardDetail', () => ({
  BoardDetail: ({
    board,
  }: {
    board: Board
  }) => (
    <div>
      Selected board details for {board.name}
    </div>
  ),
}))

const mockedDeleteBoard = vi.mocked(deleteBoard)
const mockedGetBoards = vi.mocked(getBoards)
const mockedUpdateBoard = vi.mocked(updateBoard)

const currentUser: UserAccount = {
  id: 10,
  displayName: 'Board Owner',
  email: 'owner@example.com',
  createdAt: '2026-07-16T00:00:00Z',
  updatedAt: '2026-07-16T00:00:00Z',
}

const board: Board = {
  id: 20,
  ownerId: currentUser.id,
  ownerDisplayName: currentUser.displayName,
  name: 'Engineering Board',
  description: 'Coordinate engineering work',
  createdAt: '2026-07-16T00:00:00Z',
  updatedAt: '2026-07-16T00:00:00Z',
}

const sharedBoard: Board = {
  id: 21,
  ownerId: 99,
  ownerDisplayName: 'Shared Board Owner',
  name: 'Shared Delivery Board',
  description: null,
  createdAt: '2026-07-17T00:00:00Z',
  updatedAt: '2026-07-18T00:00:00Z',
}

beforeEach(() => {
  vi.resetAllMocks()

  Object.defineProperty(window, 'matchMedia', {
    configurable: true,
    writable: true,
    value: vi.fn().mockImplementation(
      (query: string) => ({
        matches: false,
        media: query,
        onchange: null,
        addEventListener: vi.fn(),
        removeEventListener: vi.fn(),
        addListener: vi.fn(),
        removeListener: vi.fn(),
        dispatchEvent: vi.fn(),
      }),
    ),
  })

  mockedGetBoards.mockResolvedValue([board])
})

function getEditBoardNameInput() {
  const input = screen
    .getAllByLabelText('Board name')
    .find((element) => element.closest('.board-edit-form'))

  if (!input) {
    throw new Error('Board edit name field not found')
  }

  return input
}

afterEach(() => {
  Array.from(document.body.children).forEach((element) => {
    if (element.tagName === 'SECTION' || element.tagName === 'ARTICLE') {
      element.remove()
    }
  })
})

describe('BoardList presentation', () => {
  it('renders the product-focused Boards heading', async () => {
    render(<BoardList currentUser={currentUser} />)

    expect(
      screen.getByRole('heading', {
        name: 'Boards',
      }),
    ).toBeInTheDocument()
    expect(
      screen.getByText(
        'Create and manage your collaborative workspaces',
      ),
    ).toBeInTheDocument()
    expect(
      screen.queryByText('Live backend data'),
    ).not.toBeInTheDocument()

    expect(
      await screen.findByText(board.name),
    ).toBeInTheDocument()
  })

  it('renders the modern empty-board state', async () => {
    mockedGetBoards.mockResolvedValue([])

    render(<BoardList currentUser={currentUser} />)

    expect(
      await screen.findByText('No boards yet'),
    ).toBeInTheDocument()
    expect(
      screen.getByText(
        'Select New board to create your first workspace',
      ),
    ).toBeInTheDocument()
    expect(
      screen.queryByText(/backend API/i),
    ).not.toBeInTheDocument()
  })
})

describe('BoardList board-creation disclosure', () => {
  it('keeps the creation form closed by default', async () => {
    render(<BoardList currentUser={currentUser} />)

    expect(
      await screen.findByRole('button', {
        name: 'New board',
      }),
    ).toBeInTheDocument()
    expect(
      screen.getByLabelText('Board creation form'),
    ).not.toBeVisible()

    expect(
      await screen.findByText(board.name),
    ).toBeInTheDocument()
  })

  it('opens the creation form and focuses Board name', async () => {
    const user = userEvent.setup()

    render(<BoardList currentUser={currentUser} />)

    await user.click(
      await screen.findByRole('button', {
        name: 'New board',
      }),
    )

    expect(
      screen.getByLabelText('Board creation form'),
    ).toBeInTheDocument()
    expect(
      screen.getByLabelText('Board name'),
    ).toHaveFocus()
    expect(
      screen.queryByRole('button', {
        name: 'New board',
      }),
    ).not.toBeInTheDocument()
  })

  it('closes through Cancel and restores trigger focus', async () => {
    const user = userEvent.setup()

    render(<BoardList currentUser={currentUser} />)

    const trigger = await screen.findByRole('button', {
      name: 'New board',
    })

    await user.click(trigger)
    await user.click(
      screen.getByRole('button', {
        name: 'Cancel',
      }),
    )

    expect(
      screen.getByLabelText('Board creation form'),
    ).not.toBeVisible()
    expect(
      screen.getByRole('button', {
        name: 'New board',
      }),
    ).toHaveFocus()
  })

  it('collapses after creation and selects the new board', async () => {
    const user = userEvent.setup()

    render(<BoardList currentUser={currentUser} />)

    const trigger = await screen.findByRole('button', {
      name: 'New board',
    })

    await user.click(trigger)
    await user.click(
      screen.getByRole('button', {
        name: 'Complete board creation',
      }),
    )

    expect(
      screen.getByLabelText('Board creation form'),
    ).not.toBeVisible()
    expect(
      screen.getByRole('button', {
        name: 'New board',
      }),
    ).toHaveFocus()
    expect(
      screen.getByText('New Delivery Board'),
    ).toBeInTheDocument()
    expect(
      screen.getByText(
        'Selected board details for New Delivery Board',
      ),
    ).toBeInTheDocument()
  })
})

describe('BoardList selected-board availability', () => {
  it('reports whether a board is selected', async () => {
    const user = userEvent.setup()
    const onSelectedBoardChange = vi.fn()

    render(
      <BoardList
        currentUser={currentUser}
        onSelectedBoardChange={onSelectedBoardChange}
      />,
    )

    await waitFor(() => {
      expect(
        onSelectedBoardChange,
      ).toHaveBeenLastCalledWith(false)
    })

    await user.click(
      await screen.findByRole('button', {
        name: 'View board details',
      }),
    )

    await waitFor(() => {
      expect(
        onSelectedBoardChange,
      ).toHaveBeenLastCalledWith(true)
    })
  })
})

describe('BoardList Search selection', () => {
  it('selects the requested board and opens board details', async () => {
    mockedGetBoards.mockResolvedValue([
      board,
      sharedBoard,
    ])

    const destination =
      document.createElement('section')
    const scrollIntoView = vi.fn()
    const focus = vi.fn()

    destination.id = 'board-detail-section'

    Object.defineProperties(destination, {
      scrollIntoView: {
        configurable: true,
        value: scrollIntoView,
      },
      focus: {
        configurable: true,
        value: focus,
      },
    })

    document.body.append(destination)

    vi.spyOn(
      window,
      'requestAnimationFrame',
    ).mockImplementation((callback) => {
      callback(0)
      return 1
    })

    const { rerender } = render(
      <BoardList
        currentUser={currentUser}
        searchRequest={{
          boardId: sharedBoard.id,
          destination: 'board',
          requestId: 1,
        }}
      />,
    )

    expect(
      await screen.findByText(
        `Selected board details for ${sharedBoard.name}`,
      ),
    ).toBeInTheDocument()

    expect(scrollIntoView).toHaveBeenCalledWith({
      behavior: 'smooth',
      block: 'start',
    })
    expect(focus).toHaveBeenCalledWith({
      preventScroll: true,
    })

    rerender(
      <BoardList
        currentUser={currentUser}
        searchRequest={{
          boardId: sharedBoard.id,
          destination: 'board',
          requestId: 1,
        }}
      />,
    )

    expect(scrollIntoView).toHaveBeenCalledOnce()
  })

  it('opens the Columns destination for a column or task result', async () => {
    const destination =
      document.createElement('section')
    const scrollIntoView = vi.fn()
    const focus = vi.fn()

    destination.id = 'column-workflow-section'

    Object.defineProperties(destination, {
      scrollIntoView: {
        configurable: true,
        value: scrollIntoView,
      },
      focus: {
        configurable: true,
        value: focus,
      },
    })

    document.body.append(destination)

    vi.spyOn(
      window,
      'requestAnimationFrame',
    ).mockImplementation((callback) => {
      callback(0)
      return 1
    })

    render(
      <BoardList
        currentUser={currentUser}
        searchRequest={{
          boardId: board.id,
          destination: 'columns',
          requestId: 2,
        }}
      />,
    )

    expect(
      await screen.findByText(
        `Selected board details for ${board.name}`,
      ),
    ).toBeInTheDocument()

    expect(scrollIntoView).toHaveBeenCalledWith({
      behavior: 'smooth',
      block: 'start',
    })
    expect(focus).toHaveBeenCalledWith({
      preventScroll: true,
    })
  })
})

describe('BoardList precise search highlighting', () => {
  it('highlights and focuses the exact column instead of the workflow section', async () => {
    const column = document.createElement('article')
    column.id = 'workspace-column-42'
    column.tabIndex = -1
    column.scrollIntoView = vi.fn()

    const workflow = document.createElement('section')
    workflow.id = 'column-workflow-section'
    workflow.tabIndex = -1
    workflow.scrollIntoView = vi.fn()

    document.body.append(workflow, column)

    vi.spyOn(window, 'requestAnimationFrame').mockImplementation(
      (callback) => {
        callback(0)
        return 1
      },
    )

    render(
      <BoardList
        currentUser={currentUser}
        searchRequest={{
          boardId: board.id,
          destination: 'columns',
          columnId: 42,
          requestId: 101,
        }}
      />,
    )

    await waitFor(() => {
      expect(column).toHaveClass('workspace-search-highlight')
    })

    expect(column.scrollIntoView).toHaveBeenCalledWith({
      behavior: 'smooth',
      block: 'start',
    })
    expect(column).toHaveFocus()
    expect(workflow).not.toHaveClass('workspace-search-highlight')
    expect(workflow.scrollIntoView).not.toHaveBeenCalled()
  })
})

describe('BoardList asynchronous task search', () => {
  it('waits for the exact task before scrolling and highlighting', async () => {
    const scrollIntoView = vi.fn()
    const workflow = document.createElement('section')
    workflow.id = 'column-workflow-section'
    workflow.scrollIntoView = vi.fn()
    document.body.append(workflow)

    vi.spyOn(window, 'requestAnimationFrame').mockImplementation(
      (callback) => {
        callback(0)
        return 1
      },
    )

    render(
      <BoardList
        currentUser={currentUser}
        searchRequest={{
          boardId: board.id,
          destination: 'task',
          columnId: 42,
          taskId: 105,
          requestId: 102,
        }}
      />,
    )

    await screen.findByText(
      `Selected board details for ${board.name}`,
    )

    expect(workflow.scrollIntoView).not.toHaveBeenCalled()

    const taskElement = document.createElement('article')
    taskElement.id = 'workspace-task-105'
    taskElement.tabIndex = -1
    taskElement.scrollIntoView = scrollIntoView

    document.body.append(taskElement)

    await waitFor(() => {
      expect(taskElement).toHaveClass('workspace-search-highlight')
    })

    expect(scrollIntoView).toHaveBeenCalledWith({
      behavior: 'smooth',
      block: 'start',
    })
    expect(taskElement).toHaveFocus()
    expect(workflow).not.toHaveClass('workspace-search-highlight')
  })
})

describe('BoardList search highlight lifecycle', () => {
  it('holds the highlight for 2 seconds and removes it after the fade', async () => {
    const destination = document.createElement('article')
    destination.id = 'workspace-column-4201'
    destination.tabIndex = -1
    destination.scrollIntoView = vi.fn()
    document.body.append(destination)

    vi.spyOn(window, 'requestAnimationFrame').mockImplementation(
      (callback) => {
        callback(0)
        return 1
      },
    )

    const { rerender, unmount } = render(
      <BoardList currentUser={currentUser} />,
    )

    await screen.findByRole('heading', {
      name: board.name,
    })

    // Preserve the requestAnimationFrame mock while controlling
    // only the highlight's timeout-based lifecycle.
    vi.useFakeTimers({
      toFake: ['setTimeout', 'clearTimeout'],
    })

    try {
      await act(async () => {
        rerender(
          <BoardList
            currentUser={currentUser}
            searchRequest={{
              boardId: board.id,
              destination: 'columns',
              columnId: 4201,
              requestId: 201,
            }}
          />,
        )
      })

      expect(destination).toHaveClass('workspace-search-highlight')
      expect(destination).not.toHaveClass('is-fading')

      await act(async () => {
        await vi.advanceTimersByTimeAsync(1999)
      })

      expect(destination).toHaveClass('workspace-search-highlight')
      expect(destination).not.toHaveClass('is-fading')

      await act(async () => {
        await vi.advanceTimersByTimeAsync(1)
      })

      expect(destination).toHaveClass('workspace-search-highlight')
      expect(destination).toHaveClass('is-fading')

      await act(async () => {
        await vi.advanceTimersByTimeAsync(300)
      })

      expect(destination).not.toHaveClass('workspace-search-highlight')
      expect(destination).not.toHaveClass('is-fading')
    } finally {
      unmount()
      vi.useRealTimers()
    }
  })
})

describe('BoardList repeated search highlighting', () => {
  it('removes the previous highlight when another result is selected', async () => {
    const firstColumn = document.createElement('article')
    firstColumn.id = 'workspace-column-4301'
    firstColumn.tabIndex = -1
    firstColumn.scrollIntoView = vi.fn()

    const secondColumn = document.createElement('article')
    secondColumn.id = 'workspace-column-4302'
    secondColumn.tabIndex = -1
    secondColumn.scrollIntoView = vi.fn()

    document.body.append(firstColumn, secondColumn)

    vi.spyOn(window, 'requestAnimationFrame').mockImplementation(
      (callback) => {
        callback(0)
        return 1
      },
    )

    const { rerender } = render(
      <BoardList
        currentUser={currentUser}
        searchRequest={{
          boardId: board.id,
          destination: 'columns',
          columnId: 4301,
          requestId: 301,
        }}
      />,
    )

    await waitFor(() => {
      expect(firstColumn).toHaveClass('workspace-search-highlight')
    })

    rerender(
      <BoardList
        currentUser={currentUser}
        searchRequest={{
          boardId: board.id,
          destination: 'columns',
          columnId: 4302,
          requestId: 302,
        }}
      />,
    )

    await waitFor(() => {
      expect(secondColumn).toHaveClass('workspace-search-highlight')
    })

    expect(firstColumn).not.toHaveClass('workspace-search-highlight')
    expect(firstColumn).not.toHaveClass('is-fading')
    expect(secondColumn).toHaveFocus()
    expect(firstColumn.scrollIntoView).toHaveBeenCalledOnce()
    expect(secondColumn.scrollIntoView).toHaveBeenCalledOnce()
  })
})

describe('BoardList missing search destination', () => {
  it('falls back to the workflow after 10 seconds without highlighting it', async () => {
    const workflow = document.createElement('section')
    workflow.id = 'column-workflow-section'
    workflow.tabIndex = -1
    workflow.scrollIntoView = vi.fn()
    document.body.append(workflow)

    vi.spyOn(window, 'requestAnimationFrame').mockImplementation(
      (callback) => {
        callback(0)
        return 1
      },
    )

    const { rerender, unmount } = render(
      <BoardList currentUser={currentUser} />,
    )

    await screen.findByRole('heading', {
      name: board.name,
    })

    vi.useFakeTimers({
      toFake: ['setTimeout', 'clearTimeout'],
    })

    try {
      await act(async () => {
        rerender(
          <BoardList
            currentUser={currentUser}
            searchRequest={{
              boardId: board.id,
              destination: 'task',
              columnId: 42,
              taskId: 9999,
              requestId: 401,
            }}
          />,
        )
      })

      expect(workflow.scrollIntoView).not.toHaveBeenCalled()

      await act(async () => {
        await vi.advanceTimersByTimeAsync(9999)
      })

      expect(workflow.scrollIntoView).not.toHaveBeenCalled()

      await act(async () => {
        await vi.advanceTimersByTimeAsync(1)
      })

      expect(workflow.scrollIntoView).toHaveBeenCalledWith({
        behavior: 'auto',
        block: 'start',
      })
      expect(workflow).toHaveFocus()
      expect(workflow).not.toHaveClass('workspace-search-highlight')
    } finally {
      unmount()
      vi.useRealTimers()
    }
  })
})

describe('BoardList card presentation', () => {
  it('renders an owned board with semantic access and owner actions', async () => {
    render(<BoardList currentUser={currentUser} />)

    const boardHeading = await screen.findByRole('heading', {
      name: board.name,
    })
    const boardCard = boardHeading.closest('article')

    expect(boardCard).not.toBeNull()
    expect(boardCard).toHaveClass(
      'board-card',
      'owned-board',
    )
    expect(boardCard).not.toHaveClass('shared-board')

    expect(
      screen.getByText('Owned'),
    ).toHaveClass('board-access-badge', 'owned')
    expect(
      screen.getByText(currentUser.displayName),
    ).toBeInTheDocument()
    expect(
      screen.getByText('You own this board'),
    ).toBeInTheDocument()

    expect(
      screen.getByRole('button', {
        name: `Edit board ${board.name}`,
      }),
    ).toBeInTheDocument()
    expect(
      screen.getByRole('button', {
        name: `Delete board ${board.name}`,
      }),
    ).toBeInTheDocument()
    expect(
      screen.getByRole('button', {
        name: 'View board details',
      }),
    ).toBeInTheDocument()
  })

  it('renders a shared board without owner administration actions', async () => {
    mockedGetBoards.mockResolvedValue([sharedBoard])

    render(<BoardList currentUser={currentUser} />)

    const boardHeading = await screen.findByRole('heading', {
      name: sharedBoard.name,
    })
    const boardCard = boardHeading.closest('article')

    expect(boardCard).not.toBeNull()
    expect(boardCard).toHaveClass(
      'board-card',
      'shared-board',
    )
    expect(boardCard).not.toHaveClass('owned-board')

    expect(
      screen.getByText('Shared'),
    ).toHaveClass('board-access-badge', 'shared')
    expect(
      screen.getByText('Shared Board Owner'),
    ).toBeInTheDocument()
    expect(
      screen.getByText('Shared with you'),
    ).toBeInTheDocument()
    expect(
      screen.getByText('No description provided'),
    ).toBeInTheDocument()

    expect(
      screen.queryByRole('button', {
        name: `Edit board ${sharedBoard.name}`,
      }),
    ).not.toBeInTheDocument()
    expect(
      screen.queryByRole('button', {
        name: `Delete board ${sharedBoard.name}`,
      }),
    ).not.toBeInTheDocument()
  })

  it('selects a board through the full-width details action', async () => {
    const user = userEvent.setup()

    render(<BoardList currentUser={currentUser} />)

    await user.click(
      await screen.findByRole('button', {
        name: 'View board details',
      }),
    )

    expect(
      screen.getByText(
        `Selected board details for ${board.name}`,
      ),
    ).toBeInTheDocument()
  })
})

describe('BoardList board editing', () => {
  it('blocks an unchanged board save without reporting success', async () => {
    const user = userEvent.setup()
    const successListener = vi.fn()

    window.addEventListener(
      OPERATION_SUCCESS_EVENT,
      successListener,
    )

    render(<BoardList currentUser={currentUser} />)

    await user.click(
      await screen.findByRole('button', {
        name: `Edit board ${board.name}`,
      }),
    )

    await user.click(
      screen.getByRole('button', {
        name: 'Save',
      }),
    )

    expect(
      screen.getByRole('alert'),
    ).toHaveTextContent(
      'Change the board name or description before saving',
    )

    expect(
      getEditBoardNameInput(),
    ).toBeInTheDocument()
    expect(mockedUpdateBoard).not.toHaveBeenCalled()
    expect(successListener).not.toHaveBeenCalled()

    window.removeEventListener(
      OPERATION_SUCCESS_EVENT,
      successListener,
    )
  })

  it('clears the unchanged-save warning when either field changes', async () => {
    const user = userEvent.setup()

    render(<BoardList currentUser={currentUser} />)

    await user.click(
      await screen.findByRole('button', {
        name: `Edit board ${board.name}`,
      }),
    )

    const nameInput =
      getEditBoardNameInput()
    const descriptionInput =
      screen.getByLabelText('Description')

    await user.click(
      screen.getByRole('button', {
        name: 'Save',
      }),
    )

    expect(
      screen.getByRole('alert'),
    ).toHaveTextContent(
      'Change the board name or description before saving',
    )

    await user.type(descriptionInput, ' updated')

    expect(
      screen.queryByRole('alert'),
    ).not.toBeInTheDocument()

    await user.clear(descriptionInput)
    await user.type(
      descriptionInput,
      board.description ?? '',
    )

    await user.click(
      screen.getByRole('button', {
        name: 'Save',
      }),
    )

    expect(
      screen.getByRole('alert'),
    ).toHaveTextContent(
      'Change the board name or description before saving',
    )

    await user.type(nameInput, ' updated')

    expect(
      screen.queryByRole('alert'),
    ).not.toBeInTheDocument()
    expect(mockedUpdateBoard).not.toHaveBeenCalled()
  })

  it('submits a genuine board change and reports success', async () => {
    const user = userEvent.setup()
    const successListener = vi.fn()

    const updatedBoard: Board = {
      ...board,
      name: 'Updated Engineering Board',
      updatedAt: '2026-07-18T01:00:00Z',
    }

    mockedUpdateBoard.mockResolvedValue(updatedBoard)

    window.addEventListener(
      OPERATION_SUCCESS_EVENT,
      successListener,
    )

    render(<BoardList currentUser={currentUser} />)

    await user.click(
      await screen.findByRole('button', {
        name: `Edit board ${board.name}`,
      }),
    )

    const nameInput =
      getEditBoardNameInput()

    await user.clear(nameInput)
    await user.type(
      nameInput,
      '  Updated Engineering Board  ',
    )

    await user.click(
      screen.getByRole('button', {
        name: 'Save',
      }),
    )

    await waitFor(() => {
      expect(mockedUpdateBoard).toHaveBeenCalledWith(
        board.id,
        {
          name: 'Updated Engineering Board',
          description: board.description,
        },
      )
    })

    expect(
      await screen.findByText('Updated Engineering Board'),
    ).toBeInTheDocument()

    expect(
      document.querySelector('.board-edit-form'),
    ).not.toBeInTheDocument()

    expect(successListener).toHaveBeenCalledOnce()

    const successEvent =
      successListener.mock.calls[0][0] as CustomEvent<OperationSuccessNotification>

    expect(successEvent.detail).toMatchObject({
      message: 'Changes saved',
      variant: 'update',
    })

    window.removeEventListener(
      OPERATION_SUCCESS_EVENT,
      successListener,
    )
  })
})

describe('BoardList board deletion confirmation', () => {
  it('cancels board deletion without calling the API', async () => {
    const user = userEvent.setup()

    render(<BoardList currentUser={currentUser} />)

    await user.click(
      await screen.findByRole('button', {
        name: `Delete board ${board.name}`,
      }),
    )

    const dialog = screen.getByRole('alertdialog', {
      name: 'Delete board?',
    })

    expect(dialog).toHaveTextContent(board.name)
    expect(dialog).toHaveTextContent(
      'all of its columns and tasks will be permanently deleted',
    )
    expect(dialog).toHaveTextContent(
      'This action cannot be undone',
    )

    await user.click(
      screen.getByRole('button', {
        name: 'Cancel',
      }),
    )

    await waitFor(() =>
      expect(
        screen.queryByRole('alertdialog'),
      ).not.toBeInTheDocument(),
    )
    expect(mockedDeleteBoard).not.toHaveBeenCalled()
    expect(
      screen.getByRole('heading', {
        name: board.name,
      }),
    ).toBeInTheDocument()
  })

  it('confirms board deletion and removes the board', async () => {
    const user = userEvent.setup()
    const successListener = vi.fn()

    mockedDeleteBoard.mockResolvedValue()

    window.addEventListener(
      OPERATION_SUCCESS_EVENT,
      successListener,
    )

    render(<BoardList currentUser={currentUser} />)

    await user.click(
      await screen.findByRole('button', {
        name: `Delete board ${board.name}`,
      }),
    )

    await user.click(
      screen.getByRole('button', {
        name: 'Delete board',
      }),
    )

    await waitFor(() => {
      expect(mockedDeleteBoard).toHaveBeenCalledWith(
        board.id,
      )
    })

    await waitFor(() =>
      expect(
        screen.queryByRole('alertdialog'),
      ).not.toBeInTheDocument(),
    )
    expect(
      screen.queryByRole('heading', {
        name: board.name,
      }),
    ).not.toBeInTheDocument()
    expect(successListener).toHaveBeenCalledOnce()

    const successEvent =
      successListener.mock.calls[0][0] as CustomEvent<OperationSuccessNotification>

    expect(successEvent.detail).toMatchObject({
      message: 'Board deleted',
      variant: 'delete',
    })

    window.removeEventListener(
      OPERATION_SUCCESS_EVENT,
      successListener,
    )
  })

  it('keeps the dialog open when board deletion fails', async () => {
    const user = userEvent.setup()

    mockedDeleteBoard.mockRejectedValue(
      new Error('Board deletion failed'),
    )

    render(<BoardList currentUser={currentUser} />)

    await user.click(
      await screen.findByRole('button', {
        name: `Delete board ${board.name}`,
      }),
    )

    await user.click(
      screen.getByRole('button', {
        name: 'Delete board',
      }),
    )

    expect(
      await screen.findByRole('alert'),
    ).toHaveTextContent('Board deletion failed')
    expect(
      screen.getByRole('alertdialog', {
        name: 'Delete board?',
      }),
    ).toBeInTheDocument()
    expect(
      screen.getByRole('heading', {
        name: board.name,
      }),
    ).toBeInTheDocument()
  })
})

describe('BoardList hide board details', () => {
  it('closes the selected board from the same button', async () => {
    const user = userEvent.setup()
    const onSelectedBoardChange = vi.fn()

    render(
      <BoardList
        currentUser={currentUser}
        onSelectedBoardChange={onSelectedBoardChange}
      />,
    )

    await user.click(
      await screen.findByRole('button', {
        name: 'View board details',
      }),
    )

    expect(
      await screen.findByText(/Selected board details for/),
    ).toBeInTheDocument()

    const hideButton = screen.getByRole('button', {
      name: 'Hide board details',
    })

    expect(hideButton).toHaveAttribute('aria-expanded', 'true')

    await user.click(hideButton)

    await waitFor(() => {
      expect(
        screen.queryByText(/Selected board details for/),
      ).not.toBeInTheDocument()
    })

    expect(
      screen.getByRole('button', {
        name: 'View board details',
      }),
    ).toHaveAttribute('aria-expanded', 'false')

    expect(
      onSelectedBoardChange,
    ).toHaveBeenLastCalledWith(false)
  })
})
