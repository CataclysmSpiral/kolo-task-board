import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { IconActionButton } from './IconActionButton'

describe('IconActionButton', () => {
  it('renders an accessible edit action', () => {
    render(
      <IconActionButton
        label="Edit task Build task form"
        variant="edit"
        onClick={() => undefined}
      />,
    )

    const button = screen.getByRole('button', {
      name: 'Edit task Build task form',
    })

    expect(button).toHaveClass('icon-action-button', 'edit')
    expect(button).toHaveAttribute(
      'title',
      'Edit task Build task form',
    )
    expect(button.querySelector('svg')).toHaveAttribute(
      'aria-hidden',
      'true',
    )
  })

  it('renders an accessible delete action and calls its handler', () => {
    const handleClick = vi.fn()

    render(
      <IconActionButton
        label="Delete column Review"
        variant="delete"
        onClick={handleClick}
      />,
    )

    const button = screen.getByRole('button', {
      name: 'Delete column Review',
    })

    expect(button).toHaveClass('icon-action-button', 'delete')

    fireEvent.click(button)

    expect(handleClick).toHaveBeenCalledOnce()
  })

  it('prevents interaction while disabled', () => {
    const handleClick = vi.fn()

    render(
      <IconActionButton
        disabled
        label="Deleting task Build task form"
        variant="delete"
        onClick={handleClick}
      />,
    )

    const button = screen.getByRole('button', {
      name: 'Deleting task Build task form',
    })

    expect(button).toBeDisabled()

    fireEvent.click(button)

    expect(handleClick).not.toHaveBeenCalled()
  })
})
