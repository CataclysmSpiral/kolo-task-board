import {
  fireEvent,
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
  getColumnTasks,
  moveTask,
} from '../../api/tasks'
import { ColumnTasks } from './ColumnTasks'
import type { BoardColumn } from '../../types/column'
import type { Task } from '../../types/task'

vi.mock('../../api/tasks', () => ({
  deleteTask: vi.fn(),
  getColumnTasks: vi.fn(),
  moveTask: vi.fn(),
  updateTask: vi.fn(),
}))

vi.mock('./CreateTaskForm', () => ({
  CreateTaskForm: () => <div>Task creation form</div>,
}))

const mockedGetColumnTasks =
  vi.mocked(getColumnTasks)
const mockedMoveTask =
  vi.mocked(moveTask)

const toDoColumn: BoardColumn = {
  id: 1,
  boardId: 10,
  name: 'To Do',
  position: 0,
  createdAt: '2026-07-16T00:00:00Z',
  updatedAt: '2026-07-16T00:00:00Z',
}

const inProgressColumn: BoardColumn = {
  id: 2,
  boardId: 10,
  name: 'In Progress',
  position: 1,
  createdAt: '2026-07-16T00:00:00Z',
  updatedAt: '2026-07-16T00:00:00Z',
}

const task: Task = {
  id: 100,
  columnId: toDoColumn.id,
  title: 'Movement regression task',
  description: null,
  position: 0,
  createdAt: '2026-07-16T00:00:00Z',
  updatedAt: '2026-07-16T00:00:00Z',
}

const allColumns = [
  toDoColumn,
  inProgressColumn,
]

beforeEach(() => {
  vi.resetAllMocks()
  mockedMoveTask.mockResolvedValue({
    ...task,
    columnId: inProgressColumn.id,
  })
})

describe('ColumnTasks movement routing', () => {
  it('routes dropdown movement through the destination callback', async () => {
    const user = userEvent.setup()
    const onTaskMoved = vi.fn()

    mockedGetColumnTasks
      .mockResolvedValueOnce([task])
      .mockResolvedValueOnce([])

    render(
      <ColumnTasks
        allColumns={allColumns}
        column={toDoColumn}
        refreshKey={0}
        onActivityChanged={vi.fn()}
        onTaskMoved={onTaskMoved}
      />,
    )

    expect(
      await screen.findByText(task.title),
    ).toBeInTheDocument()

    await user.selectOptions(
      screen.getByLabelText('Move to'),
      String(inProgressColumn.id),
    )

    await waitFor(() => {
      expect(mockedMoveTask).toHaveBeenCalledWith(
        task.id,
        {
          targetColumnId: inProgressColumn.id,
          newPosition: 0,
        },
      )
    })

    expect(onTaskMoved).toHaveBeenCalledOnce()
    expect(onTaskMoved).toHaveBeenCalledWith(
      inProgressColumn,
    )
  })

  it('routes drag-and-drop movement through the same destination callback', async () => {
    const onTaskMoved = vi.fn()

    mockedGetColumnTasks
      .mockResolvedValueOnce([])
      .mockResolvedValueOnce([])

    const { container } = render(
      <ColumnTasks
        allColumns={allColumns}
        column={inProgressColumn}
        refreshKey={0}
        onActivityChanged={vi.fn()}
        onTaskMoved={onTaskMoved}
      />,
    )

    await screen.findByText(
      /No tasks in this column yet/,
    )

    const dropZone = container.querySelector(
      '.task-drop-zone',
    )

    expect(dropZone).toBeInTheDocument()

    const transferredValues = new Map([
      ['application/x-task-id', String(task.id)],
      [
        'application/x-source-column-id',
        String(toDoColumn.id),
      ],
    ])

    fireEvent.drop(dropZone!, {
      dataTransfer: {
        getData: (key: string) =>
          transferredValues.get(key) ?? '',
      },
    })

    await waitFor(() => {
      expect(mockedMoveTask).toHaveBeenCalledWith(
        task.id,
        {
          targetColumnId: inProgressColumn.id,
          newPosition: 0,
        },
      )
    })

    expect(onTaskMoved).toHaveBeenCalledOnce()
    expect(onTaskMoved).toHaveBeenCalledWith(
      inProgressColumn,
    )
  })

  it('keeps movement failures inline and does not report success', async () => {
    const user = userEvent.setup()
    const onTaskMoved = vi.fn()

    mockedGetColumnTasks
      .mockResolvedValueOnce([task])
      .mockResolvedValueOnce([])
    mockedMoveTask.mockRejectedValue(
      new Error('Unable to move the task.'),
    )

    render(
      <ColumnTasks
        allColumns={allColumns}
        column={toDoColumn}
        refreshKey={0}
        onActivityChanged={vi.fn()}
        onTaskMoved={onTaskMoved}
      />,
    )

    expect(
      await screen.findByText(task.title),
    ).toBeInTheDocument()

    await user.selectOptions(
      screen.getByLabelText('Move to'),
      String(inProgressColumn.id),
    )

    expect(
      await screen.findByRole('alert'),
    ).toHaveTextContent('Unable to move the task.')
    expect(onTaskMoved).not.toHaveBeenCalled()
    expect(
      screen.queryByRole('status'),
    ).not.toBeInTheDocument()
  })
})
