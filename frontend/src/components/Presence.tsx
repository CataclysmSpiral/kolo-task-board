import { useEffect, useReducer, useRef } from 'react'
import type { ReactNode } from 'react'

type PresenceProps = {
  children?: ReactNode
  exitDuration?: number
}

function prefersReducedMotion(): boolean {
  if (
    typeof window === 'undefined' ||
    typeof window.matchMedia !== 'function'
  ) {
    return false
  }

  return window.matchMedia('(prefers-reduced-motion: reduce)').matches
}

/**
 * Keeps removed children on screen, inert, for a short exit animation.
 *
 * The wrapper element is identical in both states, so React never rebuilds
 * the children when they start to exit. Rebuilding would re-run their focus
 * and scroll-lock effects in the middle of the fade.
 */
export function Presence({ children, exitDuration = 150 }: PresenceProps) {
  const isPresent =
    children !== null && children !== undefined && children !== false
  const lastChildrenRef = useRef<ReactNode>(null)
  const [, forceRender] = useReducer((count: number) => count + 1, 0)

  if (isPresent) {
    lastChildrenRef.current = children
  }

  useEffect(() => {
    if (isPresent) {
      return
    }

    const timer = window.setTimeout(() => {
      lastChildrenRef.current = null
      forceRender()
    }, exitDuration)

    return () => window.clearTimeout(timer)
  }, [isPresent, exitDuration])

  if (
    !isPresent &&
    (lastChildrenRef.current === null || prefersReducedMotion())
  ) {
    return null
  }

  return (
    <div
      className={isPresent ? 'presence' : 'presence-exiting'}
      inert={!isPresent}
    >
      {isPresent ? children : lastChildrenRef.current}
    </div>
  )
}
