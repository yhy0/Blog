'use client'

import { useEffect, useState, type MouseEvent } from 'react'
import { useRouter } from 'next/navigation'
import { ArrowUpRight, Flame, FileText, Radio, Sparkles } from 'lucide-react'
import type { RadarSignal } from '@/lib/notion'
import type { WorldMood } from './CinemaWorld'
import { useRouteTransition } from './RouteTransitionProvider'

interface RadarTickerProps {
  signals: RadarSignal[]
  mood: WorldMood
}

export default function RadarTicker({ signals, mood }: RadarTickerProps) {
  const router = useRouter()
  const { navigate } = useRouteTransition()
  const [index, setIndex] = useState(0)
  const [paused, setPaused] = useState(false)

  const items = signals.slice(0, 5)
  const hasLive = items.length > 0

  useEffect(() => {
    if (items.length <= 1 || paused) return
    const timer = window.setInterval(() => {
      setIndex((prev) => (prev + 1) % items.length)
    }, 5200)
    return () => window.clearInterval(timer)
  }, [items.length, paused])

  const active = hasLive ? items[index % items.length] : null
  const isDusk = mood === 'dusk'

  const handleOpenRadar = () => {
    navigate('/radar', {
      title: '观澜雷达 · 情报流',
      subtitle: 'GROK SIGNAL RADAR',
      direction: 'push-in'
    })
  }

  const handleGlassMove = (e: MouseEvent<HTMLElement>) => {
    const rect = e.currentTarget.getBoundingClientRect()
    e.currentTarget.style.setProperty('--gx', `${e.clientX - rect.left}px`)
    e.currentTarget.style.setProperty('--gy', `${e.clientY - rect.top}px`)
  }

  const renderTypeIcon = (cat: RadarSignal['category']) => {
    if (cat === 'incident') return <Flame className="w-3 h-3 shrink-0" style={{ color: 'var(--accent)' }} />
    if (cat === 'paper') return <FileText className="w-3 h-3 shrink-0" style={{ color: 'var(--accent)' }} />
    return <Sparkles className="w-3 h-3 shrink-0" style={{ color: 'var(--accent)' }} />
  }

  return (
    <section className="max-w-6xl mx-auto px-4 sm:px-8 mb-8">
      <div
        onMouseMove={handleGlassMove}
        onMouseEnter={() => {
          setPaused(true)
          router.prefetch('/radar')
        }}
        onMouseLeave={() => setPaused(false)}
        onClick={handleOpenRadar}
        data-cursor="action"
        role="button"
        tabIndex={0}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault()
            handleOpenRadar()
          }
        }}
        className="mac-glass blade-card group cursor-pointer rounded-full px-4 sm:px-5 py-2.5 flex items-center justify-between gap-3 transition-transform duration-300 hover:-translate-y-0.5"
      >
        <span className="blade-edge-sweep" aria-hidden="true" />

        {/* Left Badge: Pulsing Signal Radar Indicator */}
        <div className="relative z-10 flex items-center gap-2.5 shrink-0">
          <span className="relative flex items-center justify-center w-2.5 h-2.5">
            <span
              className="radar-pulse-ring absolute inset-0 rounded-full"
              style={{ backgroundColor: 'var(--accent)' }}
            />
            <span
              className="relative w-2 h-2 rounded-full"
              style={{
                backgroundColor: 'var(--accent)',
                boxShadow: '0 0 8px var(--accent)'
              }}
            />
          </span>
          <span
            className="inline-flex items-center gap-1.5 text-[11px] font-print font-bold tracking-[0.16em]"
            style={{ color: 'var(--accent)' }}
          >
            <Radio className="w-3.5 h-3.5 hidden sm:inline" />
            观澜雷达
          </span>
          <span
            className="w-[1px] h-3.5 hidden sm:inline-block"
            style={{ backgroundColor: 'var(--rule-strong)' }}
            aria-hidden="true"
          />
        </div>

        {/* Center Rotating Signal Headline */}
        <div className="relative z-10 flex-1 min-w-0 overflow-hidden">
          {active ? (
            <div
              key={active.id}
              className="ticker-slide-in flex items-center gap-2 min-w-0"
            >
              <span
                className="hidden sm:inline-flex items-center gap-1 text-[10px] font-mono px-2 py-0.5 rounded-full shrink-0"
                style={{
                  color: 'var(--accent)',
                  backgroundColor: isDusk ? 'rgba(240,156,82,0.14)' : 'rgba(184,59,38,0.08)',
                  border: '1px solid var(--rule)'
                }}
              >
                {renderTypeIcon(active.category)}
                <span>{active.categoryLabel}</span>
              </span>
              <span
                className="text-xs sm:text-[13px] font-print font-medium truncate group-hover:text-[var(--accent)] transition-colors"
                style={{ color: 'var(--ink-strong)' }}
              >
                {active.title}
              </span>
              {active.source && (
                <span
                  className="hidden md:inline text-[11px] font-mono shrink-0 opacity-70"
                  style={{ color: 'var(--tab-ink)' }}
                >
                  · {active.source}
                </span>
              )}
            </div>
          ) : (
            <div className="flex items-center gap-2 min-w-0">
              <span
                className="text-xs sm:text-[13px] font-print truncate group-hover:text-[var(--accent)] transition-colors"
                style={{ color: 'var(--ink)' }}
              >
                Grok 自动追踪 X 安全文章、热点漏洞事件与前沿论文 · 进入情报流
              </span>
            </div>
          )}
        </div>

        {/* Right Controls: Dot indicators + Enter link */}
        <div className="relative z-10 flex items-center gap-2.5 shrink-0">
          {items.length > 1 && (
            <div
              className="hidden sm:flex items-center gap-1"
              onClick={(e) => e.stopPropagation()}
            >
              {items.map((item, idx) => {
                const isCurrent = idx === index % items.length
                return (
                  <button
                    key={item.id}
                    type="button"
                    aria-label={`切换到第 ${idx + 1} 条情报`}
                    onClick={() => setIndex(idx)}
                    className="h-1.5 rounded-full transition-all duration-300"
                    style={{
                      width: isCurrent ? '14px' : '5px',
                      backgroundColor: isCurrent ? 'var(--accent)' : 'var(--rule-strong)'
                    }}
                  />
                )
              })}
            </div>
          )}
          <span
            className="inline-flex items-center gap-1 text-[11px] font-mono"
            style={{ color: 'var(--tab-ink)' }}
          >
            <span className="hidden md:inline">进入雷达</span>
            <ArrowUpRight className="w-3.5 h-3.5 transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-[var(--accent)]" />
          </span>
        </div>
      </div>
    </section>
  )
}
