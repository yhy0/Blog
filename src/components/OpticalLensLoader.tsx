'use client'

import { useEffect, useState } from 'react'
import type { WorldMood } from './CinemaWorld'

export type TransitionDirection = 'push-in' | 'pull-out' | 'shift'

interface OpticalLensLoaderProps {
  title?: string
  subtitle?: string
  direction?: TransitionDirection
  phase?: 'entering' | 'holding' | 'exiting'
}

const MOOD_VISUALS: Record<
  WorldMood,
  {
    bg: string
    accent: string
    ink: string
    muted: string
    ring: string
    art: string
  }
> = {
  dusk: {
    bg: 'radial-gradient(circle at 50% 45%, rgba(18, 20, 28, 0.88) 0%, rgba(9, 10, 15, 0.96) 100%)',
    accent: '#f09c52',
    ink: '#f5f1e8',
    muted: 'rgba(245, 241, 232, 0.62)',
    ring: 'rgba(240, 156, 82, 0.34)',
    art: '/art/sword-dark.jpg'
  },
  sumi: {
    bg: 'radial-gradient(circle at 50% 45%, rgba(242, 246, 252, 0.88) 0%, rgba(232, 239, 248, 0.96) 100%)',
    accent: '#5b8def',
    ink: '#152033',
    muted: 'rgba(21, 32, 51, 0.58)',
    ring: 'rgba(91, 141, 239, 0.34)',
    art: '/art/sword-frost.jpg'
  },
  celadon: {
    bg: 'radial-gradient(circle at 50% 45%, rgba(250, 246, 238, 0.9) 0%, rgba(243, 237, 224, 0.97) 100%)',
    accent: '#b83b26',
    ink: '#1e1b17',
    muted: 'rgba(30, 27, 23, 0.58)',
    ring: 'rgba(184, 59, 38, 0.32)',
    art: '/art/sword-paper.jpg'
  }
}

const DIRECTION_TELEMETRY: Record<TransitionDirection, string> = {
  'push-in': '35mm → 85mm · 推镜入卷',
  'pull-out': '85mm → 35mm · 拉镜回望',
  shift: '50mm · 移镜换景'
}

export function readStoredMood(): WorldMood {
  if (typeof window === 'undefined') return 'dusk'
  const saved = window.localStorage.getItem('fireline-world-mood')
  if (saved === 'celadon' || saved === 'sumi' || saved === 'dusk') return saved
  return 'dusk'
}

export default function OpticalLensLoader({
  title,
  subtitle,
  direction = 'push-in',
  phase = 'holding'
}: OpticalLensLoaderProps) {
  const [mood, setMood] = useState<WorldMood>('dusk')

  useEffect(() => {
    setMood(readStoredMood())
  }, [])

  const palette = MOOD_VISUALS[mood]
  const isExiting = phase === 'exiting'

  return (
    <div
      className="fixed inset-0 z-[90] flex flex-col items-center justify-center px-6 text-center select-none overflow-hidden"
      style={{
        background: palette.bg,
        backdropFilter: 'blur(18px)',
        WebkitBackdropFilter: 'blur(18px)',
        opacity: isExiting ? 0 : 1,
        transform: isExiting
          ? direction === 'pull-out'
            ? 'scale(0.96)'
            : 'scale(1.045)'
          : 'scale(1)',
        filter: isExiting ? 'blur(8px)' : 'blur(0px)',
        transition:
          'opacity 420ms cubic-bezier(0.22, 1, 0.36, 1), transform 420ms cubic-bezier(0.22, 1, 0.36, 1), filter 420ms cubic-bezier(0.22, 1, 0.36, 1)',
        pointerEvents: isExiting ? 'none' : 'auto'
      }}
      role="status"
      aria-live="polite"
      aria-label="页面镜头切换加载中"
    >
      {/* Subtle mood-matched atmospheric art silhouette */}
      <img
        src={palette.art}
        alt=""
        aria-hidden="true"
        className="absolute inset-0 w-full h-full object-cover pointer-events-none"
        style={{
          opacity: mood === 'dusk' ? 0.16 : 0.14,
          transform: isExiting ? 'scale(1.12)' : 'scale(1.04)',
          transition: 'transform 600ms cubic-bezier(0.22, 1, 0.36, 1)'
        }}
      />

      {/* Centered optical aperture focus reticle */}
      <div className="relative z-10 flex flex-col items-center">
        <div className="relative w-24 h-24 sm:w-28 sm:h-28 flex items-center justify-center mb-6">
          {/* Outer rotating aperture ring */}
          <svg
            viewBox="0 0 120 120"
            className="absolute inset-0 w-full h-full lens-focus-ring"
            fill="none"
            aria-hidden="true"
          >
            <circle
              cx="60"
              cy="60"
              r="52"
              stroke={palette.ring}
              strokeWidth="1"
              strokeDasharray="18 10 6 10"
            />
            <line x1="60" y1="2" x2="60" y2="10" stroke={palette.accent} strokeWidth="1.2" />
            <line x1="60" y1="110" x2="60" y2="118" stroke={palette.accent} strokeWidth="1.2" />
            <line x1="2" y1="60" x2="10" y2="60" stroke={palette.accent} strokeWidth="1.2" />
            <line x1="110" y1="60" x2="118" y2="60" stroke={palette.accent} strokeWidth="1.2" />
          </svg>

          {/* Inner counter-rotating ring */}
          <svg
            viewBox="0 0 120 120"
            className="absolute inset-0 w-full h-full lens-focus-ring-inner"
            fill="none"
            aria-hidden="true"
          >
            <circle
              cx="60"
              cy="60"
              r="36"
              stroke={palette.ring}
              strokeWidth="0.9"
              strokeDasharray="4 8"
            />
          </svg>

          {/* Calligraphy sword-qi diagonal stroke */}
          <svg
            viewBox="0 0 120 120"
            className="relative w-14 h-14"
            fill="none"
            aria-hidden="true"
          >
            <path
              d="M22 92 C44 74, 68 46, 98 26"
              stroke={palette.accent}
              strokeWidth="2.2"
              strokeLinecap="round"
              className="lens-sword-trace"
            />
            <circle cx="60" cy="60" r="2.6" fill={palette.accent} />
          </svg>
        </div>

        {/* Optical telemetry label */}
        <div
          className="text-[11px] font-mono tracking-[0.24em] uppercase mb-2.5"
          style={{ color: palette.accent }}
        >
          {DIRECTION_TELEMETRY[direction]}
        </div>

        {/* Destination title when known */}
        {title && (
          <h2
            className="font-print font-bold text-xl sm:text-2xl max-w-xl leading-snug tracking-[0.06em] line-clamp-2"
            style={{ color: palette.ink }}
          >
            {title}
          </h2>
        )}

        {subtitle && (
          <p
            className="text-xs font-print tracking-[0.18em] mt-2"
            style={{ color: palette.muted }}
          >
            {subtitle}
          </p>
        )}

        {/* Sleek optical progress shimmer track */}
        <div
          className="mt-6 w-40 h-[2px] rounded-full overflow-hidden"
          style={{ backgroundColor: palette.ring }}
        >
          <div
            className="h-full w-1/2 rounded-full lens-progress-bar"
            style={{ backgroundColor: palette.accent }}
          />
        </div>
      </div>
    </div>
  )
}
