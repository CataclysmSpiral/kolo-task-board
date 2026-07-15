import { useEffect, useState } from 'react'

const DEFAULT_SUCCESS_DURATION_MILLIS = 5000

export type OperationFeedback =
  | { type: 'success'; message: string }
  | { type: 'error'; message: string }

type UseOperationFeedbackResult = {
  feedback: OperationFeedback | null
  showSuccess: (message: string) => void
  showError: (message: string) => void
  clearFeedback: () => void
}

/**
 * Manages accessible operation feedback with a consistent lifecycle.
 *
 * Success messages disappear automatically after a short delay. Errors remain
 * visible until the user retries, edits the relevant input, or another
 * operation replaces the feedback.
 */
export function useOperationFeedback(
  successDurationMillis = DEFAULT_SUCCESS_DURATION_MILLIS,
): UseOperationFeedbackResult {
  const [feedback, setFeedback] =
    useState<OperationFeedback | null>(null)

  useEffect(() => {
    if (feedback?.type !== 'success') {
      return undefined
    }

    const timeoutId = window.setTimeout(() => {
      setFeedback(null)
    }, successDurationMillis)

    return () => {
      window.clearTimeout(timeoutId)
    }
  }, [feedback, successDurationMillis])

  function showSuccess(message: string) {
    setFeedback({
      type: 'success',
      message,
    })
  }

  function showError(message: string) {
    setFeedback({
      type: 'error',
      message,
    })
  }

  function clearFeedback() {
    setFeedback(null)
  }

  return {
    feedback,
    showSuccess,
    showError,
    clearFeedback,
  }
}
