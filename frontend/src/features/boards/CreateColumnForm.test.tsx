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
import { createBoardColumn } from '../../api/columns'
import type { BoardColumn } from '../../types/column'
import { CreateColumnForm } from './CreateColumnForm'

vi.mock('../../api/columns', () => ({
  createBoardColumn: vi.fn(),
}))

const mockedCreateBoardColumn =
  vi.mocked(createBoardColumn)

const createdColumn: BoardColumn = {
  id: 30,
  boardId: 10,
  name: 'Review',
  position: 2,
  createdAt: '2026-07-19T00:00:00Z',
  updatedAt: '2026-07-19T00:00:00Z',
}

beforeEach(() => {
  vi.resetAllMocks()
})

describe('CreateColumnForm', () => {
  it('renders the modern workflow copy and creation controls', () => {
    render(
      <CreateColumnForm
        boardId={10}
        nextPosition={2}
        onColumnCreated={() => undefined}
        onCancel={vi.fn()}
      />,
    )

    expect(
      screen.getByText('Board workflow'),
    ).toBeInTheDocument()
    expect(
      screen.getByRole('heading', {
        name: 'Add new column',
      }),
    ).toBeInTheDocument()
    expect(
      screen.getByText(
        'Create a new stage for your board workflow',
      ),
    ).toBeInTheDocument()
    expect(
      screen.getByLabelText('Column name'),
    ).toHaveAttribute('placeholder', 'e.g. Review')
    expect(
      screen.getByRole('button', {
        name: 'Create column',
      }),
    ).toBeEnabled()
  })

  it('focuses the column-name field when mounted', () => {
    render(
      <CreateColumnForm
        boardId={10}
        nextPosition={2}
        onColumnCreated={vi.fn()}
        onCancel={vi.fn()}
      />,
    )

    expect(
      screen.getByLabelText('Column name'),
    ).toHaveFocus()
  })

  it('cancels without creating a column', async () => {
    const user = userEvent.setup()
    const onCancel = vi.fn()

    render(
      <CreateColumnForm
        boardId={10}
        nextPosition={2}
        onColumnCreated={vi.fn()}
        onCancel={onCancel}
      />,
    )

    await user.click(
      screen.getByRole('button', {
        name: 'Cancel',
      }),
    )

    expect(onCancel).toHaveBeenCalledOnce()
    expect(
      mockedCreateBoardColumn,
    ).not.toHaveBeenCalled()
  })

  it('shows the required-name error after an empty submission', async () => {
    render(
      <CreateColumnForm
        boardId={10}
        nextPosition={2}
        onColumnCreated={() => undefined}
        onCancel={vi.fn()}
      />,
    )

    fireEvent.submit(
      screen.getByRole('button', {
        name: 'Create column',
      }).closest('form')!,
    )

    expect(
      await screen.findByRole('alert'),
    ).toHaveTextContent('Column name is required')
    expect(mockedCreateBoardColumn).not.toHaveBeenCalled()
  })

  it('clears an existing validation error when the name changes', async () => {
    const user = userEvent.setup()

    render(
      <CreateColumnForm
        boardId={10}
        nextPosition={2}
        onColumnCreated={() => undefined}
        onCancel={vi.fn()}
      />,
    )

    fireEvent.submit(
      screen.getByRole('button', {
        name: 'Create column',
      }).closest('form')!,
    )

    expect(
      await screen.findByRole('alert'),
    ).toHaveTextContent('Column name is required')

    await user.type(
      screen.getByLabelText('Column name'),
      'Review',
    )

    expect(
      screen.queryByRole('alert'),
    ).not.toBeInTheDocument()
  })

  it('submits a trimmed name and resets the input after success', async () => {
    const user = userEvent.setup()
    const onColumnCreated = vi.fn()

    mockedCreateBoardColumn.mockResolvedValue(
      createdColumn,
    )

    render(
      <CreateColumnForm
        boardId={10}
        nextPosition={2}
        onColumnCreated={onColumnCreated}
        onCancel={vi.fn()}
      />,
    )

    const nameInput =
      screen.getByLabelText('Column name')

    await user.type(nameInput, '  Review  ')
    await user.click(
      screen.getByRole('button', {
        name: 'Create column',
      }),
    )

    await waitFor(() => {
      expect(
        mockedCreateBoardColumn,
      ).toHaveBeenCalledWith(
        10,
        {
          name: 'Review',
          position: 2,
        },
      )
    })

    expect(onColumnCreated).toHaveBeenCalledOnce()
    expect(onColumnCreated).toHaveBeenCalledWith(
      createdColumn,
    )
    expect(nameInput).toHaveValue('')
  })

  it('disables the input and submission while creation is pending', async () => {
    const user = userEvent.setup()
    const onColumnCreated = vi.fn()

    let resolveCreation:
      | ((column: BoardColumn) => void)
      | undefined

    mockedCreateBoardColumn.mockImplementation(
      () =>
        new Promise<BoardColumn>((resolve) => {
          resolveCreation = resolve
        }),
    )

    render(
      <CreateColumnForm
        boardId={10}
        nextPosition={2}
        onColumnCreated={onColumnCreated}
        onCancel={vi.fn()}
      />,
    )

    const nameInput =
      screen.getByLabelText('Column name')

    await user.type(nameInput, 'Review')
    await user.click(
      screen.getByRole('button', {
        name: 'Create column',
      }),
    )

    expect(nameInput).toBeDisabled()
    expect(
      screen.getByRole('button', {
        name: 'Creating column...',
      }),
    ).toBeDisabled()
    expect(
      screen.getByRole('button', {
        name: 'Cancel',
      }),
    ).toBeDisabled()
    expect(onColumnCreated).not.toHaveBeenCalled()

    resolveCreation?.(createdColumn)

    await waitFor(() => {
      expect(onColumnCreated).toHaveBeenCalledWith(
        createdColumn,
      )
    })

    expect(nameInput).toBeEnabled()
    expect(
      screen.getByRole('button', {
        name: 'Create column',
      }),
    ).toBeEnabled()
  })
})
