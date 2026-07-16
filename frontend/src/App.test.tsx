import {
  act,
  render,
  screen,
} from '@testing-library/react'
import {
  afterEach,
  describe,
  expect,
  it,
  vi,
} from 'vitest'
import App from './App'
import { showOperationSuccess } from './api/operationSuccess'

vi.mock('./features/auth/AuthPanel', () => ({
  AuthPanel: () => <div>Authentication panel</div>,
}))

vi.mock('./features/boards/BoardList', () => ({
  BoardList: () => <div>Board list</div>,
}))

afterEach(() => {
  vi.useRealTimers()
})

describe('App operation success popup lifecycle', () => {
  it('displays one application-level success popup', () => {
    render(<App />)

    act(() => {
      showOperationSuccess('Column created', 'create')
    })

    const toast = screen.getByRole('status')

    expect(toast).toHaveTextContent('Column created')
    expect(toast).toHaveClass(
      'operation-feedback-toast',
      'create',
    )
    expect(screen.getAllByRole('status')).toHaveLength(1)
  })

  it('replaces the current popup with the latest operation', () => {
    render(<App />)

    act(() => {
      showOperationSuccess('Column created', 'create')
    })

    expect(
      screen.getByRole('status'),
    ).toHaveTextContent('Column created')

    act(() => {
      showOperationSuccess(
        'Task moved to In Progress',
        'move',
      )
    })

    const toast = screen.getByRole('status')

    expect(toast).toHaveTextContent(
      'Task moved to In Progress',
    )
    expect(toast).toHaveClass(
      'operation-feedback-toast',
      'move',
    )
    expect(toast).not.toHaveTextContent('Column created')
    expect(screen.getAllByRole('status')).toHaveLength(1)
  })

  it('dismisses the current popup after five seconds', () => {
    vi.useFakeTimers()
    render(<App />)

    act(() => {
      showOperationSuccess('Changes saved', 'update')
    })

    expect(screen.getByRole('status')).toHaveTextContent(
      'Changes saved',
    )

    act(() => {
      vi.advanceTimersByTime(4999)
    })

    expect(screen.getByRole('status')).toBeInTheDocument()

    act(() => {
      vi.advanceTimersByTime(1)
    })

    expect(
      screen.queryByRole('status'),
    ).not.toBeInTheDocument()
  })

  it('restarts the dismissal timer when a popup is replaced', () => {
    vi.useFakeTimers()
    render(<App />)

    act(() => {
      showOperationSuccess('Board created', 'create')
    })

    act(() => {
      vi.advanceTimersByTime(4000)
      showOperationSuccess('Board deleted', 'delete')
    })

    act(() => {
      vi.advanceTimersByTime(1000)
    })

    expect(screen.getByRole('status')).toHaveTextContent(
      'Board deleted',
    )

    act(() => {
      vi.advanceTimersByTime(3999)
    })

    expect(screen.getByRole('status')).toBeInTheDocument()

    act(() => {
      vi.advanceTimersByTime(1)
    })

    expect(
      screen.queryByRole('status'),
    ).not.toBeInTheDocument()
  })
})
