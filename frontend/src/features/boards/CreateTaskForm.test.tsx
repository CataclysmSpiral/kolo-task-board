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
import { createTask } from '../../api/tasks'
import { CreateTaskForm } from './CreateTaskForm'
import type { Task } from '../../types/task'

vi.mock('../../api/tasks', () => ({
  createTask: vi.fn(),
}))

const mockedCreateTask = vi.mocked(createTask)

const createdTask: Task = {
  id: 101,
  columnId: 12,
  title: 'Build task form',
  description: 'Add polished task creation controls',
  position: 4,
  createdAt: '2026-07-18T00:00:00Z',
  updatedAt: '2026-07-18T00:00:00Z',
}

beforeEach(() => {
  mockedCreateTask.mockReset()
})

describe('CreateTaskForm', () => {
  it('focuses the task title when mounted', () => {
    render(
      <CreateTaskForm
        columnId={7}
        nextPosition={0}
        onTaskCreated={() => undefined}
        onCancel={() => undefined}
      />,
    )

    expect(
      screen.getByRole('textbox', { name: 'Task title' }),
    ).toHaveFocus()
  })

  it('calls onCancel when Cancel is selected', async () => {
    const user = userEvent.setup()
    const onCancel = vi.fn()

    render(
      <CreateTaskForm
        columnId={7}
        nextPosition={0}
        onTaskCreated={() => undefined}
        onCancel={onCancel}
      />,
    )

    await user.click(
      screen.getByRole('button', { name: 'Cancel' }),
    )

    expect(onCancel).toHaveBeenCalledTimes(1)
  })

  it('renders without an initial validation error', () => {
    render(
      <CreateTaskForm
        columnId={12}
        nextPosition={4}
        onTaskCreated={() => undefined}
      onCancel={() => undefined}
      />,
    )

    expect(
      screen.getByRole('heading', {
        name: 'Add task',
      }),
    ).toBeInTheDocument()

    expect(
      screen.queryByRole('alert'),
    ).not.toBeInTheDocument()

    const submitButton = screen.getByRole('button', {
      name: 'Create task',
    })

    expect(submitButton).toBeEnabled()
    expect(
      submitButton.querySelector('svg'),
    ).toHaveAttribute('aria-hidden', 'true')
  })

  it('shows the required-title error only after an empty submission', async () => {
    const user = userEvent.setup()

    render(
      <CreateTaskForm
        columnId={12}
        nextPosition={4}
        onTaskCreated={() => undefined}
      onCancel={() => undefined}
      />,
    )

    expect(
      screen.queryByText('Task title is required'),
    ).not.toBeInTheDocument()

    await user.click(
      screen.getByRole('button', {
        name: 'Create task',
      }),
    )

    expect(
      screen.getByRole('alert'),
    ).toHaveTextContent('Task title is required')

    expect(mockedCreateTask).not.toHaveBeenCalled()
  })

  it('clears an existing error when either field is edited', async () => {
    const user = userEvent.setup()

    render(
      <CreateTaskForm
        columnId={12}
        nextPosition={4}
        onTaskCreated={() => undefined}
      onCancel={() => undefined}
      />,
    )

    await user.click(
      screen.getByRole('button', {
        name: 'Create task',
      }),
    )

    expect(
      screen.getByRole('alert'),
    ).toHaveTextContent('Task title is required')

    await user.type(
      screen.getByLabelText('Description'),
      'Task details',
    )

    expect(
      screen.queryByRole('alert'),
    ).not.toBeInTheDocument()

    await user.click(
      screen.getByRole('button', {
        name: 'Create task',
      }),
    )

    expect(
      screen.getByRole('alert'),
    ).toHaveTextContent('Task title is required')

    await user.type(
      screen.getByLabelText('Task title'),
      'B',
    )

    expect(
      screen.queryByRole('alert'),
    ).not.toBeInTheDocument()
  })

  it('submits trimmed values and resets the form after success', async () => {
    const user = userEvent.setup()
    const onTaskCreated = vi.fn()

    mockedCreateTask.mockResolvedValue(createdTask)

    render(
      <CreateTaskForm
        columnId={12}
        nextPosition={4}
        onTaskCreated={onTaskCreated}
      onCancel={() => undefined}
      />,
    )

    const titleInput =
      screen.getByLabelText('Task title')
    const descriptionInput =
      screen.getByLabelText('Description')

    await user.type(
      titleInput,
      '  Build task form  ',
    )
    await user.type(
      descriptionInput,
      '  Add polished task creation controls  ',
    )

    await user.click(
      screen.getByRole('button', {
        name: 'Create task',
      }),
    )

    await waitFor(() => {
      expect(mockedCreateTask).toHaveBeenCalledWith(
        12,
        {
          title: 'Build task form',
          description:
            'Add polished task creation controls',
          position: 4,
        },
      )
    })

    expect(onTaskCreated).toHaveBeenCalledWith(
      createdTask,
    )
    expect(titleInput).toHaveValue('')
    expect(descriptionInput).toHaveValue('')
    expect(
      screen.queryByRole('alert'),
    ).not.toBeInTheDocument()
  })

  it('disables submission while task creation is pending', async () => {
    const user = userEvent.setup()
    let resolveCreation:
      | ((task: Task) => void)
      | undefined

    mockedCreateTask.mockImplementation(
      () =>
        new Promise<Task>((resolve) => {
          resolveCreation = resolve
        }),
    )

    render(
      <CreateTaskForm
        columnId={12}
        nextPosition={4}
        onTaskCreated={() => undefined}
      onCancel={() => undefined}
      />,
    )

    await user.type(
      screen.getByLabelText('Task title'),
      'Pending task',
    )

    await user.click(
      screen.getByRole('button', {
        name: 'Create task',
      }),
    )

    const submittingButton =
      await screen.findByRole('button', {
        name: 'Creating task...',
      })

    expect(submittingButton).toBeDisabled()
    expect(
      screen.getByRole('button', { name: 'Cancel' }),
    ).toBeDisabled()
    expect(submittingButton.querySelector('svg')).toBeNull()

    resolveCreation?.({
      ...createdTask,
      title: 'Pending task',
    })

    await waitFor(() => {
      expect(
        screen.getByRole('button', {
          name: 'Create task',
        }),
      ).toBeEnabled()
    })
  })
})
