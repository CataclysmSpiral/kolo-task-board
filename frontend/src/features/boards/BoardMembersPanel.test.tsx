import {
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
import {
  OPERATION_SUCCESS_EVENT,
  type OperationSuccessNotification,
} from '../../api/operationSuccess'
import {
  addBoardMember,
  getBoardMembers,
  removeBoardMember,
} from '../../api/boardMembers'
import { BoardMembersPanel } from './BoardMembersPanel'
import type { BoardMember } from '../../types/boardMember'

vi.mock('../../api/boardMembers', () => ({
  addBoardMember: vi.fn(),
  getBoardMembers: vi.fn(),
  removeBoardMember: vi.fn(),
}))

const mockedAddBoardMember =
  vi.mocked(addBoardMember)
const mockedGetBoardMembers =
  vi.mocked(getBoardMembers)
const mockedRemoveBoardMember =
  vi.mocked(removeBoardMember)

const existingMember: BoardMember = {
  membershipId: 10,
  userAccountId: 20,
  displayName: 'Existing Member',
  email: 'existing@example.com',
  createdAt: '2026-07-16T00:00:00Z',
}

const addedMember: BoardMember = {
  membershipId: 11,
  userAccountId: 21,
  displayName: 'Added Member',
  email: 'added@example.com',
  createdAt: '2026-07-16T01:00:00Z',
}

beforeEach(() => {
  vi.resetAllMocks()
  mockedGetBoardMembers.mockResolvedValue([])
})

afterEach(() => {
  vi.restoreAllMocks()
})

describe('BoardMembersPanel presentation', () => {
  it('renders the modern collaborator copy and invite controls', async () => {
    render(<BoardMembersPanel boardId={1} />)

    expect(
      screen.getByText('Board members'),
    ).toBeInTheDocument()
    expect(
      screen.getByRole('heading', {
        name: 'Collaborators',
      }),
    ).toBeInTheDocument()
    expect(
      screen.getByText(
        'Invite registered teammates to collaborate on this board',
      ),
    ).toBeInTheDocument()
    expect(
      screen.getByPlaceholderText(
        'Enter a registered email address',
      ),
    ).toBeInTheDocument()
    expect(
      screen.getByRole('button', {
        name: 'Invite member',
      }),
    ).toBeInTheDocument()

    expect(
      await screen.findByText(
        'No additional members have access to this board',
      ),
    ).toBeInTheDocument()
  })

  it('derives two-character initials from a single member name', async () => {
    mockedGetBoardMembers.mockResolvedValue([
      {
        ...existingMember,
        displayName: 'Mali',
      },
    ])

    render(<BoardMembersPanel boardId={1} />)

    expect(
      await screen.findByText('Mali'),
    ).toBeInTheDocument()
    expect(screen.getByText('MA')).toBeInTheDocument()
  })
})

describe('BoardMembersPanel background refresh', () => {
  it('keeps the existing member visible until the updated name arrives', async () => {
    let resolveRefresh:
      | ((members: BoardMember[]) => void)
      | undefined

    mockedGetBoardMembers
      .mockResolvedValueOnce([
        {
          ...existingMember,
          displayName: 'Original Member Name',
        },
      ])
      .mockImplementationOnce(
        () =>
          new Promise<BoardMember[]>((resolve) => {
            resolveRefresh = resolve
          }),
      )

    const { rerender } = render(
      <BoardMembersPanel
        boardId={1}
        profileRefreshKey={0}
      />,
    )

    expect(
      await screen.findByText(
        'Original Member Name',
      ),
    ).toBeInTheDocument()
    expect(
      screen.getByText('ON'),
    ).toBeInTheDocument()

    rerender(
      <BoardMembersPanel
        boardId={1}
        profileRefreshKey={1}
      />,
    )

    expect(
      screen.getByText(
        'Original Member Name',
      ),
    ).toBeInTheDocument()
    expect(
      screen.getByText('ON'),
    ).toBeInTheDocument()
    expect(
      screen.queryByText(
        'Loading board members...',
      ),
    ).not.toBeInTheDocument()

    resolveRefresh?.([
      {
        ...existingMember,
        displayName: 'Updated Member Name',
      },
    ])

    expect(
      await screen.findByText(
        'Updated Member Name',
      ),
    ).toBeInTheDocument()
    expect(
      screen.getByText('UN'),
    ).toBeInTheDocument()
    expect(
      screen.queryByText(
        'Original Member Name',
      ),
    ).not.toBeInTheDocument()
    expect(
      screen.queryByText('ON'),
    ).not.toBeInTheDocument()
    expect(
      mockedGetBoardMembers,
    ).toHaveBeenCalledTimes(2)
  })

  it('preserves the existing member list when a background refresh fails', async () => {
    mockedGetBoardMembers
      .mockResolvedValueOnce([
        existingMember,
      ])
      .mockRejectedValueOnce(
        new Error('Profile refresh failed'),
      )

    const { rerender } = render(
      <BoardMembersPanel
        boardId={1}
        profileRefreshKey={0}
      />,
    )

    expect(
      await screen.findByText(
        existingMember.displayName,
      ),
    ).toBeInTheDocument()

    rerender(
      <BoardMembersPanel
        boardId={1}
        profileRefreshKey={1}
      />,
    )

    await waitFor(() => {
      expect(
        mockedGetBoardMembers,
      ).toHaveBeenCalledTimes(2)
    })

    expect(
      screen.getByText(
        existingMember.displayName,
      ),
    ).toBeInTheDocument()
    expect(
      screen.getByText('EM'),
    ).toBeInTheDocument()
    expect(
      screen.queryByText(
        'Could not load board members',
      ),
    ).not.toBeInTheDocument()
    expect(
      screen.queryByText(
        'Profile refresh failed',
      ),
    ).not.toBeInTheDocument()
  })
})

describe('BoardMembersPanel feedback lifecycle', () => {
  it('retains a failed email and clears the error when edited', async () => {
    const user = userEvent.setup()
    const failedEmail =
      'not-registered@example.com'

    mockedAddBoardMember.mockRejectedValue(
      new Error(
        `User account not found with email: ${failedEmail}`,
      ),
    )

    render(<BoardMembersPanel boardId={1} />)

    await screen.findByText(
      'No additional members have access to this board',
    )

    const emailInput = screen.getByLabelText(
      'Invite by email',
    )

    await user.type(emailInput, failedEmail)
    await user.click(
      screen.getByRole('button', {
        name: 'Invite member',
      }),
    )

    const error = await screen.findByRole('alert')

    expect(error).toHaveTextContent(
      `User account not found with email: ${failedEmail}`,
    )
    expect(emailInput).toHaveValue(failedEmail)

    await user.type(emailInput, 'x')

    expect(
      screen.queryByRole('alert'),
    ).not.toBeInTheDocument()
    expect(emailInput).toHaveValue(`${failedEmail}x`)
  })

  it('clears the email and dispatches create success after addition', async () => {
    const user = userEvent.setup()
    const successListener = vi.fn()

    mockedAddBoardMember.mockResolvedValue(
      addedMember,
    )
    window.addEventListener(
      OPERATION_SUCCESS_EVENT,
      successListener,
    )

    render(<BoardMembersPanel boardId={1} />)

    await screen.findByText(
      'No additional members have access to this board',
    )

    const emailInput = screen.getByLabelText(
      'Invite by email',
    )

    await user.type(emailInput, ' added@example.com ')
    await user.click(
      screen.getByRole('button', {
        name: 'Invite member',
      }),
    )

    await waitFor(() => {
      expect(mockedAddBoardMember).toHaveBeenCalledWith(
        1,
        {
          email: 'added@example.com',
        },
      )
    })

    expect(emailInput).toHaveValue('')
    expect(
      await screen.findByText('Added Member'),
    ).toBeInTheDocument()
    expect(successListener).toHaveBeenCalledOnce()

    const event = successListener.mock.calls[0][0] as
      CustomEvent<OperationSuccessNotification>

    expect(event.detail).toMatchObject({
      message: 'Member added',
      variant: 'create',
    })

    window.removeEventListener(
      OPERATION_SUCCESS_EVENT,
      successListener,
    )
  })

  it('cancels member removal without calling the API', async () => {
    const user = userEvent.setup()

    mockedGetBoardMembers.mockResolvedValue([
      existingMember,
    ])

    render(<BoardMembersPanel boardId={1} />)

    expect(
      await screen.findByText('Existing Member'),
    ).toBeInTheDocument()

    await user.click(
      screen.getByRole('button', {
        name: 'Remove access',
      }),
    )

    const dialog = screen.getByRole('alertdialog', {
      name: 'Remove board member?',
    })

    expect(dialog).toHaveTextContent(
      'Existing Member',
    )
    expect(dialog).toHaveTextContent(
      'will immediately lose access to this board',
    )
    expect(dialog).toHaveTextContent(
      'The member will no longer receive board updates or be able to open this board',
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
    expect(
      mockedRemoveBoardMember,
    ).not.toHaveBeenCalled()
    expect(
      screen.getByText('Existing Member'),
    ).toBeInTheDocument()
  })

  it('removes a member and dispatches delete success', async () => {
    const user = userEvent.setup()
    const successListener = vi.fn()

    mockedGetBoardMembers.mockResolvedValue([
      existingMember,
    ])
    mockedRemoveBoardMember.mockResolvedValue()

    window.addEventListener(
      OPERATION_SUCCESS_EVENT,
      successListener,
    )

    render(<BoardMembersPanel boardId={1} />)

    expect(
      await screen.findByText('Existing Member'),
    ).toBeInTheDocument()

    await user.click(
      screen.getByRole('button', {
        name: 'Remove access',
      }),
    )

    await user.click(
      screen.getByRole('button', {
        name: 'Remove member',
      }),
    )

    await waitFor(() => {
      expect(
        mockedRemoveBoardMember,
      ).toHaveBeenCalledWith(1, 20)
    })

    await waitFor(() =>
      expect(
        screen.queryByRole('alertdialog'),
      ).not.toBeInTheDocument(),
    )
    expect(
      screen.queryByText('Existing Member'),
    ).not.toBeInTheDocument()
    expect(successListener).toHaveBeenCalledOnce()

    const event = successListener.mock.calls[0][0] as
      CustomEvent<OperationSuccessNotification>

    expect(event.detail).toMatchObject({
      message: 'Member removed',
      variant: 'delete',
    })

    window.removeEventListener(
      OPERATION_SUCCESS_EVENT,
      successListener,
    )
  })

  it('keeps the dialog open when member removal fails', async () => {
    const user = userEvent.setup()

    mockedGetBoardMembers.mockResolvedValue([
      existingMember,
    ])
    mockedRemoveBoardMember.mockRejectedValue(
      new Error('Member removal failed'),
    )

    render(<BoardMembersPanel boardId={1} />)

    expect(
      await screen.findByText('Existing Member'),
    ).toBeInTheDocument()

    await user.click(
      screen.getByRole('button', {
        name: 'Remove access',
      }),
    )

    await user.click(
      screen.getByRole('button', {
        name: 'Remove member',
      }),
    )

    expect(
      await screen.findByRole('alert'),
    ).toHaveTextContent('Member removal failed')
    expect(
      screen.getByRole('alertdialog', {
        name: 'Remove board member?',
      }),
    ).toBeInTheDocument()
    expect(
      screen.getByText('existing@example.com'),
    ).toBeInTheDocument()
  })

  it('shows the required-email error without calling the API', async () => {
    render(<BoardMembersPanel boardId={1} />)

    await screen.findByText(
      'No additional members have access to this board',
    )

    fireEvent.submit(
      screen.getByRole('button', {
        name: 'Invite member',
      }).closest('form')!,
    )

    expect(
      await screen.findByRole('alert'),
    ).toHaveTextContent('Member email is required')
    expect(mockedAddBoardMember).not.toHaveBeenCalled()
  })
})
