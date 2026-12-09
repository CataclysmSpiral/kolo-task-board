import {
  useEffect,
  useId,
  useRef,
  type KeyboardEvent,
  type MouseEvent,
  type ReactNode,
} from 'react'
import { createPortal } from 'react-dom'

type ConfirmationDialogProps = {
  title: string
  description: ReactNode
  warning?: string
  confirmLabel: string
  confirmingLabel: string
  isConfirming?: boolean
  onCancel: () => void
  onConfirm: () => void
}

function getFocusableElements(
  container: HTMLElement,
): HTMLElement[] {
  return Array.from(
    container.querySelectorAll<HTMLElement>(
      'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])',
    ),
  ).filter(
    (element) =>
      element.getAttribute('aria-hidden') !== 'true',
  )
}

function WarningIcon() {
  return (
    <svg
      aria-hidden="true"
      className="confirmation-dialog-warning-icon"
      fill="none"
      viewBox="0 0 24 24"
    >
      <path d="M12 3 2.8 19a1.4 1.4 0 0 0 1.2 2h16a1.4 1.4 0 0 0 1.2-2L12 3Z" />
      <path d="M12 9v5" />
      <path d="M12 17.5h.01" />
    </svg>
  )
}

export function ConfirmationDialog({
  title,
  description,
  warning,
  confirmLabel,
  confirmingLabel,
  isConfirming = false,
  onCancel,
  onConfirm,
}: ConfirmationDialogProps) {
  const titleId = useId()
  const descriptionId = useId()
  const warningId = useId()
  const dialogRef = useRef<HTMLDivElement>(null)
  const cancelButtonRef =
    useRef<HTMLButtonElement>(null)
  const returnFocusRef =
    useRef<HTMLElement | null>(null)

  useEffect(() => {
    returnFocusRef.current =
      document.activeElement instanceof HTMLElement
        ? document.activeElement
        : null

    const previousOverflow =
      document.body.style.overflow

    document.body.style.overflow = 'hidden'
    cancelButtonRef.current?.focus()

    return () => {
      document.body.style.overflow =
        previousOverflow
      returnFocusRef.current?.focus()
    }
  }, [])

  useEffect(() => {
    function handleEscape(
      event: globalThis.KeyboardEvent,
    ) {
      if (
        event.key === 'Escape' &&
        !isConfirming
      ) {
        event.preventDefault()
        onCancel()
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
    }
  }, [isConfirming, onCancel])

  function handleBackdropMouseDown(
    event: MouseEvent<HTMLDivElement>,
  ) {
    if (
      event.target === event.currentTarget &&
      !isConfirming
    ) {
      onCancel()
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

  const describedBy = warning
    ? `${descriptionId} ${warningId}`
    : descriptionId

  return createPortal(
    <div
      className="confirmation-dialog-backdrop"
      onMouseDown={handleBackdropMouseDown}
    >
      <div
        ref={dialogRef}
        aria-describedby={describedBy}
        aria-labelledby={titleId}
        aria-modal="true"
        className="confirmation-dialog"
        onKeyDown={handleDialogKeyDown}
        role="alertdialog"
      >
        <div className="confirmation-dialog-icon">
          <WarningIcon />
        </div>

        <div className="confirmation-dialog-content">
          <h2 id={titleId}>{title}</h2>

          <div
            className="confirmation-dialog-description"
            id={descriptionId}
          >
            {description}
          </div>

          {warning ? (
            <p
              className="confirmation-dialog-warning"
              id={warningId}
            >
              {warning}
            </p>
          ) : null}
        </div>

        <div className="confirmation-dialog-actions">
          <button
            ref={cancelButtonRef}
            className="confirmation-dialog-cancel"
            disabled={isConfirming}
            onClick={onCancel}
            type="button"
          >
            Cancel
          </button>

          <button
            className="confirmation-dialog-confirm"
            disabled={isConfirming}
            onClick={onConfirm}
            type="button"
          >
            {isConfirming
              ? confirmingLabel
              : confirmLabel}
          </button>
        </div>
      </div>
    </div>,
    document.body,
  )
}
