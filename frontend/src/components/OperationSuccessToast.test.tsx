import { render, screen } from '@testing-library/react'
import {
  describe,
  expect,
  it,
} from 'vitest'
import { OperationSuccessToast } from './OperationSuccessToast'
import type {
  OperationSuccessNotification,
  OperationSuccessVariant,
} from '../api/operationSuccess'

type ToastExpectation = {
  message: string
  variant: OperationSuccessVariant
  iconPath: string
}

function createNotification(
  message: string,
  variant: OperationSuccessVariant,
): OperationSuccessNotification {
  return {
    id: 1,
    message,
    variant,
  }
}

describe('OperationSuccessToast', () => {
  it('renders nothing when there is no notification', () => {
    const { container } = render(
      <OperationSuccessToast notification={null} />,
    )

    expect(container).toBeEmptyDOMElement()
  })

  it.each<ToastExpectation>([
    {
      message: 'Column created',
      variant: 'create',
      iconPath: 'M12 5v14M5 12h14',
    },
    {
      message: 'Changes saved',
      variant: 'update',
      iconPath: 'm5 12 4 4L19 6',
    },
    {
      message: 'Task moved to In Progress',
      variant: 'move',
      iconPath: 'M5 12h14M14 7l5 5-5 5',
    },
    {
      message: 'Member removed',
      variant: 'delete',
      iconPath:
        'M4 7h16M9 7V4h6v3M7 7l1 13h8l1-13M10 11v5M14 11v5',
    },
  ])(
    'renders the $variant semantic notification',
    ({ message, variant, iconPath }) => {
      render(
        <OperationSuccessToast
          notification={createNotification(
            message,
            variant,
          )}
        />,
      )

      const toast = screen.getByRole('status')

      expect(toast).toHaveTextContent(message)
      expect(toast).toHaveClass(
        'operation-feedback-toast',
        variant,
      )
      expect(toast).toHaveAttribute(
        'aria-live',
        'polite',
      )
      expect(toast).toHaveAttribute(
        'aria-atomic',
        'true',
      )

      const icon = toast.querySelector(
        '.operation-feedback-toast-svg',
      )
      const path = icon?.querySelector('path')

      expect(icon).toBeInTheDocument()
      expect(icon).toHaveAttribute(
        'aria-hidden',
        'true',
      )
      expect(path).toHaveAttribute('d', iconPath)
    },
  )
})
