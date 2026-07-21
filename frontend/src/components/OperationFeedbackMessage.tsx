import type { OperationFeedback } from '../hooks/useOperationFeedback'

type OperationFeedbackMessageProps = {
  feedback: OperationFeedback | null
}

/**
 * Displays an inline operation error near the controls that caused it.
 *
 * Success feedback is rendered once at the application level so every success
 * popup appears in the same viewport location without overlapping.
 */
export function OperationFeedbackMessage({
  feedback,
}: OperationFeedbackMessageProps) {
  if (!feedback) {
    return null
  }

  return (
    <p className="form-error" role="alert">
      {feedback.message.trim().replace(/\.+$/, '')}
    </p>
  )
}
