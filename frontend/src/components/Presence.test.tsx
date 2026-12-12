import { act, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { Presence } from './Presence'

describe('Presence', () => {
  afterEach(() => {
    vi.useRealTimers()
    Reflect.deleteProperty(window, 'matchMedia')
  })

  it('keeps removed children inert until the exit has finished', () => {
    vi.useFakeTimers()

    const { rerender } = render(
      <Presence>
        <p>Dialog body</p>
      </Presence>,
    )

    expect(screen.getByText('Dialog body')).toBeInTheDocument()

    rerender(<Presence>{null}</Presence>)

    expect(
      screen.getByText('Dialog body').closest('.presence-exiting'),
    ).toHaveAttribute('inert')

    act(() => {
      vi.advanceTimersByTime(150)
    })

    expect(screen.queryByText('Dialog body')).not.toBeInTheDocument()
  })

  it('shows the children again when they return during the exit', () => {
    vi.useFakeTimers()

    const { rerender } = render(
      <Presence>
        <p>Dialog body</p>
      </Presence>,
    )

    rerender(<Presence>{null}</Presence>)
    rerender(
      <Presence>
        <p>Dialog body</p>
      </Presence>,
    )

    expect(
      screen.getByText('Dialog body').closest('.presence-exiting'),
    ).toBeNull()

    act(() => {
      vi.advanceTimersByTime(500)
    })

    expect(screen.getByText('Dialog body')).toBeInTheDocument()
  })

  it('removes children immediately when reduced motion is preferred', () => {
    Object.defineProperty(window, 'matchMedia', {
      configurable: true,
      writable: true,
      value: () => ({ matches: true }),
    })

    const { rerender } = render(
      <Presence>
        <p>Dialog body</p>
      </Presence>,
    )

    rerender(<Presence>{null}</Presence>)

    expect(screen.queryByText('Dialog body')).not.toBeInTheDocument()
  })
})
