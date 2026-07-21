import { render, screen } from '@testing-library/react'
import {
  describe,
  expect,
  it,
} from 'vitest'
import { OperationFeedbackMessage } from './OperationFeedbackMessage'

describe('OperationFeedbackMessage', () => {
  it('renders nothing when there is no inline error', () => {
    const { container } = render(
      <OperationFeedbackMessage feedback={null} />,
    )

    expect(container).toBeEmptyDOMElement()
  })

  it('renders the error inline with alert semantics', () => {
    render(
      <OperationFeedbackMessage
        feedback={{
          type: 'error',
          message: 'Member email is required.',
        }}
      />,
    )

    const alert = screen.getByRole('alert')

    expect(alert).toHaveTextContent(
      'Member email is required',
    )
    expect(alert).not.toHaveTextContent(
      'Member email is required.',
    )
    expect(alert).toHaveClass('form-error')
  })

  it('does not render an application success popup', () => {
    render(
      <OperationFeedbackMessage
        feedback={{
          type: 'error',
          message: 'Unable to update the task.',
        }}
      />,
    )

    expect(
      screen.queryByRole('status'),
    ).not.toBeInTheDocument()
    expect(
      document.querySelector('.operation-feedback-toast'),
    ).not.toBeInTheDocument()
  })
})
