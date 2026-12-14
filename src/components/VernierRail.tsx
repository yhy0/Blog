'use client'

import { useMemo } from 'react'
import type { CameraTelemetry } from './CinemaWorld'

interface VernierRailProps {
  scrollP: number
  hud: CameraTelemetry
  postCount: number
}

const TICK_COUNT = 25

export default function VernierRail({ scrollP, hud, postCount }: VernierRailProps) {
  const ticks = useMemo(() => Array.from({ length: TICK_COUNT }, (_, i) => i), [])
  const activeIdx = scrollP * (TICK_COUNT - 1)
  const pct = Math.round(scrollP * 100)
    .toString()
    .padStart(2, '0')

  return (
    <aside
      className="fixed right-5 top-1/2 -translate-y-1/2 z-20 hidden xl:flex flex-col items-end gap-3 pointer-events-none select-none"
      style={{ color: 'var(--ink)' }}
      aria-hidden="true"
    >
      {/* Focal Length & Optical Zoom Telemetry */}
      <div className="flex flex-col items-end gap-0.5 opacity-70">
        <div className="text-[10px] font-mono tracking-[0.18em] tabular-nums">
          {hud.focalMm}mm · {hud.zoom.toFixed(2)}×
        </div>
        <div className="text-[9px] font-mono tracking-[0.2em] opacity-65 tabular-nums">
          {pct}% / {String(postCount).padStart(2, '0')}P
        </div>
      </div>

      {/* Living Anime.js-inspired Vernier Tick Scale */}
      <div className="flex flex-col items-end gap-[5px] py-1">
        {ticks.map((i) => {
          const dist = Math.abs(i - activeIdx)
          const influence = Math.max(0, 1 - dist / 3.4)
          const isMajor = i % 6 === 0
          const baseWidth = isMajor ? 12 : 6
          const width = baseWidth + influence * 14
          const isHot = dist < 0.75

          return (
            <span
              key={i}
              className="block h-[1px] rounded-full transition-all duration-150 ease-out"
              style={{
                width: `${width.toFixed(1)}px`,
                backgroundColor: isHot
                  ? 'var(--accent)'
                  : 'currentColor',
                opacity: isHot ? 1 : 0.18 + influence * 0.55 + (isMajor ? 0.14 : 0),
                boxShadow: isHot ? '0 0 8px var(--accent)' : 'none'
              }}
            />
          )
        })}
      </div>

      {/* Current Cinema Act */}
      <div className="flex items-center gap-1.5 opacity-75">
        <span
          className="w-1.5 h-1.5 rounded-full animate-pulse"
          style={{ backgroundColor: 'var(--accent)' }}
        />
        <span className="text-[10px] font-print tracking-[0.24em]">
          {hud.actLabel}
        </span>
      </div>
    </aside>
  )
}
