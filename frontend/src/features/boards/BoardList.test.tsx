import {
  render,
  screen,
  waitFor,
} from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import {
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from 'vitest'
import {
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
  CreateBoardForm: () => <div>Board creation form</div>,
}))

vi.mock('./BoardDetail', () => ({
  BoardDetail: () => <div>Selected board details</div>,
}))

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
  mockedGetBoards.mockResolvedValue([board])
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
        'Create your first board using the setup form above',
      ),
    ).toBeInTheDocument()
    expect(
      screen.queryByText(/backend API/i),
    ).not.toBeInTheDocument()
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
      screen.getByText('Selected board details'),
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
      screen.getByLabelText('Board name'),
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
      screen.getByLabelText('Board name')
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
      screen.getByLabelText('Board name')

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
      screen.queryByLabelText('Board name'),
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
