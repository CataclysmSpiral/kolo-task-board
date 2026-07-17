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

beforeEach(() => {
  vi.resetAllMocks()
  mockedGetBoards.mockResolvedValue([board])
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
        name: 'Edit',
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
        name: 'Edit',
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
        name: 'Edit',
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
