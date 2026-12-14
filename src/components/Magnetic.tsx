'use client'

import { useRef, type MouseEvent, type ReactNode } from 'react'

interface MagneticProps {
  children: ReactNode
  className?: string
  /** Pull strength (0.12 - 0.35 recommended for restraint) */
  strength?: number
  /** Maximum displacement in px */
  maxOffset?: number
}

export default function Magnetic({
  children,
  className = 'inline-block',
  strength = 0.24,
  maxOffset = 10
}: MagneticProps) {
  const ref = useRef<HTMLDivElement>(null)

  const handleMove = (e: MouseEvent<HTMLDivElement>) => {
    const el = ref.current
    if (!el) return
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const rect = el.getBoundingClientRect()
    const dx = (e.clientX - (rect.left + rect.width / 2)) * strength
    const dy = (e.clientY - (rect.top + rect.height / 2)) * strength
    const cx = Math.max(-maxOffset, Math.min(maxOffset, dx))
    const cy = Math.max(-maxOffset, Math.min(maxOffset, dy))
    el.style.transform = `translate3d(${cx.toFixed(2)}px, ${cy.toFixed(2)}px, 0)`
  }

  const handleLeave = () => {
    const el = ref.current
    if (!el) return
    el.style.transform = 'translate3d(0, 0, 0)'
  }

  return (
    <div
      ref={ref}
      onMouseMove={handleMove}
      onMouseLeave={handleLeave}
      className={className}
      style={{
        transition: 'transform 0.42s cubic-bezier(0.22, 1, 0.36, 1)',
        willChange: 'transform'
      }}
    >
      {children}
    </div>
  )
}
