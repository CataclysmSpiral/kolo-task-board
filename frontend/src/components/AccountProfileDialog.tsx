import {
  useEffect,
  useRef,
  type KeyboardEvent,
  type MouseEvent,
} from 'react'
import { createPortal } from 'react-dom'
import type { AuthSession } from '../types/auth'

type AccountProfileDialogProps = {
  user: AuthSession['user']
  onClose: () => void
  onLogout: () => void
}

function CloseIcon() {
  return (
    <svg
      aria-hidden="true"
      className="account-profile-close-icon"
      fill="none"
      viewBox="0 0 24 24"
    >
      <path d="m6 6 12 12M18 6 6 18" />
    </svg>
  )
}

function LogoutIcon() {
  return (
    <svg
      aria-hidden="true"
      className="account-profile-logout-icon"
      fill="none"
      viewBox="0 0 24 24"
    >
      <path d="M10 4H6a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h4" />
      <path d="M14 8l4 4-4 4" />
      <path d="M8 12h10" />
    </svg>
  )
}

function getFocusableElements(
  container: HTMLElement,
): HTMLElement[] {
  return Array.from(
    container.querySelectorAll<HTMLElement>(
      'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled])',
    ),
  ).filter(
    (element) =>
      element.getAttribute('aria-hidden') !== 'true',
  )
}

export function AccountProfileDialog({
  user,
  onClose,
  onLogout,
}: AccountProfileDialogProps) {
  const dialogRef = useRef<HTMLDivElement>(null)
  const closeButtonRef =
    useRef<HTMLButtonElement>(null)
  const returnFocusRef =
    useRef<HTMLElement | null>(null)
  const shouldRestoreFocusRef = useRef(true)

  const avatarInitial =
    user.displayName.trim().charAt(0).toUpperCase() ||
    user.email.trim().charAt(0).toUpperCase() ||
    '?'

  useEffect(() => {
    returnFocusRef.current =
      document.activeElement instanceof HTMLElement
        ? document.activeElement
        : null

    const previousOverflow =
      document.body.style.overflow

    document.body.style.overflow = 'hidden'
    closeButtonRef.current?.focus()

    function handleEscape(event: globalThis.KeyboardEvent) {
      if (event.key === 'Escape') {
        event.preventDefault()
        shouldRestoreFocusRef.current = false
        onClose()
      }
    }

    window.addEventListener(
      'keydown',
      handleEscape,
    )

    return () => {
      window.removeEventListener(
        'keydown',
        handleEscape,
      )
      document.body.style.overflow =
        previousOverflow

      if (shouldRestoreFocusRef.current) {
        returnFocusRef.current?.focus()
      }
    }
  }, [onClose])

  function handleBackdropClick(
    event: MouseEvent<HTMLDivElement>,
  ) {
    if (event.target === event.currentTarget) {
      shouldRestoreFocusRef.current = false
      onClose()
    }
  }

  function handleDialogKeyDown(
    event: KeyboardEvent<HTMLDivElement>,
  ) {
    if (event.key !== 'Tab') {
      return
    }

    const dialog = dialogRef.current

    if (!dialog) {
      return
    }

    const focusableElements =
      getFocusableElements(dialog)

    if (focusableElements.length === 0) {
      event.preventDefault()
      return
    }

    const firstElement = focusableElements[0]
    const lastElement =
      focusableElements[
        focusableElements.length - 1
      ]

    if (
      event.shiftKey &&
      document.activeElement === firstElement
    ) {
      event.preventDefault()
      lastElement.focus()
      return
    }

    if (
      !event.shiftKey &&
      document.activeElement === lastElement
    ) {
      event.preventDefault()
      firstElement.focus()
    }
  }

  return createPortal(
    <div
      className="account-profile-backdrop"
      onMouseDown={handleBackdropClick}
    >
      <div
        ref={dialogRef}
        aria-labelledby="account-profile-title"
        aria-modal="true"
        className="account-profile-dialog"
        role="dialog"
        onKeyDown={handleDialogKeyDown}
        onMouseDown={(event) =>
          event.stopPropagation()
        }
      >
        <button
          ref={closeButtonRef}
          aria-label="Close account profile"
          className="account-profile-close"
          type="button"
          onPointerDown={() => {
            shouldRestoreFocusRef.current = false
          }}
          onClick={onClose}
        >
          <CloseIcon />
        </button>

        <div className="account-profile-identity">
          <div
            aria-hidden="true"
            className="account-profile-avatar"
          >
            {avatarInitial}
          </div>

          <div className="account-profile-copy">
            <p className="account-profile-eyebrow">
              Account
            </p>

            <h2 id="account-profile-title">
              {user.displayName}
            </h2>

            <p className="account-profile-email">
              {user.email}
            </p>
          </div>
        </div>

        <div className="account-profile-divider" />

        <div className="account-profile-detail">
          <div>
            <span className="account-profile-detail-label">
              Display name
            </span>

            <strong>
              {user.displayName}
            </strong>
          </div>

          <div className="account-profile-change-control">
            <button
              disabled
              className="account-profile-change-button"
              type="button"
            >
              Change
            </button>

            <span className="account-profile-coming-soon">
              Coming soon
            </span>
          </div>
        </div>

        <button
          className="account-profile-logout"
          type="button"
          onClick={onLogout}
        >
          <LogoutIcon />
          <span>Log out</span>
        </button>
      </div>
    </div>,
    document.body,
  )
}
