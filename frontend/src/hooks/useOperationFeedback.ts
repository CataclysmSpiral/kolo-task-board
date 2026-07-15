import { useState } from 'react'
import {
  showOperationSuccess,
  type OperationSuccessVariant,
} from '../api/operationSuccess'

export type OperationFeedback = {
  type: 'error'
  message: string
}

type UseOperationFeedbackResult = {
  feedback: OperationFeedback | null
  showSuccess: (
    message: string,
    variant: OperationSuccessVariant,
  ) => void
  showError: (message: string) => void
  clearFeedback: () => void
}

/**
 * Keeps errors inline while routing success feedback to the single
 * application-level popup.
 */
export function useOperationFeedback(): UseOperationFeedbackResult {
  const [feedback, setFeedback] =
    useState<OperationFeedback | null>(null)

  function showSuccess(
    message: string,
    variant: OperationSuccessVariant,
  ) {
    setFeedback(null)
    showOperationSuccess(message, variant)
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
