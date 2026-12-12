import {
  act,
  fireEvent,
  render,
  screen,
  waitFor,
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
import { updateDisplayName } from './api/userAccount'
import type {
  AuthSession,
  UserAccount,
} from './types/auth'
import type {
  WorkspaceSearchRequest,
  WorkspaceSearchTarget,
} from './types/search'

vi.mock('./api/userAccount', () => ({
  updateDisplayName: vi.fn(),
}))

vi.mock('./features/auth/AuthPanel', () => ({
  AuthPanel: () => <div>Authentication panel</div>,
}))

vi.mock('./components/WorkspaceSearchDialog', () => ({
  WorkspaceSearchDialog: ({
    onClose,
    onSelectResult,
  }: {
    onClose: () => void
    onSelectResult: (
      target: WorkspaceSearchTarget,
    ) => void
  }) => (
    <div
      aria-label="Find your work"
      role="dialog"
    >
      <span>Mock workspace search</span>

      <button
        type="button"
        onClick={() => {
          onSelectResult({
            boardId: 42,
            destination: 'columns',
          })
          onClose()
        }}
      >
        Select mock task result
      </button>

      <button
        type="button"
        onClick={onClose}
      >
        Close mock search
      </button>
    </div>
  ),
}))

vi.mock('./features/boards/BoardList', () => ({
  BoardList: ({
    currentUser,
    profileRefreshKey = 0,
    searchRequest = null,
    onSelectedBoardChange,
  }: {
    currentUser: UserAccount
    profileRefreshKey?: number
    searchRequest?: WorkspaceSearchRequest | null
    onSelectedBoardChange?: (
      hasSelectedBoard: boolean,
    ) => void
  }) => (
    <div>
      <span>Board list</span>
      <span>
        Board user {currentUser.displayName}
      </span>
      <span>
        Profile refresh key {profileRefreshKey}
      </span>
      <span>
        Search request{' '}
        {searchRequest
          ? `${searchRequest.boardId} ${searchRequest.destination}`
          : 'none'}
      </span>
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

const mockedUpdateDisplayName =
  vi.mocked(updateDisplayName)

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
  vi.resetAllMocks()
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

  it.each([
    {
      shortcutName: 'Control',
      ctrlKey: true,
      metaKey: false,
    },
    {
      shortcutName: 'Command',
      ctrlKey: false,
      metaKey: true,
    },
  ])(
    'opens workspace Search with $shortcutName + K',
    ({
      ctrlKey,
      metaKey,
    }) => {
      storeAuthenticatedSession()
      render(<App />)

      fireEvent.keyDown(window, {
        key: 'k',
        ctrlKey,
        metaKey,
      })

      expect(
        screen.getByRole('dialog', {
          name: 'Find your work',
        }),
      ).toBeInTheDocument()
    },
  )

  it('does not open Search with the shortcut while signed out', () => {
    render(<App />)

    fireEvent.keyDown(window, {
      key: 'k',
      ctrlKey: true,
    })

    expect(
      screen.queryByRole('dialog', {
        name: 'Find your work',
      }),
    ).not.toBeInTheDocument()
    expect(
      screen.getByText('Authentication panel'),
    ).toBeInTheDocument()
  })

  it('does not intercept the Search shortcut inside a form field', async () => {
    const user = userEvent.setup()

    storeAuthenticatedSession()
    render(<App />)

    await user.click(
      screen.getByRole('button', {
        name: 'Account',
      }),
    )
    await user.click(
      screen.getByRole('button', {
        name: 'Change',
      }),
    )

    const displayNameInput =
      screen.getByRole('textbox', {
        name: 'Display name',
      })

    fireEvent.keyDown(displayNameInput, {
      key: 'k',
      ctrlKey: true,
    })

    expect(
      screen.queryByRole('dialog', {
        name: 'Find your work',
      }),
    ).not.toBeInTheDocument()
    expect(
      screen.getByRole('dialog', {
        name: 'Portfolio Student',
      }),
    ).toBeInTheDocument()
    expect(displayNameInput).toHaveFocus()
  })

  it('opens and dismisses workspace Search without selecting a board', async () => {
    const user = userEvent.setup()

    storeAuthenticatedSession()
    render(<App />)

    expect(
      screen.getByRole('button', {
        name: 'Search',
      }),
    ).toBeEnabled()
    expect(
      screen.getByText('Search request none'),
    ).toBeInTheDocument()

    await user.click(
      screen.getByRole('button', {
        name: 'Search',
      }),
    )

    expect(
      screen.getByRole('dialog', {
        name: 'Find your work',
      }),
    ).toBeInTheDocument()
    expect(
      screen.queryByRole('dialog', {
        name: 'Portfolio Student',
      }),
    ).not.toBeInTheDocument()

    await user.click(
      screen.getByRole('button', {
        name: 'Close mock search',
      }),
    )

    await waitFor(() =>
      expect(
        screen.queryByRole('dialog', {
          name: 'Find your work',
        }),
      ).not.toBeInTheDocument(),
    )
    expect(
      screen.getByText('Board list'),
    ).toBeInTheDocument()
  })

  it('forwards a selected Search result to BoardList and closes Search', async () => {
    const user = userEvent.setup()

    storeAuthenticatedSession()
    render(<App />)

    await user.click(
      screen.getByRole('button', {
        name: 'Search',
      }),
    )
    await user.click(
      screen.getByRole('button', {
        name: 'Select mock task result',
      }),
    )

    await waitFor(() =>
      expect(
        screen.queryByRole('dialog', {
          name: 'Find your work',
        }),
      ).not.toBeInTheDocument(),
    )
    expect(
      screen.getByText(
        'Search request 42 columns',
      ),
    ).toBeInTheDocument()
  })

  it('keeps Account and Search dialogs mutually exclusive', async () => {
    const user = userEvent.setup()

    storeAuthenticatedSession()
    render(<App />)

    await user.click(
      screen.getByRole('button', {
        name: 'Search',
      }),
    )

    expect(
      screen.getByRole('dialog', {
        name: 'Find your work',
      }),
    ).toBeInTheDocument()

    await user.click(
      screen.getByRole('button', {
        name: 'Account',
      }),
    )

    await waitFor(() =>
      expect(
        screen.queryByRole('dialog', {
          name: 'Find your work',
        }),
      ).not.toBeInTheDocument(),
    )
    expect(
      screen.getByRole('dialog', {
        name: 'Portfolio Student',
      }),
    ).toBeInTheDocument()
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

    await waitFor(() =>
      expect(
        screen.queryByRole('dialog', {
          name: 'Portfolio Student',
        }),
      ).not.toBeInTheDocument(),
    )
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

  it('updates the authenticated display name and refreshes profile-dependent workspace data', async () => {
    const user = userEvent.setup()
    const originalSession =
      createAuthenticatedSession()
    const updatedUser = {
      ...originalSession.user,
      displayName: 'Updated Student',
      updatedAt: '2026-07-20T18:00:00Z',
    }

    window.localStorage.setItem(
      AUTH_SESSION_STORAGE_KEY,
      JSON.stringify(originalSession),
    )
    mockedUpdateDisplayName.mockResolvedValue(
      updatedUser,
    )

    render(<App />)

    expect(
      screen.getByText(
        'Board user Portfolio Student',
      ),
    ).toBeInTheDocument()
    expect(
      screen.getByText(
        'Profile refresh key 0',
      ),
    ).toBeInTheDocument()

    await user.click(
      screen.getByRole('button', {
        name: 'Account',
      }),
    )
    await user.click(
      screen.getByRole('button', {
        name: 'Change',
      }),
    )

    const input = screen.getByRole(
      'textbox',
      {
        name: 'Display name',
      },
    )

    await user.clear(input)
    await user.type(
      input,
      '  Updated Student  ',
    )
    await user.click(
      screen.getByRole('button', {
        name: 'Save',
      }),
    )

    await waitFor(() => {
      expect(
        mockedUpdateDisplayName,
      ).toHaveBeenCalledWith({
        displayName: 'Updated Student',
      })
    })

    expect(
      await screen.findByRole('dialog', {
        name: 'Updated Student',
      }),
    ).toBeInTheDocument()
    expect(
      screen.queryByRole('textbox', {
        name: 'Display name',
      }),
    ).not.toBeInTheDocument()

    expect(
      screen.getByText(
        'Board user Updated Student',
      ),
    ).toBeInTheDocument()
    expect(
      screen.getByText(
        'Profile refresh key 1',
      ),
    ).toBeInTheDocument()

    await waitFor(() => {
      const storedValue =
        window.localStorage.getItem(
          AUTH_SESSION_STORAGE_KEY,
        )

      expect(storedValue).not.toBeNull()

      const storedSession =
        JSON.parse(
          storedValue as string,
        ) as AuthSession

      expect(storedSession.token).toBe(
        originalSession.token,
      )
      expect(storedSession.tokenType).toBe(
        originalSession.tokenType,
      )
      expect(storedSession.user).toEqual(
        updatedUser,
      )
    })

    const toast = screen.getByRole('status')

    expect(toast).toHaveTextContent(
      'Display name updated',
    )
    expect(toast).toHaveClass(
      'operation-feedback-toast',
      'update',
    )
  })

  it('preserves the authenticated session and workspace when the display-name update fails', async () => {
    const user = userEvent.setup()
    const originalSession =
      createAuthenticatedSession()

    window.localStorage.setItem(
      AUTH_SESSION_STORAGE_KEY,
      JSON.stringify(originalSession),
    )
    mockedUpdateDisplayName.mockRejectedValue(
      new Error('Account update failed'),
    )

    render(<App />)

    await user.click(
      screen.getByRole('button', {
        name: 'Account',
      }),
    )
    await user.click(
      screen.getByRole('button', {
        name: 'Change',
      }),
    )

    const input = screen.getByRole(
      'textbox',
      {
        name: 'Display name',
      },
    )

    await user.clear(input)
    await user.type(
      input,
      'Updated Student',
    )
    await user.click(
      screen.getByRole('button', {
        name: 'Save',
      }),
    )

    expect(
      await screen.findByRole('alert'),
    ).toHaveTextContent(
      'Account update failed',
    )
    expect(
      mockedUpdateDisplayName,
    ).toHaveBeenCalledOnce()
    expect(
      mockedUpdateDisplayName,
    ).toHaveBeenCalledWith({
      displayName: 'Updated Student',
    })

    const failedUpdateInput =
      screen.getByRole('textbox', {
        name: 'Display name',
      })

    expect(failedUpdateInput).toHaveValue(
      'Updated Student',
    )

    await user.type(
      failedUpdateInput,
      'x',
    )

    expect(failedUpdateInput).toHaveValue(
      'Updated Studentx',
    )
    expect(
      screen.queryByRole('alert'),
    ).not.toBeInTheDocument()
    expect(
      mockedUpdateDisplayName,
    ).toHaveBeenCalledOnce()

    expect(
      screen.getByRole('dialog', {
        name: 'Portfolio Student',
      }),
    ).toBeInTheDocument()

    expect(
      screen.getByText(
        'Board user Portfolio Student',
      ),
    ).toBeInTheDocument()
    expect(
      screen.getByText(
        'Profile refresh key 0',
      ),
    ).toBeInTheDocument()

    const storedValue =
      window.localStorage.getItem(
        AUTH_SESSION_STORAGE_KEY,
      )

    expect(storedValue).not.toBeNull()

    const storedSession =
      JSON.parse(
        storedValue as string,
      ) as AuthSession

    expect(storedSession).toEqual(
      originalSession,
    )
    expect(
      screen.queryByRole('status'),
    ).not.toBeInTheDocument()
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

    await waitFor(() =>
      expect(
        screen.queryByRole('dialog', {
          name: 'Portfolio Student',
        }),
      ).not.toBeInTheDocument(),
    )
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
