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
  deleteTask,
  getColumnTasks,
  moveTask,
  updateTask,
} from '../../api/tasks'
import {
  OPERATION_SUCCESS_EVENT,
  type OperationSuccessNotification,
} from '../../api/operationSuccess'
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
  CreateTaskForm: ({
    columnId,
    nextPosition,
    onTaskCreated,
    onCancel,
  }: {
    columnId: number
    nextPosition: number
    onTaskCreated: (task: Task) => void
    onCancel: () => void
  }) => (
    <div>
      <span>Task creation form</span>
      <button onClick={onCancel} type="button">
        Cancel task creation
      </button>
      <button
        onClick={() =>
          onTaskCreated({
            id: 999,
            columnId,
            title: 'New mocked task',
            description: null,
            position: nextPosition,
            createdAt: '2026-07-16T00:00:00Z',
            updatedAt: '2026-07-16T00:00:00Z',
          })
        }
        type="button"
      >
        Complete task creation
      </button>
    </div>
  ),
}))

const mockedDeleteTask =
  vi.mocked(deleteTask)
const mockedGetColumnTasks =
  vi.mocked(getColumnTasks)
const mockedMoveTask =
  vi.mocked(moveTask)
const mockedUpdateTask =
  vi.mocked(updateTask)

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

const firstReorderTask: Task = {
  ...task,
  id: 100,
  title: 'First reorder task',
  position: 0,
}

const middleReorderTask: Task = {
  ...task,
  id: 101,
  title: 'Middle reorder task',
  position: 1,
}

const lastReorderTask: Task = {
  ...task,
  id: 102,
  title: 'Last reorder task',
  position: 2,
}

const reorderTasks = [
  firstReorderTask,
  middleReorderTask,
  lastReorderTask,
]

beforeEach(() => {
  vi.resetAllMocks()
  mockedMoveTask.mockResolvedValue({
    ...task,
    columnId: inProgressColumn.id,
  })
})

describe('ColumnTasks count reporting', () => {
  it('reports the loaded task count for its column', async () => {
    const onTaskCountChange = vi.fn()

    mockedGetColumnTasks.mockResolvedValue(
      reorderTasks,
    )

    render(
      <ColumnTasks
        allColumns={allColumns}
        column={toDoColumn}
        refreshKey={0}
        onActivityChanged={vi.fn()}
        onTaskMoved={vi.fn()}
        onTaskCountChange={
          onTaskCountChange
        }
      />,
    )

    await screen.findByText(
      firstReorderTask.title,
    )

    expect(
      onTaskCountChange,
    ).toHaveBeenCalledWith(
      toDoColumn.id,
      null,
    )

    await waitFor(() => {
      expect(
        onTaskCountChange,
      ).toHaveBeenLastCalledWith(
        toDoColumn.id,
        reorderTasks.length,
      )
    })
  })

  it('reports the refreshed task count after the refresh key changes', async () => {
    const onTaskCountChange = vi.fn()

    mockedGetColumnTasks
      .mockResolvedValueOnce([task])
      .mockResolvedValueOnce(reorderTasks)

    const { rerender } = render(
      <ColumnTasks
        allColumns={allColumns}
        column={toDoColumn}
        refreshKey={0}
        onActivityChanged={vi.fn()}
        onTaskMoved={vi.fn()}
        onTaskCountChange={
          onTaskCountChange
        }
      />,
    )

    await waitFor(() => {
      expect(
        onTaskCountChange,
      ).toHaveBeenLastCalledWith(
        toDoColumn.id,
        1,
      )
    })

    rerender(
      <ColumnTasks
        allColumns={allColumns}
        column={toDoColumn}
        refreshKey={1}
        onActivityChanged={vi.fn()}
        onTaskMoved={vi.fn()}
        onTaskCountChange={
          onTaskCountChange
        }
      />,
    )

    expect(
      onTaskCountChange,
    ).toHaveBeenLastCalledWith(
      toDoColumn.id,
      1,
    )

    await waitFor(() => {
      expect(
        onTaskCountChange,
      ).toHaveBeenLastCalledWith(
        toDoColumn.id,
        reorderTasks.length,
      )
    })

    expect(
      mockedGetColumnTasks,
    ).toHaveBeenCalledTimes(2)
  })
})

describe('ColumnTasks task creation disclosure', () => {
  it('keeps task creation closed until Add task is selected', async () => {
    const user = userEvent.setup()
    mockedGetColumnTasks.mockResolvedValueOnce([])

    render(
      <ColumnTasks
        allColumns={allColumns}
        column={toDoColumn}
        refreshKey={0}
        onActivityChanged={vi.fn()}
        onTaskMoved={vi.fn()}
      />,
    )

    const addTaskButton = await screen.findByRole('button', {
      name: 'Add task',
    })

    expect(
      screen.getByText('Task creation form'),
    ).not.toBeVisible()
    expect(
      screen.getByText(/Select Add task to create the first task/),
    ).toBeInTheDocument()

    await user.click(addTaskButton)

    expect(
      screen.getByText('Task creation form'),
    ).toBeInTheDocument()
    expect(
      screen.queryByRole('button', { name: 'Add task' }),
    ).not.toBeInTheDocument()
  })

  it('closes task creation on Cancel and restores Add task focus', async () => {
    const user = userEvent.setup()
    mockedGetColumnTasks.mockResolvedValueOnce([])

    render(
      <ColumnTasks
        allColumns={allColumns}
        column={toDoColumn}
        refreshKey={0}
        onActivityChanged={vi.fn()}
        onTaskMoved={vi.fn()}
      />,
    )

    await user.click(
      await screen.findByRole('button', { name: 'Add task' }),
    )
    await user.click(
      screen.getByRole('button', {
        name: 'Cancel task creation',
      }),
    )

    const restoredAddTaskButton = screen.getByRole('button', {
      name: 'Add task',
    })

    expect(
      screen.getByText('Task creation form'),
    ).not.toBeVisible()
    expect(restoredAddTaskButton).toHaveFocus()
  })

  it('closes after successful creation, restores focus, and adds the task', async () => {
    const user = userEvent.setup()
    const onActivityChanged = vi.fn()
    mockedGetColumnTasks.mockResolvedValueOnce([])

    render(
      <ColumnTasks
        allColumns={allColumns}
        column={toDoColumn}
        refreshKey={0}
        onActivityChanged={onActivityChanged}
        onTaskMoved={vi.fn()}
      />,
    )

    await user.click(
      await screen.findByRole('button', { name: 'Add task' }),
    )
    await user.click(
      screen.getByRole('button', {
        name: 'Complete task creation',
      }),
    )

    const restoredAddTaskButton = screen.getByRole('button', {
      name: 'Add task',
    })

    expect(
      screen.getByText('Task creation form'),
    ).not.toBeVisible()
    expect(
      screen.getByText('New mocked task'),
    ).toBeInTheDocument()
    expect(restoredAddTaskButton).toHaveFocus()
    expect(onActivityChanged).toHaveBeenCalledTimes(1)
  })
})

describe('ColumnTasks background refresh', () => {
  it('keeps successful task content visible while refreshed tasks are loading', async () => {
    let resolveRefresh:
      | ((tasks: Task[]) => void)
      | undefined

    mockedGetColumnTasks
      .mockResolvedValueOnce([task])
      .mockImplementationOnce(
        () =>
          new Promise<Task[]>((resolve) => {
            resolveRefresh = resolve
          }),
      )

    const { rerender } = render(
      <ColumnTasks
        allColumns={allColumns}
        column={toDoColumn}
        refreshKey={0}
        onActivityChanged={vi.fn()}
        onTaskMoved={vi.fn()}
      />,
    )

    expect(
      await screen.findByText(task.title),
    ).toBeInTheDocument()

    rerender(
      <ColumnTasks
        allColumns={allColumns}
        column={toDoColumn}
        refreshKey={1}
        onActivityChanged={vi.fn()}
        onTaskMoved={vi.fn()}
      />,
    )

    expect(
      screen.getByText(task.title),
    ).toBeInTheDocument()
    expect(
      screen.getByRole('button', { name: 'Add task' }),
    ).toBeInTheDocument()
    expect(
      screen.getByText('Task creation form'),
    ).not.toBeVisible()
    expect(
      screen.queryByText('Loading tasks...'),
    ).not.toBeInTheDocument()

    resolveRefresh?.(reorderTasks)

    expect(
      await screen.findByText(
        firstReorderTask.title,
      ),
    ).toBeInTheDocument()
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
    ).toHaveTextContent('Unable to move the task')
    expect(onTaskMoved).not.toHaveBeenCalled()
    expect(
      screen.queryByRole('status'),
    ).not.toBeInTheDocument()
  })
})


describe('ColumnTasks same-column ordering controls', () => {
  it('disables movement beyond the first and last task boundaries', async () => {
    mockedGetColumnTasks.mockResolvedValue(reorderTasks)

    render(
      <ColumnTasks
        allColumns={allColumns}
        column={toDoColumn}
        refreshKey={0}
        onActivityChanged={vi.fn()}
        onTaskMoved={vi.fn()}
      />,
    )

    expect(
      await screen.findByText(firstReorderTask.title),
    ).toBeInTheDocument()

    expect(
      screen.getByRole('button', {
        name: `Move task ${firstReorderTask.title} up`,
      }),
    ).toBeDisabled()

    expect(
      screen.getByRole('button', {
        name: `Move task ${firstReorderTask.title} down`,
      }),
    ).toBeEnabled()

    expect(
      screen.getByRole('button', {
        name: `Move task ${lastReorderTask.title} up`,
      }),
    ).toBeEnabled()

    expect(
      screen.getByRole('button', {
        name: `Move task ${lastReorderTask.title} down`,
      }),
    ).toBeDisabled()

    expect(mockedMoveTask).not.toHaveBeenCalled()
  })

  it('moves a task upward inside its current column', async () => {
    const user = userEvent.setup()
    const onTaskMoved = vi.fn()

    mockedGetColumnTasks.mockResolvedValue(reorderTasks)
    mockedMoveTask.mockResolvedValue({
      ...middleReorderTask,
      position: 0,
    })

    render(
      <ColumnTasks
        allColumns={allColumns}
        column={toDoColumn}
        refreshKey={0}
        onActivityChanged={vi.fn()}
        onTaskMoved={onTaskMoved}
      />,
    )

    await user.click(
      await screen.findByRole('button', {
        name: `Move task ${middleReorderTask.title} up`,
      }),
    )

    await waitFor(() => {
      expect(mockedMoveTask).toHaveBeenCalledWith(
        middleReorderTask.id,
        {
          targetColumnId: toDoColumn.id,
          newPosition: 0,
        },
      )
    })

    expect(onTaskMoved).toHaveBeenCalledOnce()
    expect(onTaskMoved).toHaveBeenCalledWith()
  })

  it('moves a task downward inside its current column', async () => {
    const user = userEvent.setup()
    const onTaskMoved = vi.fn()

    mockedGetColumnTasks.mockResolvedValue(reorderTasks)
    mockedMoveTask.mockResolvedValue({
      ...middleReorderTask,
      position: 2,
    })

    render(
      <ColumnTasks
        allColumns={allColumns}
        column={toDoColumn}
        refreshKey={0}
        onActivityChanged={vi.fn()}
        onTaskMoved={onTaskMoved}
      />,
    )

    await user.click(
      await screen.findByRole('button', {
        name: `Move task ${middleReorderTask.title} down`,
      }),
    )

    await waitFor(() => {
      expect(mockedMoveTask).toHaveBeenCalledWith(
        middleReorderTask.id,
        {
          targetColumnId: toDoColumn.id,
          newPosition: 2,
        },
      )
    })

    expect(onTaskMoved).toHaveBeenCalledOnce()
    expect(onTaskMoved).toHaveBeenCalledWith()
  })

  it('keeps same-column movement failures inline without reporting success', async () => {
    const user = userEvent.setup()
    const onTaskMoved = vi.fn()

    mockedGetColumnTasks.mockResolvedValue(reorderTasks)
    mockedMoveTask.mockRejectedValue(
      new Error('Unable to reorder the task.'),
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

    await user.click(
      await screen.findByRole('button', {
        name: `Move task ${middleReorderTask.title} up`,
      }),
    )

    expect(
      await screen.findByRole('alert'),
    ).toHaveTextContent('Unable to reorder the task')

    expect(onTaskMoved).not.toHaveBeenCalled()
  })
})

describe('ColumnTasks task editing', () => {
  it('blocks an unchanged task save without success or activity', async () => {
    const user = userEvent.setup()
    const onActivityChanged = vi.fn()
    const successListener = vi.fn()

    mockedGetColumnTasks.mockResolvedValue([task])

    window.addEventListener(
      OPERATION_SUCCESS_EVENT,
      successListener,
    )

    render(
      <ColumnTasks
        allColumns={allColumns}
        column={toDoColumn}
        refreshKey={0}
        onActivityChanged={onActivityChanged}
        onTaskMoved={vi.fn()}
      />,
    )

    expect(
      await screen.findByText(task.title),
    ).toBeInTheDocument()

    await user.click(
      screen.getByRole('button', {
        name: `Edit task ${task.title}`,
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
      'Change the task title or description before saving',
    )

    expect(
      screen.getByLabelText('Title'),
    ).toBeInTheDocument()
    expect(mockedUpdateTask).not.toHaveBeenCalled()
    expect(onActivityChanged).not.toHaveBeenCalled()
    expect(successListener).not.toHaveBeenCalled()

    window.removeEventListener(
      OPERATION_SUCCESS_EVENT,
      successListener,
    )
  })

  it('clears the unchanged-save warning when either field changes', async () => {
    const user = userEvent.setup()

    mockedGetColumnTasks.mockResolvedValue([task])

    render(
      <ColumnTasks
        allColumns={allColumns}
        column={toDoColumn}
        refreshKey={0}
        onActivityChanged={vi.fn()}
        onTaskMoved={vi.fn()}
      />,
    )

    await user.click(
      await screen.findByRole('button', {
        name: `Edit task ${task.title}`,
      }),
    )

    const titleInput =
      screen.getByLabelText('Title')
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
      'Change the task title or description before saving',
    )

    await user.type(
      descriptionInput,
      'New description',
    )

    expect(
      screen.queryByRole('alert'),
    ).not.toBeInTheDocument()

    await user.clear(descriptionInput)

    await user.click(
      screen.getByRole('button', {
        name: 'Save',
      }),
    )

    expect(
      screen.getByRole('alert'),
    ).toHaveTextContent(
      'Change the task title or description before saving',
    )

    await user.type(titleInput, ' updated')

    expect(
      screen.queryByRole('alert'),
    ).not.toBeInTheDocument()
    expect(mockedUpdateTask).not.toHaveBeenCalled()
  })

  it('submits a genuine task change and reports success', async () => {
    const user = userEvent.setup()
    const onActivityChanged = vi.fn()
    const successListener = vi.fn()

    const updatedTask: Task = {
      ...task,
      title: 'Updated regression task',
      updatedAt: '2026-07-18T01:00:00Z',
    }

    mockedGetColumnTasks.mockResolvedValue([task])
    mockedUpdateTask.mockResolvedValue(updatedTask)

    window.addEventListener(
      OPERATION_SUCCESS_EVENT,
      successListener,
    )

    render(
      <ColumnTasks
        allColumns={allColumns}
        column={toDoColumn}
        refreshKey={0}
        onActivityChanged={onActivityChanged}
        onTaskMoved={vi.fn()}
      />,
    )

    await user.click(
      await screen.findByRole('button', {
        name: `Edit task ${task.title}`,
      }),
    )

    const titleInput =
      screen.getByLabelText('Title')

    await user.clear(titleInput)
    await user.type(
      titleInput,
      'Updated regression task',
    )

    await user.click(
      screen.getByRole('button', {
        name: 'Save',
      }),
    )

    await waitFor(() => {
      expect(mockedUpdateTask).toHaveBeenCalledWith(
        task.id,
        {
          title: 'Updated regression task',
          description: null,
        },
      )
    })

    expect(onActivityChanged).toHaveBeenCalledOnce()
    expect(
      await screen.findByText('Updated regression task'),
    ).toBeInTheDocument()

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

describe('ColumnTasks task deletion confirmation', () => {
  it('cancels task deletion without calling the API', async () => {
    const user = userEvent.setup()

    mockedGetColumnTasks.mockResolvedValue([task])

    render(
      <ColumnTasks
        allColumns={allColumns}
        column={toDoColumn}
        refreshKey={0}
        onActivityChanged={vi.fn()}
        onTaskMoved={vi.fn()}
      />,
    )

    await user.click(
      await screen.findByRole('button', {
        name: `Delete task ${task.title}`,
      }),
    )

    const dialog = screen.getByRole('alertdialog', {
      name: 'Delete task?',
    })

    expect(dialog).toHaveTextContent(task.title)
    expect(dialog).toHaveTextContent(
      'will be permanently deleted',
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
    expect(mockedDeleteTask).not.toHaveBeenCalled()
    expect(
      screen.getByText(task.title),
    ).toBeInTheDocument()
  })

  it('confirms task deletion and removes the task', async () => {
    const user = userEvent.setup()
    const onActivityChanged = vi.fn()
    const successListener = vi.fn()

    mockedGetColumnTasks.mockResolvedValue([task])
    mockedDeleteTask.mockResolvedValue()

    window.addEventListener(
      OPERATION_SUCCESS_EVENT,
      successListener,
    )

    render(
      <ColumnTasks
        allColumns={allColumns}
        column={toDoColumn}
        refreshKey={0}
        onActivityChanged={onActivityChanged}
        onTaskMoved={vi.fn()}
      />,
    )

    await user.click(
      await screen.findByRole('button', {
        name: `Delete task ${task.title}`,
      }),
    )

    await user.click(
      screen.getByRole('button', {
        name: 'Delete task',
      }),
    )

    await waitFor(() => {
      expect(mockedDeleteTask).toHaveBeenCalledWith(
        task.id,
      )
    })

    await waitFor(() =>
      expect(
        screen.queryByRole('alertdialog'),
      ).not.toBeInTheDocument(),
    )
    expect(
      screen.queryByText(task.title),
    ).not.toBeInTheDocument()
    expect(onActivityChanged).toHaveBeenCalledOnce()
    expect(successListener).toHaveBeenCalledOnce()

    const successEvent =
      successListener.mock.calls[0][0] as CustomEvent<OperationSuccessNotification>

    expect(successEvent.detail).toMatchObject({
      message: 'Task deleted',
      variant: 'delete',
    })

    window.removeEventListener(
      OPERATION_SUCCESS_EVENT,
      successListener,
    )
  })

  it('keeps the dialog open when task deletion fails', async () => {
    const user = userEvent.setup()

    mockedGetColumnTasks.mockResolvedValue([task])
    mockedDeleteTask.mockRejectedValue(
      new Error('Task deletion failed'),
    )

    render(
      <ColumnTasks
        allColumns={allColumns}
        column={toDoColumn}
        refreshKey={0}
        onActivityChanged={vi.fn()}
        onTaskMoved={vi.fn()}
      />,
    )

    await user.click(
      await screen.findByRole('button', {
        name: `Delete task ${task.title}`,
      }),
    )

    await user.click(
      screen.getByRole('button', {
        name: 'Delete task',
      }),
    )

    expect(
      await screen.findByRole('alert'),
    ).toHaveTextContent('Task deletion failed')
    expect(
      screen.getByRole('alertdialog', {
        name: 'Delete task?',
      }),
    ).toBeInTheDocument()
    expect(
      screen.getByRole('heading', {
        name: task.title,
      }),
    ).toBeInTheDocument()
  })
})
