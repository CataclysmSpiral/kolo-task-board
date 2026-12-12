import { useEffect, useRef } from 'react'
import type { ReactNode } from 'react'
import { useAutoCollapse } from '../hooks/useAutoCollapse'

type CollapsibleFormProps = {
  isOpen: boolean
  onCollapse: () => void
  children: ReactNode
}

/**
 * Keeps a form mounted while it is collapsed so typed text is preserved, and
 * collapses it automatically when it is idle or scrolled far out of view.
 */
export function CollapsibleForm({
  isOpen,
  onCollapse,
  children,
}: CollapsibleFormProps) {
  const containerRef = useRef<HTMLDivElement>(null)
  const wasOpenRef = useRef(isOpen)

  useAutoCollapse(containerRef, isOpen, onCollapse)

  useEffect(() => {
    if (isOpen && !wasOpenRef.current) {
      containerRef.current
        ?.querySelector<HTMLElement>('input, textarea')
        ?.focus()
    }

    wasOpenRef.current = isOpen
  }, [isOpen])

  return (
    <div
      ref={containerRef}
      className="collapsible-form"
      style={{ display: isOpen ? 'contents' : 'none' }}
    >
      {children}
    </div>
  )
}
