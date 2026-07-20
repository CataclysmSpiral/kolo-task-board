import {
  fireEvent,
  render,
  screen,
} from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import {
  afterEach,
  describe,
  expect,
  it,
  vi,
} from 'vitest'
import type { AuthSession } from '../types/auth'
import { AccountProfileDialog } from './AccountProfileDialog'

const user: AuthSession['user'] = {
  id: 20,
  displayName: 'Portfolio Student',
  email: 'student@example.com',
  createdAt: '2026-07-20T10:00:00Z',
  updatedAt: '2026-07-20T10:00:00Z',
}

afterEach(() => {
  document.body.style.overflow = ''
  vi.restoreAllMocks()
})

describe('AccountProfileDialog presentation', () => {
  it('presents account identity and truthful future functionality', () => {
    render(
      <AccountProfileDialog
        user={user}
        onClose={vi.fn()}
        onLogout={vi.fn()}
      />,
    )

    const dialog = screen.getByRole('dialog', {
      name: user.displayName,
    })

    expect(dialog).toHaveAttribute(
      'aria-modal',
      'true',
    )
    expect(dialog).toHaveTextContent('Account')
    expect(dialog).toHaveTextContent(
      user.displayName,
    )
    expect(dialog).toHaveTextContent(user.email)
    expect(dialog).toHaveTextContent(
      'Display name',
    )
    expect(
      screen.queryByText('Coming soon'),
    ).not.toBeInTheDocument()

    expect(
      screen.getByRole('button', {
        name: 'Change',
      }),
    ).toBeEnabled()

    expect(
      dialog.querySelector(
        '.account-profile-avatar',
      ),
    ).toHaveTextContent('P')
  })

  it('focuses the close button and locks page scrolling while open', () => {
    document.body.style.overflow = 'auto'

    const { unmount } = render(
      <AccountProfileDialog
        user={user}
        onClose={vi.fn()}
        onLogout={vi.fn()}
      />,
    )

    expect(
      screen.getByRole('button', {
        name: 'Close account profile',
      }),
    ).toHaveFocus()
    expect(document.body.style.overflow).toBe(
      'hidden',
    )

    unmount()

    expect(document.body.style.overflow).toBe(
      'auto',
    )
  })
})

describe('AccountProfileDialog display-name editing', () => {
  it('opens the editor with the current name focused', async () => {
    const userInteraction = userEvent.setup()

    render(
      <AccountProfileDialog
        user={user}
        onClose={vi.fn()}
        onLogout={vi.fn()}
      />,
    )

    await userInteraction.click(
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

    expect(input).toHaveValue(
      user.displayName,
    )
    expect(input).toHaveFocus()
    expect(
      screen.getByRole('button', {
        name: 'Save',
      }),
    ).toBeEnabled()
    expect(
      screen.getByRole('button', {
        name: 'Cancel',
      }),
    ).toBeEnabled()
  })

  it('cancels editing and restores the current display name', async () => {
    const userInteraction = userEvent.setup()

    render(
      <AccountProfileDialog
        user={user}
        onClose={vi.fn()}
        onLogout={vi.fn()}
      />,
    )

    await userInteraction.click(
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

    await userInteraction.clear(input)
    await userInteraction.type(
      input,
      'Discarded Name',
    )
    await userInteraction.click(
      screen.getByRole('button', {
        name: 'Cancel',
      }),
    )

    expect(
      screen.queryByRole('textbox', {
        name: 'Display name',
      }),
    ).not.toBeInTheDocument()
    expect(
      screen.getByRole('button', {
        name: 'Change',
      }),
    ).toBeEnabled()
    expect(
      screen.getByRole('dialog'),
    ).toHaveTextContent(
      user.displayName,
    )
  })

  it('rejects a blank display name without submitting', async () => {
    const userInteraction = userEvent.setup()
    const onUpdateDisplayName = vi.fn()

    render(
      <AccountProfileDialog
        user={user}
        onClose={vi.fn()}
        onLogout={vi.fn()}
        onUpdateDisplayName={
          onUpdateDisplayName
        }
      />,
    )

    await userInteraction.click(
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

    await userInteraction.clear(input)
    await userInteraction.type(input, '   ')
    await userInteraction.click(
      screen.getByRole('button', {
        name: 'Save',
      }),
    )

    expect(
      screen.getByRole('alert'),
    ).toHaveTextContent(
      'Display name is required.',
    )
    expect(input).toHaveAttribute(
      'aria-invalid',
      'true',
    )
    expect(
      onUpdateDisplayName,
    ).not.toHaveBeenCalled()
  })

  it('rejects an unchanged normalized display name', async () => {
    const userInteraction = userEvent.setup()
    const onUpdateDisplayName = vi.fn()

    render(
      <AccountProfileDialog
        user={user}
        onClose={vi.fn()}
        onLogout={vi.fn()}
        onUpdateDisplayName={
          onUpdateDisplayName
        }
      />,
    )

    await userInteraction.click(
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

    await userInteraction.clear(input)
    await userInteraction.type(
      input,
      `  ${user.displayName}  `,
    )
    await userInteraction.click(
      screen.getByRole('button', {
        name: 'Save',
      }),
    )

    expect(
      screen.getByRole('alert'),
    ).toHaveTextContent(
      'Change the display name before saving.',
    )
    expect(
      onUpdateDisplayName,
    ).not.toHaveBeenCalled()
  })

  it('submits the trimmed name and exits after success', async () => {
    const userInteraction = userEvent.setup()
    const onUpdateDisplayName =
      vi.fn().mockResolvedValue(true)

    render(
      <AccountProfileDialog
        user={user}
        onClose={vi.fn()}
        onLogout={vi.fn()}
        onUpdateDisplayName={
          onUpdateDisplayName
        }
      />,
    )

    await userInteraction.click(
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

    await userInteraction.clear(input)
    await userInteraction.type(
      input,
      '  Updated Student  ',
    )
    await userInteraction.click(
      screen.getByRole('button', {
        name: 'Save',
      }),
    )

    expect(
      onUpdateDisplayName,
    ).toHaveBeenCalledOnce()
    expect(
      onUpdateDisplayName,
    ).toHaveBeenCalledWith(
      'Updated Student',
    )
    expect(
      screen.queryByRole('textbox', {
        name: 'Display name',
      }),
    ).not.toBeInTheDocument()
  })

  it('keeps editing available when the update fails', async () => {
    const userInteraction = userEvent.setup()
    const onUpdateDisplayName =
      vi.fn().mockResolvedValue(false)

    render(
      <AccountProfileDialog
        user={user}
        displayNameUpdateError="Account update failed"
        onClose={vi.fn()}
        onLogout={vi.fn()}
        onUpdateDisplayName={
          onUpdateDisplayName
        }
      />,
    )

    await userInteraction.click(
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

    await userInteraction.clear(input)
    await userInteraction.type(
      input,
      'Updated Student',
    )
    await userInteraction.click(
      screen.getByRole('button', {
        name: 'Save',
      }),
    )

    expect(
      await screen.findByRole('textbox', {
        name: 'Display name',
      }),
    ).toBeInTheDocument()
    expect(
      screen.getByRole('alert'),
    ).toHaveTextContent(
      'Account update failed',
    )
  })
})

describe('AccountProfileDialog dismissal', () => {
  it('closes through its close button', async () => {
    const userInteraction = userEvent.setup()
    const onClose = vi.fn()

    render(
      <AccountProfileDialog
        user={user}
        onClose={onClose}
        onLogout={vi.fn()}
      />,
    )

    await userInteraction.click(
      screen.getByRole('button', {
        name: 'Close account profile',
      }),
    )

    expect(onClose).toHaveBeenCalledOnce()
  })

  it('closes when the backdrop receives a pointer action', () => {
    const onClose = vi.fn()

    render(
      <AccountProfileDialog
        user={user}
        onClose={onClose}
        onLogout={vi.fn()}
      />,
    )

    const dialog = screen.getByRole('dialog')
    const backdrop = dialog.parentElement

    expect(backdrop).not.toBeNull()

    fireEvent.mouseDown(backdrop as HTMLElement)

    expect(onClose).toHaveBeenCalledOnce()
  })

  it('does not close when the dialog surface receives a pointer action', () => {
    const onClose = vi.fn()

    render(
      <AccountProfileDialog
        user={user}
        onClose={onClose}
        onLogout={vi.fn()}
      />,
    )

    fireEvent.mouseDown(
      screen.getByRole('dialog'),
    )

    expect(onClose).not.toHaveBeenCalled()
  })

  it('closes when Escape is pressed', () => {
    const onClose = vi.fn()

    render(
      <AccountProfileDialog
        user={user}
        onClose={onClose}
        onLogout={vi.fn()}
      />,
    )

    fireEvent.keyDown(window, {
      key: 'Escape',
    })

    expect(onClose).toHaveBeenCalledOnce()
  })
})

describe('AccountProfileDialog keyboard and account actions', () => {
  it('contains keyboard focus within the available dialog actions', () => {
    render(
      <AccountProfileDialog
        user={user}
        onClose={vi.fn()}
        onLogout={vi.fn()}
      />,
    )

    const dialog = screen.getByRole('dialog')
    const closeButton = screen.getByRole(
      'button',
      {
        name: 'Close account profile',
      },
    )
    const logoutButton = screen.getByRole(
      'button',
      {
        name: 'Log out',
      },
    )

    closeButton.focus()

    fireEvent.keyDown(dialog, {
      key: 'Tab',
      shiftKey: true,
    })

    expect(logoutButton).toHaveFocus()

    fireEvent.keyDown(dialog, {
      key: 'Tab',
    })

    expect(closeButton).toHaveFocus()
  })

  it('returns focus to the previously active control after unmounting', () => {
    const previousControl =
      document.createElement('button')

    previousControl.textContent = 'Open account'
    document.body.append(previousControl)
    previousControl.focus()

    const { unmount } = render(
      <AccountProfileDialog
        user={user}
        onClose={vi.fn()}
        onLogout={vi.fn()}
      />,
    )

    expect(previousControl).not.toHaveFocus()

    unmount()

    expect(previousControl).toHaveFocus()

    previousControl.remove()
  })

  it('calls the shared logout action', async () => {
    const userInteraction = userEvent.setup()
    const onLogout = vi.fn()

    render(
      <AccountProfileDialog
        user={user}
        onClose={vi.fn()}
        onLogout={onLogout}
      />,
    )

    await userInteraction.click(
      screen.getByRole('button', {
        name: 'Log out',
      }),
    )

    expect(onLogout).toHaveBeenCalledOnce()
  })
})
