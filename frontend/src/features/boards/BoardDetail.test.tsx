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
  deleteBoardColumn,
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
  BoardMembersPanel: ({
    profileRefreshKey,
  }: {
    profileRefreshKey?: number
  }) => (
    <div>
      Board members refresh key {profileRefreshKey ?? 0}
    </div>
  ),
}))

vi.mock('./CreateColumnForm', () => ({
  CreateColumnForm: () => <div>Column creation form</div>,
}))

vi.mock('./ColumnTasks', () => ({
  ColumnTasks: ({
    column,
    onTaskCountChange,
  }: {
    column: BoardColumn
    onTaskCountChange?: (
      columnId: number,
      taskCount: number | null,
    ) => void
  }) => (
    <div>
      <span>Column tasks for {column.name}</span>
      <button
        type="button"
        onClick={() =>
          onTaskCountChange?.(
            column.id,
            column.id === 30 ? 3 : 2,
          )
        }
      >
        Report task count for {column.name}
      </button>

      <button
        type="button"
        onClick={() =>
          onTaskCountChange?.(
            column.id,
            null,
          )
        }
      >
        Invalidate task count for {column.name}
      </button>
    </div>
  ),
}))

vi.mock('./ActivityFeed', () => ({
  ActivityFeed: ({
    refreshKey,
    onRealtimeActivity,
  }: {
    refreshKey: number
    onRealtimeActivity?: (
      event: {
        eventType: string
      },
    ) => void
  }) => (
    <div>
      <span>Activity feed</span>
      <span>
        Activity refresh key {refreshKey}
      </span>
      <button
        type="button"
        onClick={() =>
          onRealtimeActivity?.({
            eventType: 'COLUMN_UPDATED',
          })
        }
      >
        Receive realtime column update
      </button>
    </div>
  ),
}))

const mockedDeleteBoardColumn =
  vi.mocked(deleteBoardColumn)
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

const secondColumn: BoardColumn = {
  ...column,
  id: 31,
  name: 'Done',
  position: 3,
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

describe('BoardDetail profile refresh routing', () => {
  it('passes the profile refresh key to membership and activity', async () => {
    render(
      <BoardDetail
        board={board}
        isOwner
        profileRefreshKey={7}
      />,
    )

    expect(
      screen.getByText(
        'Board members refresh key 7',
      ),
    ).toBeInTheDocument()
    expect(
      screen.getByText(
        'Activity refresh key 7',
      ),
    ).toBeInTheDocument()

    expect(
      await screen.findByRole('heading', {
        name: column.name,
      }),
    ).toBeInTheDocument()
  })
})

describe('BoardDetail background column refresh', () => {
  it('keeps the successful column grid visible while refreshed columns are loading', async () => {
    const user = userEvent.setup()
    let resolveRefresh:
      | ((columns: BoardColumn[]) => void)
      | undefined

    mockedGetBoardColumns
      .mockResolvedValueOnce([column])
      .mockImplementationOnce(
        () =>
          new Promise<BoardColumn[]>(
            (resolve) => {
              resolveRefresh = resolve
            },
          ),
      )

    render(
      <BoardDetail
        board={board}
        isOwner
      />,
    )

    expect(
      await screen.findByRole('heading', {
        name: column.name,
      }),
    ).toBeInTheDocument()
    expect(
      screen.getByText(
        `Column tasks for ${column.name}`,
      ),
    ).toBeInTheDocument()

    await user.click(
      screen.getByRole('button', {
        name: 'Receive realtime column update',
      }),
    )

    expect(
      screen.getByRole('heading', {
        name: column.name,
      }),
    ).toBeInTheDocument()
    expect(
      screen.getByText(
        `Column tasks for ${column.name}`,
      ),
    ).toBeInTheDocument()
    expect(
      screen.queryByText(
        'Loading columns for this board...',
      ),
    ).not.toBeInTheDocument()

    resolveRefresh?.([
      {
        ...column,
        name: 'Ready for review',
      },
    ])

    expect(
      await screen.findByRole('heading', {
        name: 'Ready for review',
      }),
    ).toBeInTheDocument()
  })
})

describe('BoardDetail selected-board statistics', () => {
  it('shows the column count and waits for every task count before showing the total', async () => {
    const user = userEvent.setup()

    mockedGetBoardColumns.mockResolvedValue([
      column,
      secondColumn,
    ])

    render(
      <BoardDetail
        board={board}
        isOwner
      />,
    )

    const statistics =
      await screen.findByRole('group', {
        name: 'Selected board statistics',
      })

    expect(statistics).toHaveTextContent(
      'Columns2',
    )
    expect(statistics).not.toHaveTextContent(
      'Tasks',
    )

    await user.click(
      screen.getByRole('button', {
        name: `Report task count for ${column.name}`,
      }),
    )

    expect(statistics).not.toHaveTextContent(
      'Tasks',
    )

    await user.click(
      screen.getByRole('button', {
        name: `Report task count for ${secondColumn.name}`,
      }),
    )

    expect(statistics).toHaveTextContent(
      'Tasks5',
    )

    await user.click(
      screen.getByRole('button', {
        name: `Invalidate task count for ${column.name}`,
      }),
    )

    expect(statistics).not.toHaveTextContent(
      'Tasks',
    )

    await user.click(
      screen.getByRole('button', {
        name: `Report task count for ${column.name}`,
      }),
    )

    expect(statistics).toHaveTextContent(
      'Tasks5',
    )
  })

  it('shows truthful zero column and task counts for an empty board', async () => {
    mockedGetBoardColumns.mockResolvedValue([])

    render(
      <BoardDetail
        board={board}
        isOwner
      />,
    )

    const statistics =
      await screen.findByRole('group', {
        name: 'Selected board statistics',
      })

    expect(statistics).toHaveTextContent(
      'Columns0',
    )
    expect(statistics).toHaveTextContent(
      'Tasks0',
    )
  })
})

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

describe('BoardDetail column deletion confirmation', () => {
  it('cancels column deletion without calling the API', async () => {
    const user = userEvent.setup()

    render(
      <BoardDetail
        board={board}
        isOwner
      />,
    )

    await user.click(
      await screen.findByRole('button', {
        name: `Delete column ${column.name}`,
      }),
    )

    const dialog = screen.getByRole('alertdialog', {
      name: 'Delete column?',
    })

    expect(dialog).toHaveTextContent(column.name)
    expect(dialog).toHaveTextContent(
      'every task inside it will be permanently deleted',
    )
    expect(dialog).toHaveTextContent(
      'This action cannot be undone',
    )

    await user.click(
      screen.getByRole('button', {
        name: 'Cancel',
      }),
    )

    expect(
      screen.queryByRole('alertdialog'),
    ).not.toBeInTheDocument()
    expect(
      mockedDeleteBoardColumn,
    ).not.toHaveBeenCalled()
    expect(
      screen.getByRole('heading', {
        name: column.name,
      }),
    ).toBeInTheDocument()
  })

  it('confirms column deletion and removes the column', async () => {
    const user = userEvent.setup()
    const successListener = vi.fn()

    mockedDeleteBoardColumn.mockResolvedValue()

    window.addEventListener(
      OPERATION_SUCCESS_EVENT,
      successListener,
    )

    render(
      <BoardDetail
        board={board}
        isOwner
      />,
    )

    await user.click(
      await screen.findByRole('button', {
        name: `Delete column ${column.name}`,
      }),
    )

    await user.click(
      screen.getByRole('button', {
        name: 'Delete column',
      }),
    )

    await waitFor(() => {
      expect(
        mockedDeleteBoardColumn,
      ).toHaveBeenCalledWith(column.id)
    })

    expect(
      screen.queryByRole('alertdialog'),
    ).not.toBeInTheDocument()
    expect(
      screen.queryByRole('heading', {
        name: column.name,
      }),
    ).not.toBeInTheDocument()
    expect(successListener).toHaveBeenCalledOnce()
    expect(
      getSuccessNotification(successListener),
    ).toMatchObject({
      message: 'Column deleted',
      variant: 'delete',
    })

    window.removeEventListener(
      OPERATION_SUCCESS_EVENT,
      successListener,
    )
  })

  it('keeps the dialog open when column deletion fails', async () => {
    const user = userEvent.setup()

    mockedDeleteBoardColumn.mockRejectedValue(
      new Error('Column deletion failed'),
    )

    render(
      <BoardDetail
        board={board}
        isOwner
      />,
    )

    await user.click(
      await screen.findByRole('button', {
        name: `Delete column ${column.name}`,
      }),
    )

    await user.click(
      screen.getByRole('button', {
        name: 'Delete column',
      }),
    )

    expect(
      await screen.findByRole('alert'),
    ).toHaveTextContent('Column deletion failed')
    expect(
      screen.getByRole('alertdialog', {
        name: 'Delete column?',
      }),
    ).toBeInTheDocument()
    expect(
      screen.getByRole('heading', {
        name: column.name,
      }),
    ).toBeInTheDocument()
  })
})
