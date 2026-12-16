'use client'

import { useEffect, useMemo, useRef, useState } from 'react'

interface RollingNumberProps {
  value: string | number
  className?: string
  duration?: number
  stagger?: number
  replayOnView?: boolean
  spinZero?: boolean
}

const REEL_DIGITS = ['0', '1', '2', '3', '4', '5', '6', '7', '8', '9', '0']
const STEP_PERCENT = 100 / REEL_DIGITS.length

interface DigitReelProps {
  targetIndex: number
  revealed: boolean
  duration: number
  delay: number
}

/**
 * Individual digit reel that guarantees a smooth roll from 0 -> targetIndex
 * both on initial viewport reveal AND when newly mounted during async updates
 * (e.g., 0 -> 1,234 or 0 -> 4.3k).
 */
function DigitReel({ targetIndex, revealed, duration, delay }: DigitReelProps) {
  const [mounted, setMounted] = useState(false)

  useEffect(() => {
    let raf1 = 0
    let raf2 = 0
    raf1 = requestAnimationFrame(() => {
      raf2 = requestAnimationFrame(() => {
        setMounted(true)
      })
    })
    return () => {
      cancelAnimationFrame(raf1)
      cancelAnimationFrame(raf2)
    }
  }, [])

  const isShown = revealed && mounted
  const offsetPercent = isShown ? targetIndex * STEP_PERCENT : 0

  return (
    <span
      aria-hidden="true"
      className="relative inline-block overflow-hidden align-baseline"
      style={{
        height: '1.08em',
        lineHeight: '1.08em',
        transform: 'translateY(0.04em)'
      }}
    >
      <span
        className="flex flex-col will-change-transform"
        style={{
          transform: `translate3d(0, -${offsetPercent}%, 0)`,
          transition: isShown
            ? `transform ${duration}ms cubic-bezier(0.16, 1, 0.3, 1) ${delay}ms`
            : 'none'
        }}
      >
        {REEL_DIGITS.map((d, dIdx) => (
          <span
            key={dIdx}
            className="block text-center"
            style={{ height: '1.08em', lineHeight: '1.08em' }}
          >
            {d}
          </span>
        ))}
      </span>
    </span>
  )
}

/**
 * Mechanical odometer-style vertical rolling number.
 * - Accepts numbers or pre-formatted strings (e.g. "4.3k", "10.6w", "5,735", "03").
 * - Replays smoothly every time it enters the viewport (when replayOnView=true),
 *   and smoothly rolls whenever `value` updates live.
 * - Pure GPU-composited `translate3d` with `tabular-nums`, zero layout shift,
 *   and automatic `prefers-reduced-motion` support.
 */
export default function RollingNumber({
  value,
  className = '',
  duration = 860,
  stagger = 55,
  replayOnView = true,
  spinZero = true
}: RollingNumberProps) {
  const text = String(value ?? '')
  const rootRef = useRef<HTMLSpanElement>(null)
  const [revealed, setRevealed] = useState(false)
  const [reducedMotion, setReducedMotion] = useState(false)

  useEffect(() => {
    if (typeof window === 'undefined') return
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)')
    const sync = () => setReducedMotion(mq.matches)
    sync()
    mq.addEventListener?.('change', sync)
    return () => mq.removeEventListener?.('change', sync)
  }, [])

  useEffect(() => {
    if (reducedMotion) {
      setRevealed(true)
      return
    }

    const el = rootRef.current
    if (!el || typeof IntersectionObserver === 'undefined') {
      const raf = requestAnimationFrame(() => setRevealed(true))
      return () => cancelAnimationFrame(raf)
    }

    let rafId1 = 0
    let rafId2 = 0
    let hasShownOnce = false

    const triggerReveal = () => {
      cancelAnimationFrame(rafId1)
      cancelAnimationFrame(rafId2)
      rafId1 = requestAnimationFrame(() => {
        rafId2 = requestAnimationFrame(() => {
          setRevealed(true)
        })
      })
    }

    const observer = new IntersectionObserver(
      (entries) => {
        const entry = entries[0]
        if (!entry) return
        if (entry.isIntersecting) {
          hasShownOnce = true
          triggerReveal()
        } else if (replayOnView && hasShownOnce) {
          cancelAnimationFrame(rafId1)
          cancelAnimationFrame(rafId2)
          setRevealed(false)
        }
      },
      {
        threshold: 0.01,
        rootMargin: '0px'
      }
    )

    observer.observe(el)
    return () => {
      cancelAnimationFrame(rafId1)
      cancelAnimationFrame(rafId2)
      observer.disconnect()
    }
  }, [replayOnView, reducedMotion])

  const chars = useMemo(() => Array.from(text), [text])
  const hasNonZeroDigit = useMemo(() => /[1-9]/.test(text), [text])

  if (reducedMotion) {
    return (
      <span ref={rootRef} className={`inline-flex items-baseline tabular-nums ${className}`}>
        {text}
      </span>
    )
  }

  let digitCol = 0

  return (
    <span
      ref={rootRef}
      aria-label={text}
      className={`inline-flex items-baseline tabular-nums ${className}`}
    >
      {chars.map((ch, idx) => {
        if (ch >= '0' && ch <= '9') {
          const digit = ch.charCodeAt(0) - 48
          const col = digitCol++
          const targetIndex = digit === 0 && spinZero && hasNonZeroDigit ? 10 : digit

          return (
            <DigitReel
              key={`d-${idx}`}
              targetIndex={targetIndex}
              revealed={revealed}
              duration={duration + col * 70}
              delay={col * stagger}
            />
          )
        }

        return (
          <span key={`c-${idx}`} aria-hidden="true" className="inline-block">
            {ch}
          </span>
        )
      })}
    </span>
  )
}
