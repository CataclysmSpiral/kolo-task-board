import { useEffect, useRef, useState } from 'react'

type BoardWorkspaceNavigationProps = {
  hasSelectedBoard: boolean
  onLogout: () => void
  onOpenAccount?: () => void
  onOpenSearch?: () => void
}

type NavigationDestination =
  | 'boards-section'
  | 'column-workflow-section'
  | 'activity-section'

function navigateToSection(
  destinationId: NavigationDestination,
) {
  const destination =
    document.getElementById(destinationId)

  if (!destination) {
    return
  }

  const prefersReducedMotion = window.matchMedia(
    '(prefers-reduced-motion: reduce)',
  ).matches

  destination.scrollIntoView({
    behavior: prefersReducedMotion
      ? 'auto'
      : 'smooth',
    block: 'start',
  })

  destination.focus({
    preventScroll: true,
  })
}

function AccountIcon() {
  return (
    <svg
      aria-hidden="true"
      className="workspace-navigation-icon"
      fill="none"
      viewBox="0 0 24 24"
    >
      <circle cx="12" cy="7" r="4" />
      <path d="M4 21a8 8 0 0 1 16 0" />
    </svg>
  )
}

function BoardIcon() {
  return (
    <svg
      aria-hidden="true"
      className="workspace-navigation-icon"
      fill="none"
      viewBox="0 0 24 24"
    >
      <rect
        x="3"
        y="4"
        width="18"
        height="16"
        rx="2"
      />
      <path d="M9 4v16" />
      <path d="M6 8h1M6 12h1M6 16h1" />
    </svg>
  )
}

function ColumnsIcon() {
  return (
    <svg
      aria-hidden="true"
      className="workspace-navigation-icon"
      fill="none"
      viewBox="0 0 24 24"
    >
      <rect
        x="3"
        y="4"
        width="18"
        height="16"
        rx="2"
      />
      <path d="M9 4v16M15 4v16" />
    </svg>
  )
}

function SearchIcon() {
  return (
    <svg
      aria-hidden="true"
      className="workspace-navigation-icon"
      fill="none"
      viewBox="0 0 24 24"
    >
      <circle cx="11" cy="11" r="7" />
      <path d="m16 16 5 5" />
    </svg>
  )
}

function ActivityIcon() {
  return (
    <svg
      aria-hidden="true"
      className="workspace-navigation-icon activity"
      fill="none"
      viewBox="0 0 24 24"
    >
      <circle cx="5" cy="5" r="3" />
      <path d="M5 3.5V5l1 1" />
      <path d="M9 7h3a3 3 0 0 1 3 3v1" />
      <circle cx="15" cy="14" r="1.5" />
      <path d="M15 15.5v1a3 3 0 0 1-3 3H9" />
      <circle cx="6" cy="19" r="1.5" />
      <path d="M4.5 19H3" />
    </svg>
  )
}

function LogoutIcon() {
  return (
    <svg
      aria-hidden="true"
      className="workspace-navigation-icon"
      fill="none"
      viewBox="0 0 24 24"
    >
      <path d="M10 4H6a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h4" />
      <path d="M14 8l4 4-4 4" />
      <path d="M8 12h10" />
    </svg>
  )
}

export function BoardWorkspaceNavigation({
  hasSelectedBoard,
  onLogout,
  onOpenAccount,
  onOpenSearch,
}: BoardWorkspaceNavigationProps) {
  const [activeDestination, setActiveDestination] =
    useState<NavigationDestination | null>(null)

  // After a click, the smooth scroll takes a moment to arrive. Until it does,
  // the scroll watcher would report the section the page is still leaving,
  // which makes the active indicator jump back and forth.
  const pendingNavigationRef = useRef<{
    destinationId: NavigationDestination
    expiresAt: number
  } | null>(null)

  const boardRequiredTitle =
    'Select a board first'

  useEffect(() => {
    if (
      !hasSelectedBoard &&
      (
        activeDestination ===
          'column-workflow-section' ||
        activeDestination === 'activity-section'
      )
    ) {
      setActiveDestination(null)
    }
  }, [activeDestination, hasSelectedBoard])

  useEffect(() => {
    let animationFrameId: number | null = null

    function synchronizeActiveDestination() {
      const destinations: NavigationDestination[] = [
        'boards-section',
        'column-workflow-section',
        'activity-section',
      ]

      const availableDestinations = destinations
        .map((destinationId) => {
          const element =
            document.getElementById(destinationId)

          if (!element) {
            return null
          }

          return {
            destinationId,
            top:
              element.getBoundingClientRect().top +
              window.scrollY,
          }
        })
        .filter(
          (
            destination,
          ): destination is {
            destinationId: NavigationDestination
            top: number
          } => destination !== null,
        )
        .sort((first, second) =>
          first.top - second.top
        )

      const viewportAnchor =
        window.scrollY +
        Math.min(
          160,
          window.innerHeight * 0.22,
        )

      const currentDestination =
        availableDestinations.reduce<
          NavigationDestination | null
        >(
          (current, destination) =>
            destination.top <= viewportAnchor
              ? destination.destinationId
              : current,
          null,
        )

      const pendingNavigation =
        pendingNavigationRef.current

      if (pendingNavigation !== null) {
        const hasArrived =
          currentDestination ===
          pendingNavigation.destinationId
        const hasExpired =
          Date.now() > pendingNavigation.expiresAt

        if (!hasArrived && !hasExpired) {
          return
        }

        pendingNavigationRef.current = null
      }

      setActiveDestination(
        (previousDestination) =>
          previousDestination === currentDestination
            ? previousDestination
            : currentDestination,
      )
    }

    function handleViewportChange() {
      if (animationFrameId !== null) {
        window.cancelAnimationFrame(
          animationFrameId,
        )
      }

      animationFrameId =
        window.requestAnimationFrame(() => {
          animationFrameId = null
          synchronizeActiveDestination()
        })
    }

    window.addEventListener(
      'scroll',
      handleViewportChange,
      { passive: true },
    )
    window.addEventListener(
      'resize',
      handleViewportChange,
    )

    handleViewportChange()

    return () => {
      window.removeEventListener(
        'scroll',
        handleViewportChange,
      )
      window.removeEventListener(
        'resize',
        handleViewportChange,
      )

      if (animationFrameId !== null) {
        window.cancelAnimationFrame(
          animationFrameId,
        )
      }
    }
  }, [hasSelectedBoard])

  function handleNavigation(
    destinationId: NavigationDestination,
  ) {
    pendingNavigationRef.current = {
      destinationId,
      expiresAt: Date.now() + 1500,
    }
    setActiveDestination(destinationId)
    navigateToSection(destinationId)
  }

  return (
    <nav
      className="workspace-navigation"
      aria-label="Workspace navigation"
    >
      <div className="workspace-navigation-list">
        <button
          className="workspace-navigation-item"
          type="button"
          onClick={onOpenAccount}
        >
          <AccountIcon />
          <span className="workspace-navigation-label">
            Account
          </span>
        </button>

        <button
          className={[
            'workspace-navigation-item',
            activeDestination === 'boards-section'
              ? 'active'
              : null,
          ]
            .filter(Boolean)
            .join(' ')}
          aria-current={
            activeDestination === 'boards-section'
              ? 'location'
              : undefined
          }
          type="button"
          onClick={() =>
            handleNavigation('boards-section')
          }
        >
          <BoardIcon />
          <span className="workspace-navigation-label">
            Boards
          </span>
        </button>

        <button
          className={[
            'workspace-navigation-item',
            activeDestination ===
            'column-workflow-section'
              ? 'active'
              : null,
          ]
            .filter(Boolean)
            .join(' ')}
          aria-current={
            activeDestination ===
            'column-workflow-section'
              ? 'location'
              : undefined
          }
          disabled={!hasSelectedBoard}
          title={
            hasSelectedBoard
              ? undefined
              : boardRequiredTitle
          }
          type="button"
          onClick={() =>
            handleNavigation(
              'column-workflow-section',
            )
          }
        >
          <ColumnsIcon />
          <span className="workspace-navigation-label">
            Columns
          </span>
        </button>

        <button
          className="workspace-navigation-item"
          type="button"
          onClick={onOpenSearch}
        >
          <SearchIcon />
          <span className="workspace-navigation-label">
            Search
          </span>
        </button>

        <button
          className={[
            'workspace-navigation-item',
            activeDestination === 'activity-section'
              ? 'active'
              : null,
          ]
            .filter(Boolean)
            .join(' ')}
          aria-current={
            activeDestination === 'activity-section'
              ? 'location'
              : undefined
          }
          disabled={!hasSelectedBoard}
          title={
            hasSelectedBoard
              ? undefined
              : boardRequiredTitle
          }
          type="button"
          onClick={() =>
            handleNavigation('activity-section')
          }
        >
          <ActivityIcon />
          <span className="workspace-navigation-label">
            Activity
          </span>
        </button>

        <button
          className="workspace-navigation-item logout"
          type="button"
          onClick={onLogout}
        >
          <LogoutIcon />
          <span className="workspace-navigation-label">
            Logout
          </span>
        </button>
      </div>
    </nav>
  )
}
