import { fireEvent, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { useState } from 'react'
import { describe, expect, it, vi } from 'vitest'
import { ConfirmationDialog } from './ConfirmationDialog'

type DialogHarnessProps = {
  onConfirm?: () => void
}

function DialogHarness({
  onConfirm = () => undefined,
}: DialogHarnessProps) {
  const [isOpen, setIsOpen] = useState(false)

  return (
    <>
      <button
        onClick={() => setIsOpen(true)}
        type="button"
      >
        Open confirmation
      </button>

      {isOpen ? (
        <ConfirmationDialog
          confirmLabel="Delete board"
          confirmingLabel="Deleting board..."
          description={
            <p>
              <strong>Release workspace</strong> and all
              contained columns and tasks will be permanently
              deleted
            </p>
          }
          onCancel={() => setIsOpen(false)}
          onConfirm={onConfirm}
          title="Delete board?"
          warning="This action cannot be undone"
        />
      ) : null}
    </>
  )
}

describe('ConfirmationDialog', () => {
  it('renders an accessible alert dialog with specific actions', async () => {
    const user = userEvent.setup()

    render(<DialogHarness />)

    await user.click(
      screen.getByRole('button', {
        name: 'Open confirmation',
      }),
    )

    const dialog = screen.getByRole('alertdialog', {
      name: 'Delete board?',
    })

    expect(dialog).toHaveAttribute('aria-modal', 'true')
    expect(
      screen.getByText('Release workspace'),
    ).toBeInTheDocument()
    expect(
      screen.getByText('This action cannot be undone'),
    ).toBeInTheDocument()
    expect(
      screen.getByRole('button', {
        name: 'Delete board',
      }),
    ).toBeInTheDocument()
  })

  it('places initial focus on the safer Cancel action', async () => {
    const user = userEvent.setup()

    render(<DialogHarness />)

    await user.click(
      screen.getByRole('button', {
        name: 'Open confirmation',
      }),
    )

    expect(
      screen.getByRole('button', {
        name: 'Cancel',
      }),
    ).toHaveFocus()
  })

  it('cancels through the Cancel button and restores focus', async () => {
    const user = userEvent.setup()

    render(<DialogHarness />)

    const trigger = screen.getByRole('button', {
      name: 'Open confirmation',
    })

    await user.click(trigger)
    await user.click(
      screen.getByRole('button', {
        name: 'Cancel',
      }),
    )

    expect(
      screen.queryByRole('alertdialog'),
    ).not.toBeInTheDocument()
    expect(trigger).toHaveFocus()
  })

  it('cancels through Escape and backdrop interaction', async () => {
    const user = userEvent.setup()

    render(<DialogHarness />)

    const trigger = screen.getByRole('button', {
      name: 'Open confirmation',
    })

    await user.click(trigger)
    await user.keyboard('{Escape}')

    expect(
      screen.queryByRole('alertdialog'),
    ).not.toBeInTheDocument()

    await user.click(trigger)

    const dialog = screen.getByRole('alertdialog')
    const backdrop = dialog.parentElement

    expect(backdrop).not.toBeNull()

    fireEvent.mouseDown(backdrop as HTMLElement, {
      target: backdrop,
    })

    expect(
      screen.queryByRole('alertdialog'),
    ).not.toBeInTheDocument()
  })

  it('calls the destructive confirmation callback', async () => {
    const user = userEvent.setup()
    const onConfirm = vi.fn()

    render(<DialogHarness onConfirm={onConfirm} />)

    await user.click(
      screen.getByRole('button', {
        name: 'Open confirmation',
      }),
    )

    await user.click(
      screen.getByRole('button', {
        name: 'Delete board',
      }),
    )

    expect(onConfirm).toHaveBeenCalledTimes(1)
  })

  it('contains keyboard focus within the dialog', async () => {
    const user = userEvent.setup()

    render(<DialogHarness />)

    await user.click(
      screen.getByRole('button', {
        name: 'Open confirmation',
      }),
    )

    const cancelButton = screen.getByRole('button', {
      name: 'Cancel',
    })
    const confirmButton = screen.getByRole('button', {
      name: 'Delete board',
    })

    expect(cancelButton).toHaveFocus()

    await user.tab()
    expect(confirmButton).toHaveFocus()

    await user.tab()
    expect(cancelButton).toHaveFocus()

    await user.tab({ shift: true })
    expect(confirmButton).toHaveFocus()
  })

  it('locks body scrolling while open and restores it on close', async () => {
    const user = userEvent.setup()

    document.body.style.overflow = 'auto'

    render(<DialogHarness />)

    await user.click(
      screen.getByRole('button', {
        name: 'Open confirmation',
      }),
    )

    expect(document.body.style.overflow).toBe('hidden')

    await user.click(
      screen.getByRole('button', {
        name: 'Cancel',
      }),
    )

    expect(document.body.style.overflow).toBe('auto')

    document.body.style.overflow = ''
  })

  it('keeps focus inside the dialog when confirmation starts', async () => {
    const user = userEvent.setup()

    function ConfirmingHarness() {
      const [isOpen, setIsOpen] = useState(false)
      const [isConfirming, setIsConfirming] =
        useState(false)

      return (
        <>
          <button
            onClick={() => setIsOpen(true)}
            type="button"
          >
            Open destructive action
          </button>

          {isOpen ? (
            <ConfirmationDialog
              confirmLabel="Delete task"
              confirmingLabel="Deleting task..."
              description="The task will be permanently deleted"
              isConfirming={isConfirming}
              onCancel={() => setIsOpen(false)}
              onConfirm={() => setIsConfirming(true)}
              title="Delete task?"
            />
          ) : null}
        </>
      )
    }

    render(<ConfirmingHarness />)

    const trigger = screen.getByRole('button', {
      name: 'Open destructive action',
    })

    await user.click(trigger)

    const cancelButton = screen.getByRole('button', {
      name: 'Cancel',
    })

    expect(cancelButton).toHaveFocus()

    await user.click(
      screen.getByRole('button', {
        name: 'Delete task',
      }),
    )

    const progressButton = screen.getByRole('button', {
      name: 'Deleting task...',
    })

    expect(
      screen.getByRole('alertdialog', {
        name: 'Delete task?',
      }),
    ).toBeInTheDocument()
    expect(progressButton).toBeDisabled()
    expect(cancelButton).toBeDisabled()
    expect(trigger).not.toHaveFocus()
    expect(document.body.style.overflow).toBe('hidden')
  })

  it('disables dismissal and shows progress while confirming', () => {
    const onCancel = vi.fn()
    const onConfirm = vi.fn()

    render(
      <ConfirmationDialog
        confirmLabel="Remove member"
        confirmingLabel="Removing member..."
        description="The member will lose access"
        isConfirming
        onCancel={onCancel}
        onConfirm={onConfirm}
        title="Remove board member?"
      />,
    )

    const cancelButton = screen.getByRole('button', {
      name: 'Cancel',
    })
    const confirmButton = screen.getByRole('button', {
      name: 'Removing member...',
    })

    expect(cancelButton).toBeDisabled()
    expect(confirmButton).toBeDisabled()

    fireEvent.keyDown(window, {
      key: 'Escape',
    })

    const dialog = screen.getByRole('alertdialog')
    const backdrop = dialog.parentElement

    fireEvent.mouseDown(backdrop as HTMLElement, {
      target: backdrop,
    })

    expect(onCancel).not.toHaveBeenCalled()
    expect(onConfirm).not.toHaveBeenCalled()
  })
})
