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
import { createBoard } from '../../api/boards'
import type { Board } from '../../types/board'
import { CreateBoardForm } from './CreateBoardForm'

vi.mock('../../api/boards', () => ({
  createBoard: vi.fn(),
}))

const mockedCreateBoard = vi.mocked(createBoard)

const createdBoard: Board = {
  id: 20,
  ownerId: 10,
  ownerDisplayName: 'Board Owner',
  name: 'Frontend Integration Board',
  description: 'Coordinate frontend delivery',
  createdAt: '2026-07-19T00:00:00Z',
  updatedAt: '2026-07-19T00:00:00Z',
}

beforeEach(() => {
  vi.resetAllMocks()
})

describe('CreateBoardForm', () => {
  it('renders the modern board setup copy and controls', () => {
    render(
      <CreateBoardForm
        onBoardCreated={() => undefined}
        onCancel={vi.fn()}
      />,
    )

    expect(
      screen.getByText('Board setup'),
    ).toBeInTheDocument()
    expect(
      screen.getByRole('heading', {
        name: 'Create new board',
      }),
    ).toBeInTheDocument()
    expect(
      screen.getByText(
        'Start a workspace for a project, team, or workflow',
      ),
    ).toBeInTheDocument()
    expect(
      screen.getByLabelText('Board name'),
    ).toHaveAttribute(
      'placeholder',
      'e.g. Product roadmap',
    )
    expect(
      screen.getByLabelText('Description'),
    ).toHaveAttribute(
      'placeholder',
      'Optional details about this board',
    )
    expect(
      screen.getByRole('button', {
        name: 'Create board',
      }),
    ).toBeEnabled()
  })

  it('focuses the board-name field when mounted', () => {
    render(
      <CreateBoardForm
        onBoardCreated={vi.fn()}
        onCancel={vi.fn()}
      />,
    )

    expect(
      screen.getByLabelText('Board name'),
    ).toHaveFocus()
  })

  it('cancels without creating a board', async () => {
    const user = userEvent.setup()
    const onCancel = vi.fn()

    render(
      <CreateBoardForm
        onBoardCreated={vi.fn()}
        onCancel={onCancel}
      />,
    )

    await user.click(
      screen.getByRole('button', {
        name: 'Cancel',
      }),
    )

    expect(onCancel).toHaveBeenCalledOnce()
    expect(mockedCreateBoard).not.toHaveBeenCalled()
  })

  it('shows the required-name error after an empty submission', async () => {
    render(
      <CreateBoardForm
        onBoardCreated={() => undefined}
        onCancel={vi.fn()}
      />,
    )

    fireEvent.submit(
      screen.getByRole('button', {
        name: 'Create board',
      }).closest('form')!,
    )

    expect(
      await screen.findByRole('alert'),
    ).toHaveTextContent('Board name is required')
    expect(mockedCreateBoard).not.toHaveBeenCalled()
  })

  it('clears an existing validation error when either field changes', async () => {
    const user = userEvent.setup()

    render(
      <CreateBoardForm
        onBoardCreated={() => undefined}
        onCancel={vi.fn()}
      />,
    )

    fireEvent.submit(
      screen.getByRole('button', {
        name: 'Create board',
      }).closest('form')!,
    )

    expect(
      await screen.findByRole('alert'),
    ).toHaveTextContent('Board name is required')

    await user.type(
      screen.getByLabelText('Description'),
      'Planning workspace',
    )

    expect(
      screen.queryByRole('alert'),
    ).not.toBeInTheDocument()

    fireEvent.submit(
      screen.getByRole('button', {
        name: 'Create board',
      }).closest('form')!,
    )

    expect(
      await screen.findByRole('alert'),
    ).toHaveTextContent('Board name is required')

    await user.type(
      screen.getByLabelText('Board name'),
      'Planning',
    )

    expect(
      screen.queryByRole('alert'),
    ).not.toBeInTheDocument()
  })

  it('submits trimmed values and resets both fields after success', async () => {
    const user = userEvent.setup()
    const onBoardCreated = vi.fn()

    mockedCreateBoard.mockResolvedValue(createdBoard)

    render(
      <CreateBoardForm
        onBoardCreated={onBoardCreated}
        onCancel={vi.fn()}
      />,
    )

    const nameInput =
      screen.getByLabelText('Board name')
    const descriptionInput =
      screen.getByLabelText('Description')

    await user.type(
      nameInput,
      '  Frontend Integration Board  ',
    )
    await user.type(
      descriptionInput,
      '  Coordinate frontend delivery  ',
    )
    await user.click(
      screen.getByRole('button', {
        name: 'Create board',
      }),
    )

    await waitFor(() => {
      expect(mockedCreateBoard).toHaveBeenCalledWith({
        name: 'Frontend Integration Board',
        description: 'Coordinate frontend delivery',
      })
    })

    expect(onBoardCreated).toHaveBeenCalledOnce()
    expect(onBoardCreated).toHaveBeenCalledWith(
      createdBoard,
    )
    expect(nameInput).toHaveValue('')
    expect(descriptionInput).toHaveValue('')
  })

  it('submits an empty optional description as null', async () => {
    const user = userEvent.setup()

    mockedCreateBoard.mockResolvedValue({
      ...createdBoard,
      description: null,
    })

    render(
      <CreateBoardForm
        onBoardCreated={() => undefined}
        onCancel={vi.fn()}
      />,
    )

    await user.type(
      screen.getByLabelText('Board name'),
      'Frontend Integration Board',
    )
    await user.click(
      screen.getByRole('button', {
        name: 'Create board',
      }),
    )

    await waitFor(() => {
      expect(mockedCreateBoard).toHaveBeenCalledWith({
        name: 'Frontend Integration Board',
        description: null,
      })
    })
  })

  it('disables both fields and submission while creation is pending', async () => {
    const user = userEvent.setup()
    const onBoardCreated = vi.fn()

    let resolveCreation:
      | ((board: Board) => void)
      | undefined

    mockedCreateBoard.mockImplementation(
      () =>
        new Promise<Board>((resolve) => {
          resolveCreation = resolve
        }),
    )

    render(
      <CreateBoardForm
        onBoardCreated={onBoardCreated}
        onCancel={vi.fn()}
      />,
    )

    const nameInput =
      screen.getByLabelText('Board name')
    const descriptionInput =
      screen.getByLabelText('Description')

    await user.type(nameInput, 'Frontend Board')
    await user.type(descriptionInput, 'Delivery planning')
    await user.click(
      screen.getByRole('button', {
        name: 'Create board',
      }),
    )

    expect(nameInput).toBeDisabled()
    expect(descriptionInput).toBeDisabled()
    expect(
      screen.getByRole('button', {
        name: 'Creating board...',
      }),
    ).toBeDisabled()
    expect(
      screen.getByRole('button', {
        name: 'Cancel',
      }),
    ).toBeDisabled()
    expect(onBoardCreated).not.toHaveBeenCalled()

    resolveCreation?.(createdBoard)

    await waitFor(() => {
      expect(onBoardCreated).toHaveBeenCalledWith(
        createdBoard,
      )
    })

    expect(nameInput).toBeEnabled()
    expect(descriptionInput).toBeEnabled()
    expect(
      screen.getByRole('button', {
        name: 'Create board',
      }),
    ).toBeEnabled()
  })
})
