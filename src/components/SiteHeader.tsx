'use client'

import { useEffect, useRef, useState, type MouseEvent } from 'react'
import { useRouter } from 'next/navigation'
import { ArrowUpRight, BrainCircuit, Github, Search, Volume2, VolumeX } from 'lucide-react'
import type { WorldMood } from './CinemaWorld'
import SwordLogo from './SwordLogo'
import Magnetic from './Magnetic'
import ScrambleText from './ScrambleText'
import { soundscape } from '@/lib/soundscape'
import type { NavPage, SiteConfig } from '@/lib/notion'

export type NavSection = 'posts' | 'archive' | 'tags'

export interface MoodMeta {
  id: WorldMood
  label: string
  spacedLabel: string
  desc: string
  swatch: string
  coreGlow: string
  preview: string
}

export const WORLD_MOODS: MoodMeta[] = [
  {
    id: 'dusk',
    label: '暗夜剑境',
    spacedLabel: '暗 夜 剑 境',
    desc: '玄墨鎏金 · 夜空剑气',
    swatch: '#f09c52',
    coreGlow: 'rgba(240, 156, 82, 0.85)',
    preview: '/art/sword-dark.jpg'
  },
  {
    id: 'sumi',
    label: '寒霜剑意',
    spacedLabel: '寒 霜 剑 意',
    desc: '霜岚月弧 · 清冷留白',
    swatch: '#5b8def',
    coreGlow: 'rgba(91, 141, 239, 0.85)',
    preview: '/art/sword-frost.jpg'
  },
  {
    id: 'celadon',
    label: '宣纸青锋',
    spacedLabel: '宣 纸 青 锋',
    desc: '宋韵宣纸 · 墨锋朱砂',
    swatch: '#b83b26',
    coreGlow: 'rgba(184, 59, 38, 0.82)',
    preview: '/art/sword-paper.jpg'
  }
]

interface SiteHeaderProps {
  mood: WorldMood
  onSelectMood: (next: WorldMood) => void
  config: SiteConfig
  customNavPages: NavPage[]
  activeSection?: NavSection | null
  activeWorks?: boolean
  activeRadar?: boolean
  activeSlug?: string | null
  elevated?: boolean
  onLogoClick: () => void
  onSelectSection: (section: NavSection) => void
  onOpenWorks?: () => void
  onOpenRadar?: () => void
  onOpenNavPage: (page: NavPage) => void
  onOpenAi: () => void
  onOpenSearch: () => void
}

export default function SiteHeader({
  mood,
  onSelectMood,
  config,
  customNavPages,
  activeSection = null,
  activeWorks = false,
  activeRadar = false,
  activeSlug = null,
  elevated = false,
  onLogoClick,
  onSelectSection,
  onOpenWorks,
  onOpenRadar,
  onOpenNavPage,
  onOpenAi,
  onOpenSearch
}: SiteHeaderProps) {
  const router = useRouter()
  const headerShellRef = useRef<HTMLDivElement>(null)
  const transitionTimerRef = useRef<number | null>(null)
  const [ambientOpen, setAmbientOpen] = useState(false)
  const [audioOn, setAudioOn] = useState(false)
  const [realmFx, setRealmFx] = useState<{ mood: MoodMeta; key: number } | null>(null)

  const activeMoodObj = WORLD_MOODS.find((m) => m.id === mood) || WORLD_MOODS[0]
  const normalizedActiveSlug = (activeSlug || '').replace(/^\/+|\/+$/g, '').toLowerCase()

  useEffect(() => {
    if (!ambientOpen) return
    const onPointerDown = (e: PointerEvent) => {
      if (headerShellRef.current && !headerShellRef.current.contains(e.target as Node)) {
        setAmbientOpen(false)
      }
    }
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setAmbientOpen(false)
    }
    window.addEventListener('pointerdown', onPointerDown)
    window.addEventListener('keydown', onKeyDown)
    return () => {
      window.removeEventListener('pointerdown', onPointerDown)
      window.removeEventListener('keydown', onKeyDown)
    }
  }, [ambientOpen])

  useEffect(() => {
    return () => {
      if (transitionTimerRef.current) {
        window.clearTimeout(transitionTimerRef.current)
      }
    }
  }, [])

  const handleGlassMove = (e: MouseEvent<HTMLElement>) => {
    const rect = e.currentTarget.getBoundingClientRect()
    e.currentTarget.style.setProperty('--gx', `${e.clientX - rect.left}px`)
    e.currentTarget.style.setProperty('--gy', `${e.clientY - rect.top}px`)
  }

  const toggleAudio = () => {
    setAudioOn(soundscape.toggle())
  }

  // Cinematic "Sword-Slash Realm Transition" (一剑换天地)
  const triggerMoodSwitch = (nextMood: WorldMood) => {
    setAmbientOpen(false)
    if (nextMood === mood) return

    const meta = WORLD_MOODS.find((m) => m.id === nextMood) || WORLD_MOODS[0]
    soundscape.playSwordDraw(0.65)

    // Launch fullscreen sword-qi slash overlay
    setRealmFx({ mood: meta, key: Date.now() })
    if (transitionTimerRef.current) {
      window.clearTimeout(transitionTimerRef.current)
    }
    transitionTimerRef.current = window.setTimeout(() => {
      setRealmFx(null)
    }, 980)

    // Use native View Transitions API for diagonal sword-cut realm reveal when supported
    const doc = document as Document & {
      startViewTransition?: (cb: () => void) => { finished: Promise<void> }
    }
    if (typeof doc.startViewTransition === 'function') {
      document.documentElement.dataset.realmSlash = 'active'
      const vt = doc.startViewTransition(() => {
        onSelectMood(nextMood)
      })
      vt.finished.finally(() => {
        delete document.documentElement.dataset.realmSlash
      })
    } else {
      window.setTimeout(() => {
        onSelectMood(nextMood)
      }, 150)
    }
  }

  return (
    <>
      <header className="fixed top-4 sm:top-5 left-0 right-0 z-40 px-4 md:px-8 pointer-events-none">
        <div ref={headerShellRef} className="max-w-6xl mx-auto relative">
          {/* Main Liquid Glass Capsule Bar */}
          <div
            onMouseMove={handleGlassMove}
            className="pointer-events-auto rounded-full mac-glass px-4 sm:px-6 h-12 flex items-center justify-between gap-2 sm:gap-4 transition-all duration-500"
            style={{
              boxShadow: elevated
                ? 'var(--glass-shadow)'
                : mood === 'dusk'
                  ? 'inset 0 1px 0 rgba(255,255,255,0.18), 0 10px 30px -12px rgba(0,0,0,0.45)'
                  : 'inset 0 1px 0 rgba(255,255,255,0.92), 0 10px 28px -14px rgba(26,36,34,0.08)'
            }}
          >
            {/* Left Zone: Brand Emblem + Identity */}
            <Magnetic strength={0.18} maxOffset={5} className="z-10 shrink-0">
              <button
                onClick={() => {
                  setAmbientOpen(false)
                  onLogoClick()
                }}
                data-cursor="action"
                className="group flex items-center gap-2 pl-1 pr-1.5 py-1 rounded-full transition hover:opacity-85"
              >
                <SwordLogo className="w-[22px] h-[22px] shrink-0 transition-transform duration-500 group-hover:rotate-[-8deg]" />
                <span className="font-print font-black text-[15px] tracking-[0.26em]">
                  剑仙
                </span>
              </button>
            </Magnetic>

            {/* Center Zone: Primary Blog Navigation */}
            <nav
              aria-label="主导航"
              className="flex items-center gap-4 sm:gap-6 z-10 overflow-x-auto no-scrollbar"
            >
              <button
                onClick={() => {
                  setAmbientOpen(false)
                  onSelectSection('posts')
                }}
                data-active={activeSection === 'posts'}
                className="nav-tab text-xs py-1 whitespace-nowrap"
              >
                文稿
              </button>
              <button
                onClick={() => {
                  setAmbientOpen(false)
                  onSelectSection('archive')
                }}
                data-active={activeSection === 'archive'}
                className="nav-tab text-xs py-1 whitespace-nowrap"
              >
                归档
              </button>
              <button
                onClick={() => {
                  setAmbientOpen(false)
                  onSelectSection('tags')
                }}
                data-active={activeSection === 'tags'}
                className="nav-tab text-xs py-1 whitespace-nowrap"
              >
                标签
              </button>
              <button
                onMouseEnter={() => router.prefetch('/works')}
                onClick={() => {
                  setAmbientOpen(false)
                  if (onOpenWorks) onOpenWorks()
                  else router.push('/works')
                }}
                data-active={activeWorks}
                className="nav-tab text-xs py-1 whitespace-nowrap"
              >
                作品
              </button>
              <button
                onMouseEnter={() => router.prefetch('/radar')}
                onClick={() => {
                  setAmbientOpen(false)
                  if (onOpenRadar) onOpenRadar()
                  else router.push('/radar')
                }}
                data-active={activeRadar}
                className="nav-tab text-xs py-1 whitespace-nowrap inline-flex items-center gap-1.5"
              >
                <span
                  className="w-1.5 h-1.5 rounded-full"
                  style={{
                    backgroundColor: 'var(--accent)',
                    boxShadow: '0 0 6px var(--accent)'
                  }}
                  aria-hidden="true"
                />
                <span>信息流</span>
              </button>
              {customNavPages.map((pg) => {
                if (pg.externalUrl) {
                  return (
                    <a
                      key={pg.id}
                      href={pg.externalUrl}
                      target="_blank"
                      rel="noreferrer"
                      onClick={() => setAmbientOpen(false)}
                      data-cursor="action"
                      className="nav-tab text-xs py-1 whitespace-nowrap hidden md:inline-flex items-center gap-0.5"
                    >
                      <span>{pg.title}</span>
                      <ArrowUpRight className="w-3 h-3 opacity-65" />
                    </a>
                  )
                }
                const pgSlug = (pg.slug || '').replace(/^\/+|\/+$/g, '').toLowerCase()
                const isCurrentPage =
                  !!normalizedActiveSlug &&
                  (normalizedActiveSlug === pgSlug || normalizedActiveSlug === pg.id.toLowerCase())
                return (
                  <button
                    key={pg.id}
                    onMouseEnter={() => {
                      router.prefetch(`/post/${encodeURIComponent(pg.slug || pg.id)}`)
                    }}
                    onClick={() => {
                      setAmbientOpen(false)
                      onOpenNavPage(pg)
                    }}
                    data-active={isCurrentPage}
                    className="nav-tab text-xs py-1 whitespace-nowrap hidden md:inline-block"
                  >
                    {pg.title}
                  </button>
                )
              })}
            </nav>

            {/* Right Zone: High-Frequency Tools + Ambient Trigger */}
            <div className="flex items-center gap-1 sm:gap-1.5 z-10 shrink-0">
              <Magnetic strength={0.2} maxOffset={5}>
                <button
                  onClick={() => {
                    setAmbientOpen(false)
                    onOpenAi()
                  }}
                  data-cursor="action"
                  className="group inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-1 rounded-full text-[11px] font-print font-semibold tracking-[0.12em] transition-all duration-300 hover:scale-[1.02]"
                  style={{
                    color: 'var(--accent)',
                    backgroundColor:
                      mood === 'dusk' ? 'rgba(240, 156, 82, 0.12)' : 'rgba(184, 59, 38, 0.075)',
                    border:
                      mood === 'dusk'
                        ? '1px solid rgba(240, 156, 82, 0.34)'
                        : '1px solid rgba(184, 59, 38, 0.24)'
                  }}
                >
                  <BrainCircuit className="w-3.5 h-3.5 transition-transform duration-300 group-hover:scale-110" />
                  <span className="hidden sm:inline">AI 观澜</span>
                  <span className="hidden md:inline font-mono text-[10px] opacity-65">⌘J</span>
                </button>
              </Magnetic>

              <button
                onClick={() => {
                  setAmbientOpen(false)
                  onOpenSearch()
                }}
                title="快速检索 (⌘K)"
                className="inline-flex items-center gap-1 px-2 py-1.5 rounded-full text-xs transition hover:bg-current/5"
                style={{ color: 'var(--muted)' }}
                aria-label="搜索文章"
              >
                <Search className="w-3.5 h-3.5" />
                <span className="hidden lg:inline font-mono text-[10px] opacity-75">⌘K</span>
              </button>

              <span
                className="w-[1px] h-3.5 mx-0.5 hidden sm:inline-block"
                style={{ backgroundColor: 'var(--rule-strong)' }}
                aria-hidden="true"
              />

              <button
                onClick={() => setAmbientOpen((prev) => !prev)}
                title={`当前意境：${activeMoodObj.label}（点击切换画卷与声景）`}
                aria-label="切换画卷意境与声景"
                aria-expanded={ambientOpen}
                className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-full transition hover:bg-current/5"
                style={{
                  color: ambientOpen ? 'var(--ink-strong)' : 'var(--muted)',
                  backgroundColor: ambientOpen
                    ? mood === 'dusk'
                      ? 'rgba(255,255,255,0.08)'
                      : 'rgba(26,36,34,0.06)'
                    : 'transparent'
                }}
              >
                <span
                  className="w-2.5 h-2.5 rounded-full transition-transform duration-300"
                  style={{
                    backgroundColor: activeMoodObj.swatch,
                    boxShadow: `0 0 10px ${activeMoodObj.swatch}`
                  }}
                />
                <span className="hidden lg:inline text-[11px] font-print tracking-wider">
                  意境
                </span>
              </button>

              {config.github && (
                <a
                  href={config.github}
                  target="_blank"
                  rel="noreferrer"
                  aria-label="GitHub"
                  className="p-1.5 rounded-full transition hover:bg-current/5"
                  style={{ color: 'var(--muted)' }}
                >
                  <Github className="w-3.5 h-3.5" />
                </a>
              )}
            </div>
          </div>

          {/* Ambient Realm Popover — rendered OUTSIDE .mac-glass so overflow:hidden never clips it */}
          {ambientOpen && (
            <div className="pointer-events-auto absolute right-2 sm:right-3 top-[58px] w-[308px] z-50">
              <div
                onMouseMove={handleGlassMove}
                className="mac-glass ambient-popover-enter rounded-[24px] p-4 shadow-2xl"
              >
              <div className="relative z-10">
                <div className="flex items-center justify-between mb-3 px-1">
                  <span
                    className="text-[11px] font-print font-semibold tracking-[0.22em]"
                    style={{ color: 'var(--ink-strong)' }}
                  >
                    画卷意境
                  </span>
                  <span
                    className="text-[10px] font-mono tracking-[0.16em] uppercase opacity-60"
                    style={{ color: 'var(--muted)' }}
                  >
                    <ScrambleText text="REALM SWITCH" scrambleOnMount={true} scrambleOnHover={true} />
                  </span>
                </div>

                <div className="space-y-2">
                  {WORLD_MOODS.map((m) => {
                    const active = mood === m.id
                    return (
                      <button
                        key={m.id}
                        onClick={() => triggerMoodSwitch(m.id)}
                        className="group w-full text-left flex items-center gap-3 p-2 rounded-2xl transition-all duration-300"
                        style={{
                          backgroundColor: active
                            ? mood === 'dusk'
                              ? 'rgba(255,255,255,0.09)'
                              : 'rgba(26,36,34,0.055)'
                            : 'transparent',
                          border: active
                            ? `1px solid ${m.swatch}66`
                            : '1px solid transparent',
                          color: active ? 'var(--ink-strong)' : 'var(--muted)'
                        }}
                      >
                        {/* Live Art Plate Thumbnail */}
                        <div className="relative w-14 h-10 rounded-xl overflow-hidden shrink-0 border border-current/15">
                          <img
                            src={m.preview}
                            alt={m.label}
                            className="w-full h-full object-cover transition-transform duration-500 ease-out group-hover:scale-115"
                          />
                          <span
                            className="absolute bottom-1 right-1 w-2 h-2 rounded-full"
                            style={{
                              backgroundColor: m.swatch,
                              boxShadow: `0 0 8px ${m.swatch}`
                            }}
                          />
                        </div>

                        <div className="min-w-0 flex-1">
                          <div className="font-print font-bold text-xs tracking-[0.14em] flex items-center gap-2">
                            <span style={{ color: 'var(--ink-strong)' }}>{m.label}</span>
                            {active && (
                              <span
                                className="text-[10px] font-print font-normal px-1.5 py-0.5 rounded-full"
                                style={{
                                  color: m.swatch,
                                  backgroundColor: `${m.swatch}1a`
                                }}
                              >
                                当前
                              </span>
                            )}
                          </div>
                          <div className="text-[11px] opacity-70 truncate mt-0.5">
                            {m.desc}
                          </div>
                        </div>
                      </button>
                    )
                  })}
                </div>

                <div
                  className="mt-3 pt-3 flex items-center justify-between px-1"
                  style={{ borderTop: '1px solid var(--rule)' }}
                >
                  <span className="text-[11px] font-print tracking-[0.14em] opacity-85">
                    松风剑鸣声景
                  </span>
                  <button
                    onClick={toggleAudio}
                    className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-print transition"
                    style={{
                      border: '1px solid var(--rule-strong)',
                      color: audioOn ? 'var(--accent)' : 'var(--muted)'
                    }}
                  >
                    {audioOn ? (
                      <>
                        <Volume2 className="w-3 h-3" />
                        <span>已开启</span>
                      </>
                    ) : (
                      <>
                        <VolumeX className="w-3 h-3" />
                        <span>静音</span>
                      </>
                    )}
                  </button>
                </div>
              </div>
              </div>
            </div>
          )}
        </div>
      </header>

      {/* Fullscreen "Sword-Slash Realm Transition" Overlay (一剑开天 · 换界剑光) */}
      {realmFx && (
        <div
          key={realmFx.key}
          className="fixed inset-0 z-[90] pointer-events-none overflow-hidden select-none"
          aria-hidden="true"
        >
          {/* Diagonal Luminous Veil Sweep */}
          <div
            className="absolute inset-0 realm-veil-sweep"
            style={{
              background: `linear-gradient(122deg, transparent 22%, ${realmFx.mood.swatch}28 46%, ${realmFx.mood.coreGlow} 50%, ${realmFx.mood.swatch}22 54%, transparent 78%)`
            }}
          />

          {/* Razor-Sharp Fluid Sword-Qi Slash Arc */}
          <svg
            viewBox="0 0 1600 900"
            preserveAspectRatio="none"
            className="absolute inset-0 w-full h-full"
          >
            <defs>
              <linearGradient id="realmSlashGrad" x1="0%" y1="100%" x2="100%" y2="0%">
                <stop offset="0%" stopColor={realmFx.mood.swatch} stopOpacity="0" />
                <stop offset="28%" stopColor={realmFx.mood.swatch} stopOpacity="0.95" />
                <stop offset="52%" stopColor="#ffffff" stopOpacity="1" />
                <stop offset="80%" stopColor={realmFx.mood.swatch} stopOpacity="0.9" />
                <stop offset="100%" stopColor="#ffffff" stopOpacity="0" />
              </linearGradient>
              <filter id="realmSlashGlow" x="-20%" y="-20%" width="140%" height="140%">
                <feGaussianBlur stdDeviation="10" result="blur" />
                <feMerge>
                  <feMergeNode in="blur" />
                  <feMergeNode in="SourceGraphic" />
                </feMerge>
              </filter>
            </defs>

            {/* Outer aura arc */}
            <path
              d="M -120 840 Q 620 470 1720 40"
              fill="none"
              stroke={realmFx.mood.swatch}
              strokeWidth="22"
              strokeLinecap="round"
              opacity="0.38"
              filter="url(#realmSlashGlow)"
              className="realm-slash-stroke"
            />
            {/* Inner incandescent sword-edge */}
            <path
              d="M -120 840 Q 620 470 1720 40"
              fill="none"
              stroke="url(#realmSlashGrad)"
              strokeWidth="5.5"
              strokeLinecap="round"
              filter="url(#realmSlashGlow)"
              className="realm-slash-stroke"
            />
            {/* Secondary trailing sword-qi wisp */}
            <path
              d="M -60 885 Q 690 515 1740 95"
              fill="none"
              stroke={realmFx.mood.swatch}
              strokeWidth="2"
              strokeLinecap="round"
              opacity="0.7"
              className="realm-slash-stroke-trail"
            />
          </svg>

          {/* Brief Poetic Realm Stamp in Center */}
          <div className="absolute inset-0 flex items-center justify-center">
            <div className="realm-seal-flash flex flex-col items-center gap-2.5">
              <div
                className="font-print font-black text-2xl sm:text-3xl tracking-[0.42em] pl-[0.42em]"
                style={{
                  color: realmFx.mood.id === 'dusk' ? '#f7f3eb' : '#161a20',
                  textShadow: `0 0 28px ${realmFx.mood.coreGlow}`
                }}
              >
                {realmFx.mood.spacedLabel}
              </div>
              <div
                className="w-12 h-[1.5px]"
                style={{
                  background: `linear-gradient(90deg, transparent, ${realmFx.mood.swatch}, transparent)`
                }}
              />
            </div>
          </div>
        </div>
      )}
    </>
  )
}
