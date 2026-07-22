import {
  useEffect,
  useRef,
  useState,
  type KeyboardEvent,
  type MouseEvent,
} from 'react'
import { createPortal } from 'react-dom'

const DEMO_PASSWORD = 'KoloDemo123!'

const demoAccounts = [
  {
    role: 'Workspace owner',
    description:
      'Explore the shared release workspace and private owner planning',
    email: 'owner@kolo.local',
  },
  {
    role: 'Collaborator',
    description:
      'Work in the shared workspace without owner-only controls',
    email: 'collaborator@kolo.local',
  },
] as const

type DemoAccessDialogProps = {
  onClose: () => void
}

type CopyStatus = {
  key: string
  message: string
} | null

function getFocusableElements(
  container: HTMLElement,
): HTMLElement[] {
  return Array.from(
    container.querySelectorAll<HTMLElement>(
      'button:not([disabled]), [href]',
    ),
  )
}

export function DemoAccessDialog({
  onClose,
}: DemoAccessDialogProps) {
  const dialogRef = useRef<HTMLDivElement>(null)
  const closeButtonRef =
    useRef<HTMLButtonElement>(null)
  const returnFocusRef =
    useRef<HTMLElement | null>(null)

  const [copyStatus, setCopyStatus] =
    useState<CopyStatus>(null)

  useEffect(() => {
    returnFocusRef.current =
      document.activeElement instanceof HTMLElement
        ? document.activeElement
        : null

    const previousOverflow =
      document.body.style.overflow

    document.body.style.overflow = 'hidden'
    closeButtonRef.current?.focus()

    function handleEscape(
      event: globalThis.KeyboardEvent,
    ) {
      if (event.key === 'Escape') {
        event.preventDefault()
        onClose()
      }
    }

    window.addEventListener('keydown', handleEscape)

    return () => {
      window.removeEventListener(
        'keydown',
        handleEscape,
      )

      document.body.style.overflow =
        previousOverflow

      returnFocusRef.current?.focus()
    }
  }, [onClose])

  function handleBackdropClick(
    event: MouseEvent<HTMLDivElement>,
  ) {
    if (event.target === event.currentTarget) {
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

  async function copyValue(
    key: string,
    label: string,
    value: string,
  ) {
    try {
      await navigator.clipboard.writeText(value)

      setCopyStatus({
        key,
        message: `${label} copied`,
      })
    } catch {
      setCopyStatus({
        key,
        message: `Could not copy ${label.toLowerCase()}`,
      })
    }
  }

  return createPortal(
    <div
      className="demo-access-backdrop"
      onMouseDown={handleBackdropClick}
    >
      <div
        ref={dialogRef}
        aria-describedby="demo-access-description"
        aria-labelledby="demo-access-title"
        aria-modal="true"
        className="demo-access-dialog"
        role="dialog"
        onKeyDown={handleDialogKeyDown}
        onMouseDown={(event) => {
          event.stopPropagation()
        }}
      >
        <button
          ref={closeButtonRef}
          aria-label="Close demo access"
          className="demo-access-close-button"
          type="button"
          onClick={onClose}
        >
          <span aria-hidden="true">
            ×
          </span>
        </button>

        <header className="demo-access-header">
          <span className="demo-access-eyebrow">
            Prepared workspace
          </span>

          <h2 id="demo-access-title">
            Explore the Kolo demo
          </h2>

          <p id="demo-access-description">
            Use the prepared accounts to explore
            shared boards, real-time task updates,
            activity history, and owner-only
            collaboration controls
          </p>
        </header>

        <div className="demo-access-accounts">
          {demoAccounts.map((account) => {
            const emailKey =
              `${account.email}-email`
            const passwordKey =
              `${account.email}-password`

            const visibleCopyStatus =
              copyStatus?.key === emailKey ||
              copyStatus?.key === passwordKey
                ? copyStatus.message
                : ''

            return (
              <section
                className="demo-access-account"
                key={account.email}
              >
                <div className="demo-access-account-heading">
                  <h3>{account.role}</h3>
                  <p>{account.description}</p>
                </div>

                <dl className="demo-access-credentials">
                  <div>
                    <dt>Email</dt>
                    <dd>
                      <code>{account.email}</code>

                      <button
                        aria-label={`Copy ${account.role} email`}
                        className="demo-access-copy-button"
                        type="button"
                        onClick={() => {
                          void copyValue(
                            emailKey,
                            'Email',
                            account.email,
                          )
                        }}
                      >
                        Copy email
                      </button>
                    </dd>
                  </div>

                  <div>
                    <dt>Password</dt>
                    <dd>
                      <code>{DEMO_PASSWORD}</code>

                      <button
                        aria-label={`Copy ${account.role} password`}
                        className="demo-access-copy-button"
                        type="button"
                        onClick={() => {
                          void copyValue(
                            passwordKey,
                            'Password',
                            DEMO_PASSWORD,
                          )
                        }}
                      >
                        Copy password
                      </button>
                    </dd>
                  </div>
                </dl>

                <span
                  aria-live="polite"
                  className="demo-access-copy-status"
                >
                  {visibleCopyStatus}
                </span>
              </section>
            )
          })}
        </div>

        <div className="demo-access-guidance">
          <p>
            Open the collaborator account in a
            private window or another browser
            profile to experience real-time
            synchronization
          </p>

          <p>
            Demo accounts are available when Kolo
            is started with the repository Docker
            environment
          </p>
        </div>
      </div>
    </div>,
    document.body,
  )
}
