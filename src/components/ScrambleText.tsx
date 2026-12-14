'use client'

import { useCallback, useEffect, useRef, useState } from 'react'

const GLYPHS = '01░▒▓/—·+×:#'

interface ScrambleTextProps {
  text: string
  className?: string
  /** Trigger scramble automatically on mount */
  scrambleOnMount?: boolean
  /** Trigger scramble on hover */
  scrambleOnHover?: boolean
  /** Duration in milliseconds */
  duration?: number
  /** Custom glyph pool */
  glyphs?: string
}

export default function ScrambleText({
  text,
  className = '',
  scrambleOnMount = false,
  scrambleOnHover = true,
  duration = 320,
  glyphs = GLYPHS
}: ScrambleTextProps) {
  const [display, setDisplay] = useState(text)
  const rafRef = useRef<number>(0)
  const mountedRef = useRef(false)

  const run = useCallback(() => {
    if (typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      setDisplay(text)
      return
    }
    cancelAnimationFrame(rafRef.current)
    const start = performance.now()
    const chars = Array.from(text)
    const len = chars.length

    const tick = (now: number) => {
      const elapsed = now - start
      const progress = Math.min(elapsed / duration, 1)
      const lockedCount = Math.floor(progress * len)

      let out = ''
      for (let i = 0; i < len; i++) {
        const ch = chars[i]
        if (ch === ' ' || ch === '·' || ch === '\n') {
          out += ch
        } else if (i < lockedCount) {
          out += ch
        } else {
          // Keep CJK characters subtle by scrambling only leading wave (2-3 chars ahead)
          if (i - lockedCount > 3 && progress > 0.15) {
            out += ch
          } else {
            out += glyphs[Math.floor(Math.random() * glyphs.length)]
          }
        }
      }

      setDisplay(out)
      if (progress < 1) {
        rafRef.current = requestAnimationFrame(tick)
      } else {
        setDisplay(text)
      }
    }

    rafRef.current = requestAnimationFrame(tick)
  }, [text, duration, glyphs])

  useEffect(() => {
    setDisplay(text)
    if (scrambleOnMount && !mountedRef.current) {
      mountedRef.current = true
      const timer = window.setTimeout(run, 120)
      return () => {
        window.clearTimeout(timer)
        cancelAnimationFrame(rafRef.current)
      }
    }
    return () => cancelAnimationFrame(rafRef.current)
  }, [text, scrambleOnMount, run])

  return (
    <span
      className={className}
      onMouseEnter={scrambleOnHover ? run : undefined}
    >
      {display}
    </span>
  )
}
