import type { OperationFeedback } from '../hooks/useOperationFeedback'

type OperationFeedbackMessageProps = {
  feedback: OperationFeedback | null
}

/**
 * Displays accessible success or error feedback for a completed operation.
 *
 * Success feedback uses a polite live region so it does not interrupt other
 * assistive-technology announcements. Errors use alert semantics because they
 * require the user's attention.
 */
export function OperationFeedbackMessage({
  feedback,
}: OperationFeedbackMessageProps) {
  if (!feedback) {
    return null
  }

  if (feedback.type === 'error') {
    return (
      <p className="form-error" role="alert">
        {feedback.message}
      </p>
    )
  }

  return (
    <p
      className="form-success"
      role="status"
      aria-live="polite"
    >
      {feedback.message}
    </p>
  )
}
