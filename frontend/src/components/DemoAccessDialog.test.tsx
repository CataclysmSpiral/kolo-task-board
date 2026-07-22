import {
  fireEvent,
  render,
  screen,
  within,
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

import { DemoAccessDialog } from './DemoAccessDialog'

const writeText = vi.fn()

beforeEach(() => {
  writeText.mockReset()
  writeText.mockResolvedValue(undefined)

  Object.defineProperty(
    navigator,
    'clipboard',
    {
      configurable: true,
      value: {
        writeText,
      },
    },
  )
})

afterEach(() => {
  document.body.style.overflow = ''
  vi.restoreAllMocks()
})

describe('DemoAccessDialog presentation', () => {
  it('presents both prepared accounts and their credentials', () => {
    render(
      <DemoAccessDialog onClose={vi.fn()} />,
    )

    const dialog = screen.getByRole('dialog', {
      name: 'Explore the Kolo demo',
    })

    expect(dialog).toHaveAttribute(
      'aria-modal',
      'true',
    )

    expect(dialog).toHaveTextContent(
      'Prepared workspace',
    )
    expect(dialog).toHaveTextContent(
      'Workspace owner',
    )
    expect(dialog).toHaveTextContent(
      'Collaborator',
    )
    expect(dialog).toHaveTextContent(
      'owner@kolo.local',
    )
    expect(dialog).toHaveTextContent(
      'collaborator@kolo.local',
    )

    expect(
      within(dialog).getAllByText(
        'KoloDemo123!',
      ),
    ).toHaveLength(2)

    expect(dialog).toHaveTextContent(
      'Open the collaborator account in a private window or another browser profile',
    )
    expect(dialog).toHaveTextContent(
      'Demo accounts are available when Kolo is started with the repository Docker environment',
    )
  })

  it('focuses the close button and locks page scrolling', () => {
    document.body.style.overflow = 'auto'

    const { unmount } = render(
      <DemoAccessDialog onClose={vi.fn()} />,
    )

    expect(
      screen.getByRole('button', {
        name: 'Close demo access',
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

describe('DemoAccessDialog copy actions', () => {
  it('copies the owner email and reports success', async () => {
    render(
      <DemoAccessDialog onClose={vi.fn()} />,
    )

    fireEvent.click(
      screen.getByRole('button', {
        name: 'Copy Workspace owner email',
      }),
    )

    expect(writeText).toHaveBeenCalledWith(
      'owner@kolo.local',
    )

    expect(
      await screen.findByText('Email copied'),
    ).toBeVisible()
  })

  it('copies the collaborator password and reports success', async () => {
    render(
      <DemoAccessDialog onClose={vi.fn()} />,
    )

    fireEvent.click(
      screen.getByRole('button', {
        name: 'Copy Collaborator password',
      }),
    )

    expect(writeText).toHaveBeenCalledWith(
      'KoloDemo123!',
    )

    expect(
      await screen.findByText('Password copied'),
    ).toBeVisible()
  })

  it('reports a clipboard failure without closing the dialog', async () => {
    writeText.mockRejectedValueOnce(
      new Error('Clipboard unavailable'),
    )

    render(
      <DemoAccessDialog onClose={vi.fn()} />,
    )

    fireEvent.click(
      screen.getByRole('button', {
        name: 'Copy Collaborator email',
      }),
    )

    expect(
      await screen.findByText(
        'Could not copy email',
      ),
    ).toBeVisible()

    expect(
      screen.getByRole('dialog', {
        name: 'Explore the Kolo demo',
      }),
    ).toBeVisible()
  })
})

describe('DemoAccessDialog dismissal', () => {
  it('closes through the close button', async () => {
    const user = userEvent.setup()
    const onClose = vi.fn()

    render(
      <DemoAccessDialog onClose={onClose} />,
    )

    await user.click(
      screen.getByRole('button', {
        name: 'Close demo access',
      }),
    )

    expect(onClose).toHaveBeenCalledOnce()
  })

  it('closes when the backdrop receives a pointer action', () => {
    const onClose = vi.fn()

    render(
      <DemoAccessDialog onClose={onClose} />,
    )

    const dialog = screen.getByRole('dialog')
    const backdrop = dialog.parentElement

    expect(backdrop).not.toBeNull()

    fireEvent.mouseDown(
      backdrop as HTMLElement,
    )

    expect(onClose).toHaveBeenCalledOnce()
  })

  it('does not close when the dialog surface is selected', () => {
    const onClose = vi.fn()

    render(
      <DemoAccessDialog onClose={onClose} />,
    )

    fireEvent.mouseDown(
      screen.getByRole('dialog'),
    )

    expect(onClose).not.toHaveBeenCalled()
  })

  it('closes when Escape is pressed', () => {
    const onClose = vi.fn()

    render(
      <DemoAccessDialog onClose={onClose} />,
    )

    fireEvent.keyDown(window, {
      key: 'Escape',
    })

    expect(onClose).toHaveBeenCalledOnce()
  })
})

describe('DemoAccessDialog keyboard focus', () => {
  it('contains focus within the dialog actions', () => {
    render(
      <DemoAccessDialog onClose={vi.fn()} />,
    )

    const dialog = screen.getByRole('dialog')
    const closeButton = screen.getByRole(
      'button',
      {
        name: 'Close demo access',
      },
    )
    const lastButton = screen.getByRole(
      'button',
      {
        name: 'Copy Collaborator password',
      },
    )

    closeButton.focus()

    fireEvent.keyDown(dialog, {
      key: 'Tab',
      shiftKey: true,
    })

    expect(lastButton).toHaveFocus()

    fireEvent.keyDown(dialog, {
      key: 'Tab',
    })

    expect(closeButton).toHaveFocus()
  })

  it('returns focus to the previously active control', () => {
    const previousControl =
      document.createElement('button')

    previousControl.textContent = 'Open demo access'
    document.body.append(previousControl)
    previousControl.focus()

    const { unmount } = render(
      <DemoAccessDialog onClose={vi.fn()} />,
    )

    expect(previousControl).not.toHaveFocus()

    unmount()

    expect(previousControl).toHaveFocus()

    previousControl.remove()
  })
})
