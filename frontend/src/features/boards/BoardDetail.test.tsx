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
  getBoardColumns,
  updateBoardColumn,
} from '../../api/columns'
import {
  OPERATION_SUCCESS_EVENT,
  type OperationSuccessNotification,
} from '../../api/operationSuccess'
import { BoardDetail } from './BoardDetail'
import type { Board } from '../../types/board'
import type { BoardColumn } from '../../types/column'

vi.mock('../../api/columns', () => ({
  deleteBoardColumn: vi.fn(),
  getBoardColumns: vi.fn(),
  updateBoardColumn: vi.fn(),
}))

vi.mock('./BoardMembersPanel', () => ({
  BoardMembersPanel: () => <div>Board members</div>,
}))

vi.mock('./CreateColumnForm', () => ({
  CreateColumnForm: () => <div>Column creation form</div>,
}))

vi.mock('./ColumnTasks', () => ({
  ColumnTasks: () => <div>Column tasks</div>,
}))

vi.mock('./ActivityFeed', () => ({
  ActivityFeed: () => <div>Activity feed</div>,
}))

const mockedGetBoardColumns =
  vi.mocked(getBoardColumns)
const mockedUpdateBoardColumn =
  vi.mocked(updateBoardColumn)

const board: Board = {
  id: 10,
  ownerId: 20,
  ownerDisplayName: 'Board Owner',
  name: 'Engineering Board',
  description: 'Coordinate engineering work',
  createdAt: '2026-07-16T00:00:00Z',
  updatedAt: '2026-07-16T00:00:00Z',
}

const column: BoardColumn = {
  id: 30,
  boardId: board.id,
  name: 'Review',
  position: 2,
  createdAt: '2026-07-16T00:00:00Z',
  updatedAt: '2026-07-16T00:00:00Z',
}

beforeEach(() => {
  vi.resetAllMocks()
  mockedGetBoardColumns.mockResolvedValue([column])
})

async function openColumnEditor() {
  const user = userEvent.setup()

  render(
    <BoardDetail
      board={board}
      isOwner
    />,
  )

  await user.click(
    await screen.findByRole('button', {
      name: `Edit column ${column.name}`,
    }),
  )

  return user
}

function getSuccessNotification(
  successListener: ReturnType<typeof vi.fn>,
): OperationSuccessNotification {
  const successEvent =
    successListener.mock.calls[0][0] as CustomEvent<OperationSuccessNotification>

  return successEvent.detail
}

describe('BoardDetail column editing', () => {
  it('blocks an unchanged column save without reporting success', async () => {
    const successListener = vi.fn()

    window.addEventListener(
      OPERATION_SUCCESS_EVENT,
      successListener,
    )

    const user = await openColumnEditor()

    await user.click(
      screen.getByRole('button', {
        name: 'Save',
      }),
    )

    expect(
      screen.getByRole('alert'),
    ).toHaveTextContent(
      'Change the column name or position before saving',
    )

    expect(
      screen.getByLabelText('Column name'),
    ).toBeInTheDocument()
    expect(mockedUpdateBoardColumn).not.toHaveBeenCalled()
    expect(successListener).not.toHaveBeenCalled()

    window.removeEventListener(
      OPERATION_SUCCESS_EVENT,
      successListener,
    )
  })

  it('clears the unchanged-save warning when either field changes', async () => {
    const user = await openColumnEditor()
    const nameInput =
      screen.getByLabelText('Column name')
    const positionInput =
      screen.getByLabelText('Position')

    await user.click(
      screen.getByRole('button', {
        name: 'Save',
      }),
    )

    expect(
      screen.getByRole('alert'),
    ).toHaveTextContent(
      'Change the column name or position before saving',
    )

    await user.type(nameInput, ' updated')

    expect(
      screen.queryByRole('alert'),
    ).not.toBeInTheDocument()

    await user.clear(nameInput)
    await user.type(nameInput, column.name)

    await user.click(
      screen.getByRole('button', {
        name: 'Save',
      }),
    )

    expect(
      screen.getByRole('alert'),
    ).toHaveTextContent(
      'Change the column name or position before saving',
    )

    await user.clear(positionInput)
    await user.type(positionInput, '3')

    expect(
      screen.queryByRole('alert'),
    ).not.toBeInTheDocument()
    expect(mockedUpdateBoardColumn).not.toHaveBeenCalled()
  })

  it('submits a name-only change with update feedback', async () => {
    const successListener = vi.fn()
    const renamedColumn: BoardColumn = {
      ...column,
      name: 'Ready for review',
      updatedAt: '2026-07-18T01:00:00Z',
    }

    mockedUpdateBoardColumn.mockResolvedValue(
      renamedColumn,
    )

    window.addEventListener(
      OPERATION_SUCCESS_EVENT,
      successListener,
    )

    const user = await openColumnEditor()
    const nameInput =
      screen.getByLabelText('Column name')

    await user.clear(nameInput)
    await user.type(nameInput, 'Ready for review')

    await user.click(
      screen.getByRole('button', {
        name: 'Save',
      }),
    )

    await waitFor(() => {
      expect(
        mockedUpdateBoardColumn,
      ).toHaveBeenCalledWith(
        column.id,
        {
          name: 'Ready for review',
          position: column.position,
        },
      )
    })

    expect(successListener).toHaveBeenCalledOnce()
    expect(
      getSuccessNotification(successListener),
    ).toMatchObject({
      message: 'Column renamed to “Ready for review”',
      variant: 'update',
    })

    window.removeEventListener(
      OPERATION_SUCCESS_EVENT,
      successListener,
    )
  })

  it('submits a position-only change with move feedback', async () => {
    const successListener = vi.fn()
    const movedColumn: BoardColumn = {
      ...column,
      position: 4,
      updatedAt: '2026-07-18T01:00:00Z',
    }

    mockedUpdateBoardColumn.mockResolvedValue(
      movedColumn,
    )

    window.addEventListener(
      OPERATION_SUCCESS_EVENT,
      successListener,
    )

    const user = await openColumnEditor()
    const positionInput =
      screen.getByLabelText('Position')

    await user.clear(positionInput)
    await user.type(positionInput, '4')

    await user.click(
      screen.getByRole('button', {
        name: 'Save',
      }),
    )

    await waitFor(() => {
      expect(
        mockedUpdateBoardColumn,
      ).toHaveBeenCalledWith(
        column.id,
        {
          name: column.name,
          position: 4,
        },
      )
    })

    expect(successListener).toHaveBeenCalledOnce()
    expect(
      getSuccessNotification(successListener),
    ).toMatchObject({
      message: 'Column moved to position 4',
      variant: 'move',
    })

    window.removeEventListener(
      OPERATION_SUCCESS_EVENT,
      successListener,
    )
  })

  it('submits combined changes with update feedback', async () => {
    const successListener = vi.fn()
    const updatedColumn: BoardColumn = {
      ...column,
      name: 'Ready',
      position: 5,
      updatedAt: '2026-07-18T01:00:00Z',
    }

    mockedUpdateBoardColumn.mockResolvedValue(
      updatedColumn,
    )

    window.addEventListener(
      OPERATION_SUCCESS_EVENT,
      successListener,
    )

    const user = await openColumnEditor()
    const nameInput =
      screen.getByLabelText('Column name')
    const positionInput =
      screen.getByLabelText('Position')

    await user.clear(nameInput)
    await user.type(nameInput, 'Ready')
    await user.clear(positionInput)
    await user.type(positionInput, '5')

    await user.click(
      screen.getByRole('button', {
        name: 'Save',
      }),
    )

    await waitFor(() => {
      expect(
        mockedUpdateBoardColumn,
      ).toHaveBeenCalledWith(
        column.id,
        {
          name: 'Ready',
          position: 5,
        },
      )
    })

    expect(successListener).toHaveBeenCalledOnce()
    expect(
      getSuccessNotification(successListener),
    ).toMatchObject({
      message:
        'Column renamed to “Ready” and moved from position 2 to 5',
      variant: 'update',
    })

    window.removeEventListener(
      OPERATION_SUCCESS_EVENT,
      successListener,
    )
  })
})
