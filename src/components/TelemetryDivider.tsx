'use client'

import type { WorldMood } from './CinemaWorld'
import RollingNumber from './RollingNumber'

interface TelemetryDividerProps {
  mood: WorldMood
  scrollP: number
  totalPosts: number
  categoryCount: number
}

const MOOD_CODE: Record<WorldMood, string> = {
  dusk: '01·DUSK',
  sumi: '02·FROST',
  celadon: '03·PAPER'
}

export default function TelemetryDivider({
  mood,
  scrollP,
  totalPosts,
  categoryCount
}: TelemetryDividerProps) {
  // Smoothly draws the architectural hairline across 0.04..0.28 scroll range
  const drawP = Math.max(0.08, Math.min(1, (scrollP - 0.03) / 0.22))

  return (
    <div
      className="max-w-6xl mx-auto px-4 sm:px-8 pt-6 pb-8 select-none"
      style={{ color: 'var(--muted)' }}
    >
      <div className="flex items-center justify-between gap-4 text-[10px] font-mono tracking-[0.2em] uppercase mb-2.5 opacity-80">
        <div className="flex items-center gap-3">
          <span
            className="inline-block w-1.5 h-1.5 rounded-full"
            style={{ backgroundColor: 'var(--accent)' }}
          />
          <span>
            ARCHIVE // <RollingNumber value={String(totalPosts).padStart(3, '0')} duration={760} /> ENTRIES
          </span>
          <span className="hidden sm:inline opacity-35">·</span>
          <span className="hidden sm:inline">
            <RollingNumber value={String(categoryCount).padStart(2, '0')} duration={760} /> CHANNELS
          </span>
        </div>

        <div className="flex items-center gap-3 tabular-nums">
          <span className="hidden md:inline opacity-70">REALM [{MOOD_CODE[mood]}]</span>
          <span style={{ color: 'var(--accent)' }}>
            {Math.round(drawP * 100)
              .toString()
              .padStart(3, '0')}
            %
          </span>
        </div>
      </div>

      {/* Scroll-Synced SVG Hairline Draw (Anime.js createDrawable aesthetic) */}
      <div className="relative h-[9px] w-full flex items-center">
        <svg
          viewBox="0 0 1200 9"
          preserveAspectRatio="none"
          className="w-full h-full overflow-visible"
          aria-hidden="true"
        >
          {/* Subtle base track */}
          <line
            x1="0"
            y1="4.5"
            x2="1200"
            y2="4.5"
            stroke="currentColor"
            strokeOpacity="0.14"
            strokeWidth="1"
          />
          {/* Live drawn accent beam */}
          <line
            x1="0"
            y1="4.5"
            x2={1200 * drawP}
            y2="4.5"
            stroke="var(--accent)"
            strokeOpacity="0.82"
            strokeWidth="1.25"
          />
          {/* Architectural end-cap ticks */}
          <line x1="0" y1="0" x2="0" y2="9" stroke="currentColor" strokeOpacity="0.45" strokeWidth="1" />
          <line x1="600" y1="2" x2="600" y2="7" stroke="currentColor" strokeOpacity="0.28" strokeWidth="1" />
          <line x1="1200" y1="0" x2="1200" y2="9" stroke="currentColor" strokeOpacity="0.45" strokeWidth="1" />
        </svg>
      </div>
    </div>
  )
}
