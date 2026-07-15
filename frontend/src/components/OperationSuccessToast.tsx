import type {
  OperationSuccessNotification,
  OperationSuccessVariant,
} from '../api/operationSuccess'

type OperationSuccessToastProps = {
  notification: OperationSuccessNotification | null
}

function OperationIcon({
  variant,
}: {
  variant: OperationSuccessVariant
}) {
  if (variant === 'create') {
    return (
      <svg
        aria-hidden="true"
        className="operation-feedback-toast-svg"
        fill="none"
        viewBox="0 0 24 24"
      >
        <path d="M12 5v14M5 12h14" />
      </svg>
    )
  }

  if (variant === 'update') {
    return (
      <svg
        aria-hidden="true"
        className="operation-feedback-toast-svg"
        fill="none"
        viewBox="0 0 24 24"
      >
        <path d="m5 12 4 4L19 6" />
      </svg>
    )
  }

  if (variant === 'move') {
    return (
      <svg
        aria-hidden="true"
        className="operation-feedback-toast-svg"
        fill="none"
        viewBox="0 0 24 24"
      >
        <path d="M5 12h14M14 7l5 5-5 5" />
      </svg>
    )
  }

  return (
    <svg
      aria-hidden="true"
      className="operation-feedback-toast-svg"
      fill="none"
      viewBox="0 0 24 24"
    >
      <path d="M4 7h16M9 7V4h6v3M7 7l1 13h8l1-13M10 11v5M14 11v5" />
    </svg>
  )
}

/**
 * Renders the single application-level operation success popup.
 *
 * The semantic variant controls the icon and restrained color treatment.
 * App owns this component so only one success popup can be visible at once.
 */
export function OperationSuccessToast({
  notification,
}: OperationSuccessToastProps) {
  if (!notification) {
    return null
  }

  return (
    <div
      className={`operation-feedback-toast ${notification.variant}`}
      role="status"
      aria-live="polite"
      aria-atomic="true"
    >
      <span
        aria-hidden="true"
        className="operation-feedback-toast-icon"
      >
        <OperationIcon variant={notification.variant} />
      </span>

      <span className="operation-feedback-toast-message">
        {notification.message}
      </span>
    </div>
  )
}
