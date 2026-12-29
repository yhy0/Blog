'use client'

import { useEffect, useState } from 'react'
import type { WorldMood } from './CinemaWorld'

interface SwordSloganProps {
  mood: WorldMood
  align: 'left' | 'center' | 'right'
}

const LINE_1 = Array.from('修道之初，')
const LINE_2 = Array.from('谁不想当剑仙')
const TOTAL_CHARS = LINE_1.length + LINE_2.length

export default function SwordSlogan({ mood, align }: SwordSloganProps) {
  // Progress 0..TOTAL_CHARS + 1.4 (extra tail for finishing glint & vermilion seal)
  const [cursor, setCursor] = useState(0)
  const [replayNonce, setReplayNonce] = useState(0)

  useEffect(() => {
    setCursor(0)
    let rafId = 0
    const start = performance.now()
    const totalDuration = 2350 // ms — brisk, rhythmic sword-calligraphy cadence

    const tick = (now: number) => {
      const elapsed = now - start
      const t = Math.min(elapsed / totalDuration, 1)

      // Calligraphic rhythm: poised opening, subtle breath at the comma (index 4->5),
      // then swift, decisive sword sweep across 「谁不想当剑仙」
      let mapped = 0
      if (t < 0.36) {
        // Line 1: 0 -> 5
        const u = t / 0.36
        mapped = 5 * (1 - Math.pow(1 - u, 1.6))
      } else if (t < 0.44) {
        // Subtle poetic pause at the comma
        mapped = 5
      } else if (t < 0.88) {
        // Line 2: 5 -> 11 (accelerating sword flourish)
        const u = (t - 0.44) / 0.44
        mapped = 5 + 6 * (u < 0.5 ? 2 * u * u : 1 - Math.pow(-2 * u + 2, 2) / 2)
      } else {
        // Tail: 11 -> 12.6 (finishing glint + seal stamp)
        const u = (t - 0.88) / 0.12
        mapped = 11 + u * 1.6
      }

      setCursor(mapped)
      if (t < 1) {
        rafId = requestAnimationFrame(tick)
      }
    }

    const timer = window.setTimeout(() => {
      rafId = requestAnimationFrame(tick)
    }, 180)

    return () => {
      window.clearTimeout(timer)
      cancelAnimationFrame(rafId)
    }
  }, [mood, replayNonce])

  const handleReplay = () => {
    setReplayNonce((n) => n + 1)
  }

  const alignClass =
    align === 'center'
      ? 'items-center text-center'
      : align === 'right'
        ? 'items-end text-right'
        : 'items-start text-left'

  const tipGlowColor =
    mood === 'dusk'
      ? '#f7c58b'
      : mood === 'sumi'
        ? '#3b82f6'
        : '#c94024'

  const renderLine = (chars: string[], offset: number) => (
    <span className="inline-flex items-baseline flex-nowrap whitespace-nowrap">
      {chars.map((ch, idx) => {
        const globalIdx = offset + idx
        const localP = Math.max(0, Math.min(1, cursor - globalIdx))
        const isWriting = localP > 0.02 && localP < 0.98
        const revealed = localP > 0.01

        // Angled sword-stroke clip wipe from top-left to bottom-right
        const sweep = localP * 135
        const clipPath =
          localP >= 0.99
            ? 'none'
            : `polygon(0% 0%, ${Math.min(100, sweep)}% 0%, ${Math.max(0, sweep - 35)}% 100%, 0% 100%)`

        return (
          <span
            key={`${globalIdx}-${replayNonce}`}
            className="relative inline-block will-change-transform"
          >
            <span
              className="inline-block"
              style={{
                opacity: revealed ? Math.min(1, localP * 1.6) : 0,
                clipPath,
                WebkitClipPath: clipPath,
                filter:
                  localP < 0.95 ? `blur(${((1 - localP) * 3.8).toFixed(2)}px)` : 'none',
                transform: `translate3d(${((1 - localP) * -4).toFixed(1)}px, ${((1 - localP) * 6).toFixed(1)}px, 0) scale(${(1 + (1 - localP) * 0.06).toFixed(3)})`,
                textShadow:
                  mood === 'dusk'
                    ? '0 4px 28px rgba(0, 0, 0, 0.55), 0 0 18px rgba(247, 197, 139, 0.14)'
                    : '0 2px 14px rgba(255, 255, 255, 0.45)'
              }}
            >
              {ch}
            </span>

            {/* Razor-fine luminous Sword-Tip Glint gliding across the active stroke */}
            {isWriting && (
              <span
                className="pointer-events-none absolute z-20"
                style={{
                  left: `${(localP * 86 + 6).toFixed(1)}%`,
                  top: `${(18 + Math.sin(localP * Math.PI * 1.4) * 52).toFixed(1)}%`,
                  transform: 'translate(-50%, -50%) rotate(-38deg)'
                }}
              >
                <span
                  className="block w-9 h-[2px] rounded-full"
                  style={{
                    background: `linear-gradient(90deg, transparent 0%, ${tipGlowColor} 55%, #ffffff 100%)`,
                    boxShadow: `0 0 12px 2px ${tipGlowColor}, 0 0 22px 4px rgba(255,255,255,0.45)`
                  }}
                />
                <span
                  className="block w-1.5 h-1.5 rounded-full absolute right-0 top-1/2 -translate-y-1/2"
                  style={{
                    backgroundColor: '#ffffff',
                    boxShadow: `0 0 10px 3px ${tipGlowColor}`
                  }}
                />
              </span>
            )}
          </span>
        )
      })}
    </span>
  )

  const sealVisible = cursor >= TOTAL_CHARS + 0.45
  const glintActive = cursor >= TOTAL_CHARS - 0.15 && cursor < TOTAL_CHARS + 1.25

  return (
    <div className={`flex flex-col ${alignClass}`}>
      <div className="inline-flex items-end gap-3 relative">
        <h1
          className="font-calligraphy font-normal text-[46px] sm:text-[62px] md:text-[74px] leading-[1.16] tracking-[0.06em] select-none relative"
          style={{ color: 'var(--ink-strong)' }}
        >
          <span className="sr-only">修道之初，谁不想当剑仙</span>
          <span className="block" aria-hidden="true">
            {renderLine(LINE_1, 0)}
          </span>
          <span className="block mt-1" aria-hidden="true">
            {renderLine(LINE_2, LINE_1.length)}
          </span>

          {/* Finishing Sword-Tip Hairline Glint */}
          {glintActive && (
            <span
              aria-hidden="true"
              className="pointer-events-none absolute left-0 right-0 bottom-2 h-[1px] sword-finish-glint"
              style={{
                background: `linear-gradient(90deg, transparent 0%, ${tipGlowColor} 45%, #ffffff 55%, transparent 100%)`
              }}
            />
          )}
        </h1>

        {/* Traditional Two-Character Vertical Vermilion Seal (朱砂双字竖印：剑仙) — outside H1 for clean SEO semantics */}
        <button
          type="button"
          onClick={handleReplay}
          title="点击重书一遍剑意题字"
          aria-label="剑仙朱砂印章，点击重书题字"
          className="pointer-events-auto relative inline-flex flex-col items-center justify-center w-6 sm:w-7 py-1.5 mb-2 sm:mb-3 rounded-[3px] font-print font-black text-[11px] sm:text-[12px] leading-[1.08] tracking-normal transition-all duration-500 hover:scale-110 active:scale-95 shrink-0 select-none"
          style={{
            border: `1.5px solid ${mood === 'dusk' ? 'rgba(240, 156, 82, 0.85)' : 'rgba(184, 59, 38, 0.88)'}`,
            color: mood === 'dusk' ? '#f4b072' : '#b83b26',
            backgroundColor:
              mood === 'dusk' ? 'rgba(240, 156, 82, 0.11)' : 'rgba(184, 59, 38, 0.05)',
            boxShadow:
              mood === 'dusk'
                ? 'inset 0 0 0 1px rgba(240, 156, 82, 0.25), 0 0 14px rgba(240, 156, 82, 0.16)'
                : 'inset 0 0 0 1px rgba(184, 59, 38, 0.18)',
            opacity: sealVisible ? 0.94 : 0,
            transform: sealVisible ? 'scale(1) rotate(-2.5deg)' : 'scale(1.42) rotate(-9deg)'
          }}
        >
          <span>剑</span>
          <span>仙</span>
        </button>
      </div>
    </div>
  )
}
