import {
  act,
  fireEvent,
  render,
  screen,
} from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import {
  afterEach,
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from 'vitest'
import App from './App'
import {
  AUTH_SESSION_STORAGE_KEY,
} from './api/authenticatedFetch'
import { showOperationSuccess } from './api/operationSuccess'
import type { AuthSession } from './types/auth'

vi.mock('./features/auth/AuthPanel', () => ({
  AuthPanel: () => <div>Authentication panel</div>,
}))

vi.mock('./features/boards/BoardList', () => ({
  BoardList: ({
    onSelectedBoardChange,
  }: {
    onSelectedBoardChange?: (
      hasSelectedBoard: boolean,
    ) => void
  }) => (
    <div>
      <span>Board list</span>
      <button
        type="button"
        onClick={() =>
          onSelectedBoardChange?.(true)
        }
      >
        Select test board
      </button>
    </div>
  ),
}))

function encodeJwtPart(value: object): string {
  return window
    .btoa(JSON.stringify(value))
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/g, '')
}

function createAuthenticatedSession(): AuthSession {
  const expirationSeconds =
    Math.floor(Date.now() / 1000) + 3600

  return {
    token: [
      encodeJwtPart({
        alg: 'HS256',
        typ: 'JWT',
      }),
      encodeJwtPart({
        exp: expirationSeconds,
      }),
      'test-signature',
    ].join('.'),
    tokenType: 'Bearer',
    user: {
      id: 1,
      displayName: 'Portfolio Student',
      email: 'student@example.com',
      createdAt: '2026-07-19T00:00:00Z',
      updatedAt: '2026-07-19T00:00:00Z',
    },
  }
}

function storeAuthenticatedSession(): void {
  window.localStorage.setItem(
    AUTH_SESSION_STORAGE_KEY,
    JSON.stringify(createAuthenticatedSession()),
  )
}

beforeEach(() => {
  window.localStorage.clear()
})

afterEach(() => {
  vi.useRealTimers()
  window.localStorage.clear()
})

describe('App authenticated workspace visibility', () => {
  it('keeps the existing portfolio content visible while signed out', () => {
    render(<App />)

    expect(
      screen.getByRole('heading', {
        name: 'Collaborative Engineering Board',
      }),
    ).toBeInTheDocument()
    expect(
      screen.getByRole('heading', {
        name: 'Backend foundation',
      }),
    ).toBeInTheDocument()
    expect(
      screen.getByRole('heading', {
        name: 'Real-time direction',
      }),
    ).toBeInTheDocument()
    expect(
      screen.getByRole('heading', {
        name: 'DevOps foundation',
      }),
    ).toBeInTheDocument()
    expect(
      screen.getByRole('heading', {
        name: 'Secure, real-time board collaboration',
      }),
    ).toBeInTheDocument()
  })

  it('hides portfolio content from the authenticated product workspace', () => {
    storeAuthenticatedSession()

    render(<App />)

    expect(
      screen.queryByRole('heading', {
        name: 'Collaborative Engineering Board',
      }),
    ).not.toBeInTheDocument()
    expect(
      screen.queryByRole('heading', {
        name: 'Backend foundation',
      }),
    ).not.toBeInTheDocument()
    expect(
      screen.queryByRole('heading', {
        name: 'Real-time direction',
      }),
    ).not.toBeInTheDocument()
    expect(
      screen.queryByRole('heading', {
        name: 'DevOps foundation',
      }),
    ).not.toBeInTheDocument()
    expect(
      screen.queryByRole('heading', {
        name: 'Secure, real-time board collaboration',
      }),
    ).not.toBeInTheDocument()

    expect(
      screen.getByRole('navigation', {
        name: 'Workspace navigation',
      }),
    ).toBeInTheDocument()
    expect(
      screen.queryByRole('dialog', {
        name: 'Portfolio Student',
      }),
    ).not.toBeInTheDocument()
    expect(
      screen.queryByText(
        /Protected APIs are active/,
      ),
    ).not.toBeInTheDocument()
    expect(
      screen.getByText('Board list'),
    ).toBeInTheDocument()
  })
})

describe('App workspace navigation integration', () => {
  it('does not render workspace navigation while signed out', () => {
    render(<App />)

    expect(
      screen.queryByRole('navigation', {
        name: 'Workspace navigation',
      }),
    ).not.toBeInTheDocument()
    expect(
      screen.getByText('Authentication panel'),
    ).toBeInTheDocument()
  })

  it('renders authenticated navigation with board actions initially disabled', () => {
    storeAuthenticatedSession()

    render(<App />)

    expect(
      screen.getByRole('navigation', {
        name: 'Workspace navigation',
      }),
    ).toBeInTheDocument()
    expect(
      screen.queryByRole('dialog', {
        name: 'Portfolio Student',
      }),
    ).not.toBeInTheDocument()
    expect(
      screen.getByRole('button', {
        name: 'Columns',
      }),
    ).toBeDisabled()
    expect(
      screen.getByRole('button', {
        name: 'Activity',
      }),
    ).toBeDisabled()
  })

  it('opens and dismisses the account profile without leaving the workspace', async () => {
    const user = userEvent.setup()

    storeAuthenticatedSession()
    render(<App />)

    await user.click(
      screen.getByRole('button', {
        name: 'Account',
      }),
    )

    const dialog = screen.getByRole('dialog', {
      name: 'Portfolio Student',
    })

    expect(dialog).toHaveTextContent(
      'Portfolio Student',
    )
    expect(dialog).toHaveTextContent(
      'student@example.com',
    )
    expect(
      screen.getByText('Board list'),
    ).toBeInTheDocument()

    const backdrop = dialog.parentElement

    expect(backdrop).not.toBeNull()

    fireEvent.mouseDown(
      backdrop as HTMLElement,
    )

    expect(
      screen.queryByRole('dialog', {
        name: 'Portfolio Student',
      }),
    ).not.toBeInTheDocument()
    expect(
      screen.getByRole('button', {
        name: 'Account',
      }),
    ).not.toHaveFocus()
    expect(
      screen.getByText('Board list'),
    ).toBeInTheDocument()
    expect(
      screen.getByRole('navigation', {
        name: 'Workspace navigation',
      }),
    ).toBeInTheDocument()
  })

  it('dismisses the account profile with Escape without keeping navigation expanded', async () => {
    const user = userEvent.setup()

    storeAuthenticatedSession()
    render(<App />)

    const accountButton = screen.getByRole(
      'button',
      {
        name: 'Account',
      },
    )

    await user.click(accountButton)

    expect(
      screen.getByRole('dialog', {
        name: 'Portfolio Student',
      }),
    ).toBeInTheDocument()

    fireEvent.keyDown(window, {
      key: 'Escape',
    })

    expect(
      screen.queryByRole('dialog', {
        name: 'Portfolio Student',
      }),
    ).not.toBeInTheDocument()
    expect(accountButton).not.toHaveFocus()
    expect(
      screen.getByText('Board list'),
    ).toBeInTheDocument()
  })

  it('enables board-dependent navigation after board selection', async () => {
    const user = userEvent.setup()

    storeAuthenticatedSession()
    render(<App />)

    await user.click(
      screen.getByRole('button', {
        name: 'Select test board',
      }),
    )

    expect(
      screen.getByRole('button', {
        name: 'Columns',
      }),
    ).toBeEnabled()
    expect(
      screen.getByRole('button', {
        name: 'Activity',
      }),
    ).toBeEnabled()
  })

  it('logs out through workspace navigation', async () => {
    const user = userEvent.setup()

    storeAuthenticatedSession()
    render(<App />)

    await user.click(
      screen.getByRole('button', {
        name: 'Logout',
      }),
    )

    expect(
      window.localStorage.getItem(
        AUTH_SESSION_STORAGE_KEY,
      ),
    ).toBeNull()
    expect(
      screen.queryByRole('navigation', {
        name: 'Workspace navigation',
      }),
    ).not.toBeInTheDocument()
    expect(
      screen.getByText('Authentication panel'),
    ).toBeInTheDocument()
  })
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
