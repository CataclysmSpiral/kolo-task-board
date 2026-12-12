import { useEffect, useRef } from 'react'
import type { RefObject } from 'react'

const ACTIVITY_EVENTS = ['pointerdown', 'keydown', 'input', 'focusin'] as const

type AutoCollapseOptions = {
  idleMs?: number
}

/**
 * Collapses an open form when it has been idle or scrolled far out of view.
 *
 * Activity inside the container (typing, clicking, focusing) restarts the idle
 * timer. A form that is saving is never collapsed. The component is expected to
 * stay mounted while collapsed so that typed text is kept.
 */
export function useAutoCollapse(
  containerRef: RefObject<HTMLElement | null>,
  isOpen: boolean,
  onCollapse: () => void,
  { idleMs = 30_000 }: AutoCollapseOptions = {},
) {
  const onCollapseRef = useRef(onCollapse)

  useEffect(() => {
    onCollapseRef.current = onCollapse
  }, [onCollapse])

  useEffect(() => {
    const element = containerRef.current

    if (!isOpen || !element) {
      return
    }

    let timer: number | undefined

    function startTimer() {
      window.clearTimeout(timer)
      timer = window.setTimeout(collapse, idleMs)
    }

    function collapse() {
      if (element?.querySelector('button[type="submit"]:disabled')) {
        startTimer()
        return
      }

      onCollapseRef.current()
    }

    startTimer()

    for (const eventName of ACTIVITY_EVENTS) {
      element.addEventListener(eventName, startTimer)
    }

    let observer: IntersectionObserver | undefined

    if (typeof IntersectionObserver !== 'undefined') {
      // Collapse once the form is more than one screen away in any direction.
      observer = new IntersectionObserver(
        ([entry]) => {
          if (!entry.isIntersecting) {
            collapse()
          }
        },
        { rootMargin: '100% 100% 100% 100%' },
      )
      observer.observe(element.firstElementChild ?? element)
    }

    return () => {
      window.clearTimeout(timer)
      observer?.disconnect()

      for (const eventName of ACTIVITY_EVENTS) {
        element.removeEventListener(eventName, startTimer)
      }
    }
  }, [containerRef, isOpen, idleMs])
}
