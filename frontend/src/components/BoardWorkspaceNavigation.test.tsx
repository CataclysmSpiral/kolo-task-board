import {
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
import { BoardWorkspaceNavigation } from './BoardWorkspaceNavigation'

const originalMatchMedia = window.matchMedia

function mockReducedMotion(matches: boolean) {
  Object.defineProperty(window, 'matchMedia', {
    configurable: true,
    writable: true,
    value: vi.fn().mockImplementation(() => ({
      matches,
      media: '(prefers-reduced-motion: reduce)',
      onchange: null,
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
      addListener: vi.fn(),
      removeListener: vi.fn(),
      dispatchEvent: vi.fn(),
    })),
  })
}

beforeEach(() => {
  mockReducedMotion(false)
})

afterEach(() => {
  document.body.innerHTML = ''

  Object.defineProperty(window, 'matchMedia', {
    configurable: true,
    writable: true,
    value: originalMatchMedia,
  })

  vi.restoreAllMocks()
})

describe('BoardWorkspaceNavigation', () => {
  it('renders the six workspace actions in the approved order', () => {
    render(
      <BoardWorkspaceNavigation
        hasSelectedBoard={false}
        onLogout={() => undefined}
      />,
    )

    const buttons = screen.getAllByRole('button')

    expect(buttons).toHaveLength(6)
    expect(buttons.map((button) =>
      button.textContent?.trim(),
    )).toEqual([
      'Account',
      'Boards',
      'Columns',
      'Search',
      'Activity',
      'Logout',
    ])
  })

  it('keeps Search available while board-dependent actions are disabled', () => {
    render(
      <BoardWorkspaceNavigation
        hasSelectedBoard={false}
        onLogout={() => undefined}
      />,
    )

    expect(
      screen.getByRole('button', {
        name: 'Columns',
      }),
    ).toBeDisabled()
    expect(
      screen.getByRole('button', {
        name: 'Search',
      }),
    ).toBeEnabled()
    expect(
      screen.getByRole('button', {
        name: 'Activity',
      }),
    ).toBeDisabled()

    expect(
      screen.getByRole('button', {
        name: 'Columns',
      }),
    ).toHaveAttribute(
      'title',
      'Select a board first',
    )
    expect(
      screen.getByRole('button', {
        name: 'Search',
      }),
    ).not.toHaveAttribute('title')
  })

  it('enables Columns and Activity when a board is selected', () => {
    render(
      <BoardWorkspaceNavigation
        hasSelectedBoard
        onLogout={() => undefined}
      />,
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
    expect(
      screen.getByRole('button', {
        name: 'Search',
      }),
    ).toBeEnabled()
  })

  it('scrolls to and focuses a destination', async () => {
    const user = userEvent.setup()
    const destination =
      document.createElement('section')
    const scrollIntoView = vi.fn()
    const focus = vi.fn()

    destination.id = 'boards-section'

    Object.defineProperties(destination, {
      scrollIntoView: {
        configurable: true,
        value: scrollIntoView,
      },
      focus: {
        configurable: true,
        value: focus,
      },
    })

    document.body.append(destination)

    render(
      <BoardWorkspaceNavigation
        hasSelectedBoard={false}
        onLogout={() => undefined}
      />,
    )

    await user.click(
      screen.getByRole('button', {
        name: 'Boards',
      }),
    )

    expect(scrollIntoView).toHaveBeenCalledWith({
      behavior: 'smooth',
      block: 'start',
    })
    expect(focus).toHaveBeenCalledWith({
      preventScroll: true,
    })
  })

  it('opens the account profile through the Account action', async () => {
    const user = userEvent.setup()
    const onOpenAccount = vi.fn()

    render(
      <BoardWorkspaceNavigation
        hasSelectedBoard={false}
        onLogout={() => undefined}
        onOpenAccount={onOpenAccount}
      />,
    )

    const accountButton = screen.getByRole(
      'button',
      {
        name: 'Account',
      },
    )

    await user.click(accountButton)

    expect(onOpenAccount).toHaveBeenCalledOnce()
    expect(accountButton).not.toHaveAttribute(
      'aria-current',
    )
    expect(accountButton).not.toHaveClass(
      'active',
    )
  })

  it('opens workspace Search through the Search action', async () => {
    const user = userEvent.setup()
    const onOpenSearch = vi.fn()

    render(
      <BoardWorkspaceNavigation
        hasSelectedBoard={false}
        onLogout={() => undefined}
        onOpenSearch={onOpenSearch}
      />,
    )

    const searchButton = screen.getByRole(
      'button',
      {
        name: 'Search',
      },
    )

    await user.click(searchButton)

    expect(onOpenSearch).toHaveBeenCalledOnce()
    expect(searchButton).not.toHaveClass(
      'active',
    )
    expect(searchButton).not.toHaveAttribute(
      'aria-current',
    )
  })

  it('calls the existing logout callback', async () => {
    const user = userEvent.setup()
    const onLogout = vi.fn()

    render(
      <BoardWorkspaceNavigation
        hasSelectedBoard={false}
        onLogout={onLogout}
      />,
    )

    await user.click(
      screen.getByRole('button', {
        name: 'Logout',
      }),
    )

    expect(onLogout).toHaveBeenCalledOnce()
  })

  it('does nothing safely when a destination is unavailable', async () => {
    const user = userEvent.setup()

    render(
      <BoardWorkspaceNavigation
        hasSelectedBoard={false}
        onLogout={() => undefined}
      />,
    )

    await expect(
      user.click(
        screen.getByRole('button', {
          name: 'Boards',
        }),
      ),
    ).resolves.toBeUndefined()
  })
  it('marks the current destination and transfers the active state', async () => {
    const user = userEvent.setup()

    vi.spyOn(
      window,
      'requestAnimationFrame',
    ).mockImplementation(() => 1)

    for (const destinationId of [
      'boards-section',
      'column-workflow-section',
    ]) {
      const destination =
        document.createElement('section')

      destination.id = destinationId

      Object.defineProperties(destination, {
        scrollIntoView: {
          configurable: true,
          value: vi.fn(),
        },
        focus: {
          configurable: true,
          value: vi.fn(),
        },
      })

      document.body.append(destination)
    }

    render(
      <BoardWorkspaceNavigation
        hasSelectedBoard
        onLogout={() => undefined}
      />,
    )

    const boardsButton = screen.getByRole('button', {
      name: 'Boards',
    })
    const columnsButton = screen.getByRole('button', {
      name: 'Columns',
    })

    await user.click(boardsButton)

    expect(boardsButton).toHaveClass('active')
    expect(boardsButton).toHaveAttribute(
      'aria-current',
      'location',
    )
    expect(columnsButton).not.toHaveClass('active')

    await user.click(columnsButton)

    expect(columnsButton).toHaveClass('active')
    expect(columnsButton).toHaveAttribute(
      'aria-current',
      'location',
    )
    expect(boardsButton).not.toHaveClass('active')
    expect(boardsButton).not.toHaveAttribute(
      'aria-current',
    )
    expect(
      screen.getAllByRole('button').filter(
        (button) =>
          button.getAttribute('aria-current') ===
          'location',
      ),
    ).toHaveLength(1)
  })

  it('clears a board-dependent active destination when selection disappears', async () => {
    const user = userEvent.setup()
    const destination =
      document.createElement('section')

    destination.id = 'activity-section'

    Object.defineProperties(destination, {
      scrollIntoView: {
        configurable: true,
        value: vi.fn(),
      },
      focus: {
        configurable: true,
        value: vi.fn(),
      },
    })

    document.body.append(destination)

    const { rerender } = render(
      <BoardWorkspaceNavigation
        hasSelectedBoard
        onLogout={() => undefined}
      />,
    )

    const activityButton = screen.getByRole('button', {
      name: 'Activity',
    })

    await user.click(activityButton)

    expect(activityButton).toHaveClass('active')
    expect(activityButton).toHaveAttribute(
      'aria-current',
      'location',
    )

    rerender(
      <BoardWorkspaceNavigation
        hasSelectedBoard={false}
        onLogout={() => undefined}
      />,
    )

    expect(
      screen.getByRole('button', {
        name: 'Activity',
      }),
    ).toBeDisabled()
    expect(
      screen.getByRole('button', {
        name: 'Activity',
      }),
    ).not.toHaveClass('active')
    expect(
      screen.getByRole('button', {
        name: 'Activity',
      }),
    ).not.toHaveAttribute('aria-current')
  })

  it('does not mark Logout as a navigation destination', async () => {
    const user = userEvent.setup()
    const onLogout = vi.fn()

    render(
      <BoardWorkspaceNavigation
        hasSelectedBoard
        onLogout={onLogout}
      />,
    )

    const logoutButton = screen.getByRole('button', {
      name: 'Logout',
    })

    await user.click(logoutButton)

    expect(onLogout).toHaveBeenCalledOnce()
    expect(logoutButton).not.toHaveClass('active')
    expect(logoutButton).not.toHaveAttribute(
      'aria-current',
    )
  })

  it('tracks scroll-based destinations without treating Account as a location', () => {
    let simulatedScrollOffset = 0

    vi.spyOn(
      window,
      'requestAnimationFrame',
    ).mockImplementation((callback) => {
      callback(0)
      return 1
    })

    const destinationPositions = [
      {
        id: 'boards-section',
        top: 100,
      },
      {
        id: 'column-workflow-section',
        top: 600,
      },
    ]

    for (const destinationPosition of destinationPositions) {
      const destination =
        document.createElement('section')

      destination.id = destinationPosition.id

      Object.defineProperty(
        destination,
        'getBoundingClientRect',
        {
          configurable: true,
          value: () => ({
            top:
              destinationPosition.top -
              simulatedScrollOffset,
            right: 0,
            bottom: 0,
            left: 0,
            width: 0,
            height: 0,
            x: 0,
            y: 0,
            toJSON: () => ({}),
          }),
        },
      )

      document.body.append(destination)
    }

    render(
      <BoardWorkspaceNavigation
        hasSelectedBoard
        onLogout={() => undefined}
        onOpenAccount={vi.fn()}
      />,
    )

    const accountButton = screen.getByRole(
      'button',
      {
        name: 'Account',
      },
    )
    const boardsButton = screen.getByRole(
      'button',
      {
        name: 'Boards',
      },
    )
    const columnsButton = screen.getByRole(
      'button',
      {
        name: 'Columns',
      },
    )

    expect(accountButton).not.toHaveClass(
      'active',
    )
    expect(accountButton).not.toHaveAttribute(
      'aria-current',
    )
    expect(boardsButton).toHaveClass('active')
    expect(boardsButton).toHaveAttribute(
      'aria-current',
      'location',
    )
    expect(columnsButton).not.toHaveClass(
      'active',
    )

    simulatedScrollOffset = 650
    fireEvent.scroll(window)

    expect(accountButton).not.toHaveClass(
      'active',
    )
    expect(accountButton).not.toHaveAttribute(
      'aria-current',
    )
    expect(boardsButton).not.toHaveClass(
      'active',
    )
    expect(boardsButton).not.toHaveAttribute(
      'aria-current',
    )
    expect(columnsButton).toHaveClass('active')
    expect(columnsButton).toHaveAttribute(
      'aria-current',
      'location',
    )

    expect(
      screen.getAllByRole('button').filter(
        (button) =>
          button.getAttribute('aria-current') ===
          'location',
      ),
    ).toHaveLength(1)
  })

})

describe('BoardWorkspaceNavigation click then scroll', () => {
  function mountSections(getScrollOffset: () => number) {
    for (const { id, top } of [
      { id: 'boards-section', top: 100 },
      { id: 'column-workflow-section', top: 600 },
    ]) {
      const section = document.createElement('section')

      section.id = id

      Object.defineProperties(section, {
        getBoundingClientRect: {
          configurable: true,
          value: () => ({
            top: top - getScrollOffset(),
            right: 0,
            bottom: 0,
            left: 0,
            width: 0,
            height: 0,
            x: 0,
            y: 0,
            toJSON: () => ({}),
          }),
        },
        scrollIntoView: {
          configurable: true,
          value: vi.fn(),
        },
        focus: {
          configurable: true,
          value: vi.fn(),
        },
      })

      document.body.append(section)
    }
  }

  it('keeps the clicked destination active while the smooth scroll is still arriving', () => {
    let simulatedScrollOffset = 0

    vi.spyOn(
      window,
      'requestAnimationFrame',
    ).mockImplementation((callback) => {
      callback(0)
      return 1
    })

    mountSections(() => simulatedScrollOffset)

    render(
      <BoardWorkspaceNavigation
        hasSelectedBoard
        onLogout={() => undefined}
      />,
    )

    const boardsButton = screen.getByRole('button', {
      name: 'Boards',
    })
    const columnsButton = screen.getByRole('button', {
      name: 'Columns',
    })

    expect(boardsButton).toHaveClass('active')

    fireEvent.click(columnsButton)

    // The page has not moved yet, so the scroll watcher still reports Boards.
    fireEvent.scroll(window)

    expect(columnsButton).toHaveClass('active')
    expect(boardsButton).not.toHaveClass('active')

    // The smooth scroll arrives at Columns.
    simulatedScrollOffset = 650
    fireEvent.scroll(window)

    expect(columnsButton).toHaveClass('active')
    expect(boardsButton).not.toHaveClass('active')

    // After arriving, manual scrolling is followed again.
    simulatedScrollOffset = 0
    fireEvent.scroll(window)

    expect(boardsButton).toHaveClass('active')
    expect(columnsButton).not.toHaveClass('active')
  })

  it('follows the page again once the safety timeout has passed', () => {
    const now = vi
      .spyOn(Date, 'now')
      .mockReturnValue(10_000)

    vi.spyOn(
      window,
      'requestAnimationFrame',
    ).mockImplementation((callback) => {
      callback(0)
      return 1
    })

    // The page never moves, so the click target is never reached.
    mountSections(() => 0)

    render(
      <BoardWorkspaceNavigation
        hasSelectedBoard
        onLogout={() => undefined}
      />,
    )

    const boardsButton = screen.getByRole('button', {
      name: 'Boards',
    })
    const columnsButton = screen.getByRole('button', {
      name: 'Columns',
    })

    fireEvent.click(columnsButton)
    fireEvent.scroll(window)

    expect(columnsButton).toHaveClass('active')

    now.mockReturnValue(10_000 + 1_501)
    fireEvent.scroll(window)

    expect(boardsButton).toHaveClass('active')
    expect(columnsButton).not.toHaveClass('active')
  })
})
