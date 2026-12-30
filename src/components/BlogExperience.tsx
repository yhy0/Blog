'use client'

import { useEffect, useMemo, useRef, useState, type MouseEvent } from 'react'
import { useRouter } from 'next/navigation'
import Lenis from 'lenis'
import {
  ArrowUpRight,
  Command,
  Rss,
  Search,
  Sparkles,
  X
} from 'lucide-react'
import CinemaWorld, { type CameraTelemetry, type WorldMood } from './CinemaWorld'
import KineticMatrix from './KineticMatrix'
import PrecisionCursor from './PrecisionCursor'
import VernierRail from './VernierRail'
import TelemetryDivider from './TelemetryDivider'
import CreatorHub from './CreatorHub'
import RadarTicker from './RadarTicker'
import KnowledgeConstellation from './KnowledgeConstellation'
import LeadArtSculpture from './LeadArtSculpture'
import ScrambleText from './ScrambleText'
import Magnetic from './Magnetic'
import RollingNumber from './RollingNumber'
import SwordSlogan from './SwordSlogan'
import AiOracleModal from './AiOracleModal'
import SiteHeader, { type NavSection } from './SiteHeader'
import { useRouteTransition } from './RouteTransitionProvider'
import type { BlogPost, NavPage, RadarSignal, SiteData } from '@/lib/notion'
import type { CreatorStats } from '@/lib/creatorStats'
import type { TelemetryDailyPoint } from '@/lib/telemetry'

interface BlogExperienceProps {
  siteData: SiteData
  creatorStats: CreatorStats
  radarSignals?: RadarSignal[]
  dailyTrend?: TelemetryDailyPoint[]
}

type ArchiveView = NavSection

const HERO_LAYOUT: Record<
  WorldMood,
  {
    sectionClass: string
    align: 'left' | 'center' | 'right'
    actionsClass: string
  }
> = {
  dusk: {
    sectionClass: 'justify-start items-start pt-[16vh] sm:pt-[18vh] pb-16 text-left',
    align: 'left',
    actionsClass: 'justify-start'
  },
  sumi: {
    sectionClass: 'justify-start items-center pt-[14vh] sm:pt-[15vh] pb-16 text-center',
    align: 'center',
    actionsClass: 'justify-center'
  },
  celadon: {
    sectionClass: 'justify-end items-end pt-28 pb-[11vh] sm:pb-[13vh] text-right',
    align: 'right',
    actionsClass: 'justify-end'
  }
}

const PAGE_SIZE = 10

export default function BlogExperience({
  siteData,
  creatorStats,
  radarSignals = [],
  dailyTrend = []
}: BlogExperienceProps) {
  const router = useRouter()
  const { navigate, isTransitioning } = useRouteTransition()
  const progressRef = useRef(0)
  const velocityRef = useRef(0)
  const warpRef = useRef(0)
  const telemetryRef = useRef<CameraTelemetry>({
    zoom: 1.03,
    focalMm: 27,
    actLabel: '远景定场',
    blur: 0
  })

  const lenisRef = useRef<Lenis | null>(null)
  const archiveRef = useRef<HTMLElement>(null)
  const listContainerRef = useRef<HTMLDivElement>(null)
  const loadMoreRef = useRef<HTMLDivElement>(null)

  const [mood, setMood] = useState<WorldMood>('dusk')
  const [viewMode, setViewMode] = useState<ArchiveView>('posts')
  const [selectedTag, setSelectedTag] = useState<string | null>(null)
  const [scrollP, setScrollP] = useState(0)
  const [hud, setHud] = useState<CameraTelemetry>({
    zoom: 1.03,
    focalMm: 27,
    actLabel: '远景定场',
    blur: 0
  })
  const [selectedCategory, setSelectedCategory] = useState<string>('全部')
  const [searchQuery, setSearchQuery] = useState('')
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE)
  const [hoveredId, setHoveredId] = useState<string | null>(null)
  const [revealedIds, setRevealedIds] = useState<Set<string>>(() => new Set())
  const [cmdOpen, setCmdOpen] = useState(false)
  const [aiOpen, setAiOpen] = useState(false)
  const [siteViews, setSiteViews] = useState<{ pv: number; uv: number }>({ pv: 0, uv: 0 })

  const siteCfg = siteData.config
  const customNavPages = useMemo(
    () => (siteCfg.customMenu ? (siteData.pages || []).slice(0, 5) : []),
    [siteData.pages, siteCfg.customMenu]
  )
  const heroGreeting = useMemo(() => {
    const second = siteCfg.greetingWords?.[1]
    if (second) return second
    return siteCfg.description || siteCfg.bio || ''
  }, [siteCfg])

  useEffect(() => {
    const saved = window.localStorage.getItem('fireline-world-mood')
    if (saved === 'celadon' || saved === 'sumi' || saved === 'dusk') {
      setMood(saved)
    }
    const params = new URLSearchParams(window.location.search)
    const view = params.get('view')
    if (view === 'posts' || view === 'archive' || view === 'tags') {
      setViewMode(view)
      setTimeout(() => {
        if (archiveRef.current && lenisRef.current) {
          lenisRef.current.scrollTo(archiveRef.current, { offset: -76, duration: 1.0 })
        }
      }, 120)
    }

    // Record & fetch live site PV/UV asynchronously without blocking render
    fetch('/api/views', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ path: '/' })
    })
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (data && (data.sitePv > 0 || data.siteUv > 0)) {
          setSiteViews({ pv: Number(data.sitePv || 0), uv: Number(data.siteUv || 0) })
        }
      })
      .catch(() => {})
  }, [])


  const selectMood = (next: WorldMood) => {
    setMood(next)
    window.localStorage.setItem('fireline-world-mood', next)
  }


  const jumpToArchiveView = (nextView: ArchiveView) => {
    setViewMode(nextView)
    if (archiveRef.current && lenisRef.current) {
      lenisRef.current.scrollTo(archiveRef.current, { offset: -76, duration: 1.35 })
    }
  }

  useEffect(() => {
    const lenis = new Lenis({
      duration: 1.32,
      easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
      smoothWheel: true,
      wheelMultiplier: 0.92
    })
    lenisRef.current = lenis

    let smoothSkew = 0
    let lastHudUpdate = 0

    const syncScroll = () => {
      const docH = Math.max(document.documentElement.scrollHeight - window.innerHeight, 1)
      const p = Math.min(Math.max(window.scrollY / docH, 0), 1)
      progressRef.current = p
      setScrollP(p)
    }

    lenis.on('scroll', syncScroll)
    syncScroll()

    let rafId = 0
    const raf = (time: number) => {
      lenis.raf(time)
      const vel = lenis.velocity || 0
      velocityRef.current = vel

      const targetSkew = Math.max(-2.6, Math.min(2.6, vel * 0.048))
      smoothSkew += (targetSkew - smoothSkew) * 0.12

      if (listContainerRef.current) {
        listContainerRef.current.style.setProperty('--scroll-tilt', `${smoothSkew.toFixed(3)}deg`)
      }

      if (time - lastHudUpdate > 75) {
        lastHudUpdate = time
        const t = telemetryRef.current
        setHud((prev) =>
          prev.focalMm === t.focalMm && prev.actLabel === t.actLabel ? prev : { ...t }
        )
      }

      rafId = requestAnimationFrame(raf)
    }
    rafId = requestAnimationFrame(raf)

    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault()
        setAiOpen(false)
            setCmdOpen((prev) => !prev)
      } else if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'j') {
        e.preventDefault()
        setCmdOpen(false)
            setAiOpen((prev) => !prev)
      } else if (e.key === 'Escape') {
        setCmdOpen(false)
        setAiOpen(false)
          }
    }

    window.addEventListener('keydown', onKeyDown)
    return () => {
      cancelAnimationFrame(rafId)
      window.removeEventListener('keydown', onKeyDown)
      lenis.destroy()
      lenisRef.current = null
    }
  }, [])

  const filteredPosts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase()
    return siteData.posts.filter((post) => {
      const catOk = selectedCategory === '全部' || post.category === selectedCategory
      if (!catOk) return false
      if (!q) return true
      return (
        post.title.toLowerCase().includes(q) ||
        post.summary.toLowerCase().includes(q) ||
        post.category.toLowerCase().includes(q) ||
        post.tags.some((t) => t.toLowerCase().includes(q))
      )
    })
  }, [siteData.posts, selectedCategory, searchQuery])

  const archiveByYear = useMemo(() => {
    const map = new Map<string, BlogPost[]>()
    for (const post of siteData.posts) {
      const year = (post.date || '').slice(0, 4) || '未标注年份'
      const list = map.get(year) || []
      list.push(post)
      map.set(year, list)
    }
    return Array.from(map.entries()).sort((a, b) => b[0].localeCompare(a[0]))
  }, [siteData.posts])

  const tagFilteredPosts = useMemo(() => {
    if (!selectedTag) return siteData.posts.slice(0, 12)
    return siteData.posts.filter((p) => p.tags.includes(selectedTag))
  }, [siteData.posts, selectedTag])

  const displayedPosts = useMemo(
    () => filteredPosts.slice(0, visibleCount),
    [filteredPosts, visibleCount]
  )

  useEffect(() => {
    setVisibleCount(PAGE_SIZE)
  }, [selectedCategory, searchQuery])

  useEffect(() => {
    const sentinel = loadMoreRef.current
    if (!sentinel || viewMode !== 'posts' || visibleCount >= filteredPosts.length) return
    const io = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) {
          setVisibleCount((prev) => Math.min(prev + PAGE_SIZE, filteredPosts.length))
        }
      },
      { rootMargin: '220px' }
    )
    io.observe(sentinel)
    return () => io.disconnect()
  }, [visibleCount, filteredPosts.length, viewMode])

  useEffect(() => {
    const container = listContainerRef.current
    if (!container || viewMode !== 'posts') return
    const cards = Array.from(container.querySelectorAll<HTMLElement>('[data-post-id]'))
    const io = new IntersectionObserver(
      (entries) => {
        const newlyVisible: string[] = []
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            const id = (entry.target as HTMLElement).dataset.postId
            if (id) newlyVisible.push(id)
            io.unobserve(entry.target)
          }
        })
        if (newlyVisible.length > 0) {
          setRevealedIds((prev) => {
            const next = new Set(prev)
            newlyVisible.forEach((id) => next.add(id))
            return next
          })
        }
      },
      { threshold: 0.08, rootMargin: '0px 0px -30px 0px' }
    )
    cards.forEach((card) => io.observe(card))
    return () => io.disconnect()
  }, [displayedPosts, viewMode])

  const getPostHref = (post: BlogPost) =>
    `/post/${encodeURIComponent(post.slug || post.id)}`

  const isModifiedClick = (e: MouseEvent) =>
    e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0

  const openArticleWithLensDive = (post: BlogPost) => {
    if (post.externalUrl) {
      window.open(post.externalUrl, '_blank', 'noopener,noreferrer')
      return
    }
    const href = `/post/${encodeURIComponent(post.slug || post.id)}`
    warpRef.current = 1.0
    navigate(href, {
      title: post.title,
      subtitle: post.category,
      direction: 'push-in'
    })
  }

  const openWorksShowcase = () => {
    warpRef.current = 1.0
    navigate('/works', {
      title: '开源作品陈列柜',
      subtitle: 'WORKS SHOWCASE',
      direction: 'push-in'
    })
  }

  const openRadarFeed = () => {
    warpRef.current = 1.0
    navigate('/radar', {
      title: '观澜雷达 · 情报流',
      subtitle: 'GROK SIGNAL RADAR',
      direction: 'push-in'
    })
  }

  const openCustomNavPage = (pg: NavPage) => {
    if (pg.externalUrl) {
      window.open(pg.externalUrl, '_blank', 'noopener,noreferrer')
      return
    }
    const norm = (pg.slug || '').replace(/^\/+|\/+$/g, '').toLowerCase()
    if (norm === 'works' || norm === 'projects' || norm === 'portfolio') {
      openWorksShowcase()
      return
    }
    if (norm === 'radar' || norm === 'intel' || norm === 'signal' || norm === 'signals') {
      openRadarFeed()
      return
    }
    warpRef.current = 1.0
    navigate(`/post/${encodeURIComponent(pg.slug || pg.id)}`, {
      title: pg.title,
      subtitle: '页面',
      direction: 'push-in'
    })
  }

  const handleGlassMove = (e: MouseEvent<HTMLElement>) => {
    const rect = e.currentTarget.getBoundingClientRect()
    const lx = e.clientX - rect.left
    const ly = e.clientY - rect.top
    e.currentTarget.style.setProperty('--gx', `${lx}px`)
    e.currentTarget.style.setProperty('--gy', `${ly}px`)
  }

  const handleCardMove = (e: MouseEvent<HTMLElement>) => {
    const rect = e.currentTarget.getBoundingClientRect()
    const lx = e.clientX - rect.left
    const ly = e.clientY - rect.top
    const nx = (lx / rect.width - 0.5) * 2
    const ny = (ly / rect.height - 0.5) * 2
    e.currentTarget.style.setProperty('--gx', `${lx}px`)
    e.currentTarget.style.setProperty('--gy', `${ly}px`)
    e.currentTarget.style.setProperty('--card-rx', `${(-ny * 2.4).toFixed(2)}deg`)
    e.currentTarget.style.setProperty('--card-ry', `${(nx * 2.8).toFixed(2)}deg`)
  }

  const handleCardLeave = (e: MouseEvent<HTMLElement>) => {
    e.currentTarget.style.setProperty('--card-rx', '0deg')
    e.currentTarget.style.setProperty('--card-ry', '0deg')
  }

  const heroExit = Math.min(Math.max(scrollP / 0.16, 0), 1)

  return (
    <div
      className={`relative min-h-screen transition-colors duration-700 mood-${mood}`}
      style={{ color: 'var(--ink)' }}
    >
      <CinemaWorld
        mood={mood}
        progressRef={progressRef}
        velocityRef={velocityRef}
        warpRef={warpRef}
        telemetryRef={telemetryRef}
        mode="cinema"
      />
      <KineticMatrix mood={mood} progressRef={progressRef} />
      <PrecisionCursor />
      <VernierRail scrollP={scrollP} hud={hud} postCount={siteData.totalCount} />

      {/* Persistent Unified Top Navigation Bar */}
      <SiteHeader
        mood={mood}
        onSelectMood={selectMood}
        config={siteCfg}
        customNavPages={customNavPages}
        activeSection={viewMode === 'posts' ? (scrollP > 0.25 ? 'posts' : null) : viewMode}
        elevated={scrollP > 0.04}
        onLogoClick={() => lenisRef.current?.scrollTo(0, { duration: 1.35 })}
        onSelectSection={jumpToArchiveView}
        onOpenWorks={openWorksShowcase}
        onOpenRadar={openRadarFeed}
        onOpenNavPage={openCustomNavPage}
        onOpenAi={() => setAiOpen(true)}
        onOpenSearch={() => setCmdOpen(true)}
      />

      <main
        className="relative z-10 scene-dolly-in transition-all duration-500"
        style={{
          transform: isTransitioning ? 'scale(1.035)' : undefined,
          opacity: isTransitioning ? 0.35 : undefined,
          filter: isTransitioning ? 'blur(6px)' : undefined
        }}
      >
        <section
          className={`relative min-h-screen max-w-6xl mx-auto px-6 sm:px-10 md:px-14 flex flex-col transition-all duration-700 ${HERO_LAYOUT[mood].sectionClass}`}
        >
          {/* Subtle Optical Viewfinder Corner Marks (fade out cleanly on scroll) */}
          <div
            className="pointer-events-none select-none hidden md:block"
            style={{ opacity: Math.max(0, (1 - heroExit * 1.4) * 0.42) }}
            aria-hidden="true"
          >
            <span
              className="fixed left-6 bottom-7 text-[10px] font-mono tracking-[0.22em]"
              style={{ color: 'var(--muted)' }}
            >
              LIGHT · BLADE · <RollingNumber value={String(siteData.totalCount).padStart(2, '0')} duration={760} /> ARCHIVES
            </span>
          </div>

          <div
            className="max-w-2xl will-change-transform"
            style={{
              transform: `translateY(${heroExit * -48}px) scale(${1 + heroExit * 0.08})`,
              opacity: Math.max(0, 1 - heroExit * 1.25),
              filter: heroExit > 0.1 ? `blur(${(heroExit - 0.1) * 8}px)` : 'none'
            }}
          >
            <div className="cinema-enter folio mb-4">
              <ScrambleText
                text="剑仙 · SWORDSMAN · yhy0"
                scrambleOnMount={true}
                scrambleOnHover={true}
                duration={420}
              />
            </div>

            <SwordSlogan mood={mood} align={HERO_LAYOUT[mood].align} />

            {heroGreeting && (
              <p
                className={`cinema-enter-2 font-hand text-base sm:text-lg leading-relaxed mt-5 max-w-xl ${
                  HERO_LAYOUT[mood].align === 'center'
                    ? 'mx-auto'
                    : HERO_LAYOUT[mood].align === 'right'
                      ? 'ml-auto'
                      : ''
                }`}
                style={{ color: 'var(--muted)' }}
              >
                {heroGreeting}
              </p>
            )}

            <div
              className={`cinema-enter-3 mt-7 flex flex-wrap items-center gap-3 ${HERO_LAYOUT[mood].actionsClass}`}
            >
              <Magnetic strength={0.26} maxOffset={8}>
                <button
                  onClick={() => setAiOpen(true)}
                  data-cursor="action"
                  className="mac-glass inline-flex items-center gap-2 px-4 py-2.5 rounded-full text-xs font-print font-semibold tracking-wider hover:scale-[1.02] transition"
                >
                  <Sparkles className="w-3.5 h-3.5 relative z-10" style={{ color: 'var(--accent)' }} />
                  <span className="relative z-10">AI 观澜全站</span>
                </button>
              </Magnetic>
              <Magnetic strength={0.22} maxOffset={7}>
                <button
                  type="button"
                  onMouseEnter={() => router.prefetch('/works')}
                  onClick={openWorksShowcase}
                  data-cursor="action"
                  className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-full text-xs font-print font-semibold tracking-wider transition hover:opacity-90 hover:border-[var(--accent)]"
                  style={{ border: '1px solid var(--rule-strong)', color: 'var(--tab-ink)' }}
                >
                  <ScrambleText text="开源作品" scrambleOnHover={true} duration={240} />
                  <ArrowUpRight className="w-3.5 h-3.5" style={{ color: 'var(--accent)' }} />
                </button>
              </Magnetic>
            </div>
          </div>

          {/* Restrained Bottom Scroll Cue */}
          <button
            type="button"
            onClick={() => jumpToArchiveView('posts')}
            data-cursor="action"
            aria-label="向下展卷阅读文章"
            className="absolute bottom-7 left-1/2 -translate-x-1/2 flex flex-col items-center gap-2 transition-opacity duration-300 hover:opacity-100"
            style={{
              color: 'var(--muted)',
              opacity: Math.max(0, (1 - heroExit * 2.2) * 0.72),
              pointerEvents: heroExit > 0.35 ? 'none' : 'auto'
            }}
          >
            <span className="text-[9px] font-mono tracking-[0.28em] uppercase">
              SCROLL · 展卷
            </span>
            <span className="w-[1px] h-7 overflow-hidden relative bg-current/20">
              <span
                className="block w-full h-full scroll-pulse-line"
                style={{ backgroundColor: 'var(--accent)' }}
              />
            </span>
          </button>
        </section>

        <section className="relative h-[12vh] pointer-events-none select-none" aria-hidden="true" />

        <TelemetryDivider
          mood={mood}
          scrollP={scrollP}
          totalPosts={siteData.totalCount}
          categoryCount={siteData.categories.length}
        />

        {viewMode === 'posts' && (
          <>
            <CreatorHub
              stats={creatorStats}
              config={siteCfg}
              mood={mood}
              sitePv={siteViews.pv}
              siteUv={siteViews.uv}
              totalPosts={siteData.totalCount}
              dailyTrend={dailyTrend}
            />
            <RadarTicker signals={radarSignals} mood={mood} />
            <KnowledgeConstellation
              siteData={siteData}
              mood={mood}
              selectedCategory={selectedCategory}
              onSelectCategory={(cat) => {
                setSelectedCategory(cat)
                jumpToArchiveView('posts')
              }}
              onSelectTag={(tag) => {
                setSelectedTag(tag)
                jumpToArchiveView('tags')
              }}
              onOpenPost={openArticleWithLensDive}
              onOpenAi={() => setAiOpen(true)}
            />
          </>
        )}

        <section ref={archiveRef} className="max-w-6xl mx-auto px-4 sm:px-8 pb-28">
          {siteData.error && (
            <div
              className="mb-6 p-4 rounded-2xl text-sm leading-relaxed"
              style={{
                border: '1px solid var(--accent)',
                color: 'var(--accent)',
                backgroundColor: 'rgba(173, 57, 35, 0.06)'
              }}
            >
              Notion 数据拉取提示：{siteData.error}
            </div>
          )}

          {viewMode === 'posts' && (
            <>
              <div className="sticky top-20 z-20 mb-8">
                <div
                  onMouseMove={handleGlassMove}
                  className="mac-glass rounded-2xl px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                >
                  <div className="relative z-10 flex items-center gap-4 overflow-x-auto no-scrollbar py-0.5">
                    <button
                      onClick={() => setSelectedCategory('全部')}
                      data-active={selectedCategory === '全部'}
                      className="nav-tab text-xs py-1 whitespace-nowrap"
                    >
                      全部 (<RollingNumber value={siteData.totalCount} duration={680} />)
                    </button>
                    {siteData.categories.map((cat) => (
                      <button
                        key={cat.name}
                        onClick={() => setSelectedCategory(cat.name)}
                        data-active={selectedCategory === cat.name}
                        className="nav-tab text-xs py-1 whitespace-nowrap"
                      >
                        {cat.name} (<RollingNumber value={cat.count} duration={680} />)
                      </button>
                    ))}
                  </div>

                  <div className="relative z-10 w-full sm:w-56 shrink-0">
                    <Search
                      className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                      style={{ color: 'var(--muted)' }}
                    />
                    <input
                      type="text"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder="实时过滤文章..."
                      className="w-full pl-8 pr-3 py-1.5 rounded-full text-xs bg-transparent focus:outline-none"
                      style={{ border: '1px solid var(--rule-strong)' }}
                    />
                  </div>
                </div>
              </div>

              <div
                ref={listContainerRef}
                className="grid grid-cols-1 md:grid-cols-2 gap-5 [perspective:1200px]"
                onMouseLeave={() => setHoveredId(null)}
              >
                {displayedPosts.length === 0 ? (
                  <div
                    className="md:col-span-2 mac-glass rounded-3xl py-20 text-center text-sm"
                    style={{ color: 'var(--muted)' }}
                  >
                    暂无匹配的文章。
                  </div>
                ) : (
                  displayedPosts.map((post, idx) => {
                    const revealed = revealedIds.has(post.id) || idx < 4
                    const isHovered = hoveredId === post.id
                    const isDimmed = hoveredId !== null && !isHovered
                    const isLeadFeature = idx === 0 && selectedCategory === '全部' && !searchQuery.trim()
                    const serialCode = `#${String(idx + 1).padStart(3, '0')}/${String(filteredPosts.length).padStart(3, '0')}`

                    if (isLeadFeature) {
                      return (
                        <article
                          key={post.id}
                          data-post-id={post.id}
                          data-cursor="read"
                          data-cursor-label={post.externalUrl ? '原文 · WECHAT' : '首卷 · READ'}
                          onMouseEnter={() => {
                            setHoveredId(post.id)
                            if (!post.externalUrl) {
                              router.prefetch(`/post/${encodeURIComponent(post.slug || post.id)}`)
                            }
                          }}
                          onMouseMove={handleCardMove}
                          onMouseLeave={handleCardLeave}
                          onClick={() => openArticleWithLensDive(post)}
                          className="md:col-span-2 mac-glass kinetic-card blade-card group cursor-pointer rounded-[30px] overflow-hidden min-h-[340px] sm:min-h-[380px] flex flex-col justify-between will-change-transform"
                          data-revealed={revealed}
                          data-focused={isHovered}
                          data-dimmed={isDimmed}
                        >
                          <span className="blade-edge-sweep" aria-hidden="true" />
                          <span className="blade-corner blade-corner-tl" aria-hidden="true" />
                          <span className="blade-corner blade-corner-br" aria-hidden="true" />

                          {post.cover ? (
                            <>
                              <img
                                src={post.cover}
                                alt={post.title}
                                className="absolute inset-0 w-full h-full object-cover scale-[1.02] group-hover:scale-105 transition-transform duration-700 ease-out brightness-[0.82]"
                              />
                              <div
                                className="absolute inset-0"
                                style={{
                                  background:
                                    'linear-gradient(180deg, rgba(10,12,16,0.28) 0%, rgba(10,12,16,0.16) 44%, rgba(10,12,16,0.52) 100%)'
                                }}
                              />
                              {/* Prominent Reeded Glass (长虹玻璃) architectural lower showcase veil */}
                              <div
                                aria-hidden="true"
                                className="reeded-glass-strong absolute inset-x-0 bottom-0 h-[58%] pointer-events-none"
                              />
                            </>
                          ) : (
                            <LeadArtSculpture mood={mood} />
                          )}

                          {/* Top Editorial Strip */}
                          <div className="relative z-10 p-6 sm:p-8 flex items-center justify-between gap-3">
                            <div
                              className={
                                post.cover
                                  ? 'inline-flex items-center gap-2 px-3 py-1 rounded-full text-[11px] font-mono backdrop-blur-md bg-black/35 text-white/95 border border-white/20'
                                  : 'inline-flex items-center gap-2 px-3 py-1 rounded-full text-[11px] font-mono backdrop-blur-md'
                              }
                              style={
                                post.cover
                                  ? undefined
                                  : {
                                      backgroundColor: 'var(--surface-l1)',
                                      border: '1px solid var(--rule-strong)',
                                      color: 'var(--ink)'
                                    }
                              }
                            >
                              <span
                                className="w-1.5 h-1.5 rounded-full"
                                style={{ backgroundColor: 'var(--accent)' }}
                              />
                              <span>FEATURED · 首卷精选</span>
                              <span className="opacity-50">·</span>
                              <span>{serialCode}</span>
                            </div>
                            <span
                              className={
                                post.cover
                                  ? 'px-3 py-1 rounded-full text-[11px] font-print tracking-[0.14em] backdrop-blur-md bg-black/35 text-white/95 border border-white/20'
                                  : 'px-3 py-1 rounded-full text-[11px] font-print tracking-[0.14em] backdrop-blur-md'
                              }
                              style={
                                post.cover
                                  ? undefined
                                  : {
                                      backgroundColor: 'var(--surface-l1)',
                                      border: '1px solid var(--rule-strong)',
                                      color: 'var(--muted)'
                                    }
                              }
                            >
                              {post.category} · {post.date}
                              {post.wechatReads ? (
                                <span className="font-mono ml-1.5">
                                  ·{' '}
                                  <RollingNumber
                                    value={
                                      post.wechatReads >= 1000
                                        ? `${(post.wechatReads / 1000).toFixed(1)}k`
                                        : post.wechatReads
                                    }
                                    duration={700}
                                  />{' '}
                                  阅读
                                </span>
                              ) : null}
                            </span>
                          </div>

                          {/* Bottom Reeded-Glass Editorial Content */}
                          <div className="relative z-10 p-6 sm:p-8 md:p-10 flex flex-col md:flex-row md:items-end justify-between gap-6">
                            <div className="max-w-3xl">
                              <h2
                                className="font-print font-black text-2xl sm:text-3xl md:text-4xl leading-[1.28] tracking-[0.03em] group-hover:text-[var(--accent)] transition-colors duration-300"
                                style={{ color: post.cover ? '#ffffff' : 'var(--ink-strong)' }}
                              >
                                <a
                                  href={getPostHref(post)}
                                  onClick={(e) => {
                                    if (isModifiedClick(e)) {
                                      e.stopPropagation()
                                      return
                                    }
                                    e.preventDefault()
                                    e.stopPropagation()
                                    openArticleWithLensDive(post)
                                  }}
                                  className="hover:text-[var(--accent)] transition-colors duration-300"
                                >
                                  {post.title}
                                </a>
                              </h2>
                              {post.summary && (
                                <p
                                  className="mt-3 text-sm sm:text-base leading-relaxed line-clamp-2 font-hand"
                                  style={{ color: post.cover ? 'rgba(255,255,255,0.86)' : 'var(--muted)' }}
                                >
                                  {post.summary}
                                </p>
                              )}
                              {post.tags.length > 0 && (
                                <div className="mt-4 flex flex-wrap gap-2">
                                  {post.tags.slice(0, 5).map((tag) => (
                                    <button
                                      key={tag}
                                      type="button"
                                      onClick={(e) => {
                                        e.stopPropagation()
                                        setSelectedTag(tag)
                                        jumpToArchiveView('tags')
                                      }}
                                      className={
                                        post.cover
                                          ? 'font-mono text-[11px] px-2.5 py-0.5 rounded-full bg-black/40 backdrop-blur-md border border-white/25 text-white/95 hover:border-[var(--accent)] transition'
                                          : 'tag-chip tag-chip-interactive text-[11.5px] px-2.5 py-0.5 rounded-full'
                                      }
                                    >
                                      <span style={{ color: 'var(--accent)' }}>#</span>
                                      {tag}
                                    </button>
                                  ))}
                                </div>
                              )}
                            </div>

                            <Magnetic strength={0.25} maxOffset={6} className="shrink-0">
                              <div
                                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full text-xs font-print font-semibold tracking-wider transition-all duration-300 group-hover:scale-105"
                                style={{
                                  backgroundColor: post.cover ? '#ffffff' : 'var(--ink)',
                                  color: post.cover ? '#0d1016' : 'var(--paper)'
                                }}
                              >
                                <span>展卷精读</span>
                                <ArrowUpRight className="w-4 h-4" />
                              </div>
                            </Magnetic>
                          </div>
                        </article>
                      )
                    }

                    return (
                      <article
                        key={post.id}
                        data-post-id={post.id}
                        data-cursor="read"
                        data-cursor-label={post.externalUrl ? '原文 · WECHAT' : '阅 · READ'}
                        onMouseEnter={() => {
                          setHoveredId(post.id)
                          if (!post.externalUrl) {
                            router.prefetch(`/post/${encodeURIComponent(post.slug || post.id)}`)
                          }
                        }}
                        onMouseMove={handleCardMove}
                        onMouseLeave={handleCardLeave}
                        onClick={() => openArticleWithLensDive(post)}
                        className="mac-glass kinetic-card blade-card group cursor-pointer rounded-[26px] overflow-hidden flex flex-col justify-between will-change-transform"
                        data-revealed={revealed}
                        data-focused={isHovered}
                        data-dimmed={isDimmed}
                        style={{
                          transitionDelay: revealed ? '0ms' : `${Math.min(idx % 6, 5) * 48}ms`
                        }}
                      >
                        <span className="blade-edge-sweep" aria-hidden="true" />
                        <span className="blade-corner blade-corner-tl" aria-hidden="true" />
                        <span className="blade-corner blade-corner-br" aria-hidden="true" />

                        {/* Editorial Cover with Reeded Glass Caption Strip (or Oversized Index Numerals) */}
                        {post.cover ? (
                          <div className="relative h-44 sm:h-48 w-full overflow-hidden">
                            <img
                              src={post.cover}
                              alt={post.title}
                              loading="lazy"
                              className="w-full h-full object-cover transition-transform duration-700 ease-out group-hover:scale-108"
                            />
                            <div className="reeded-glass-strong absolute inset-x-0 bottom-0 px-5 py-2 flex items-center justify-between text-[11px] font-mono text-white/95">
                              <span>{serialCode}</span>
                              <span className="font-print tracking-[0.12em]">{post.category}</span>
                            </div>
                          </div>
                        ) : (
                          <div
                            className="relative px-6 pt-5 pb-1 flex items-center justify-between"
                          >
                            <span
                              className="text-[10px] font-mono tabular-nums tracking-[0.14em] opacity-60"
                              style={{ color: 'var(--muted)' }}
                            >
                              <ScrambleText text={serialCode} scrambleOnHover={true} duration={240} />
                            </span>
                            <span
                              className="font-print font-black text-3xl leading-none opacity-[0.09] select-none pointer-events-none"
                              style={{ color: 'var(--ink-strong)' }}
                            >
                              {String(idx + 1).padStart(2, '0')}
                            </span>
                          </div>
                        )}

                        <div className="relative z-10 p-5 sm:p-6 flex-1 flex flex-col justify-between">
                          <div>
                            <div className="flex flex-wrap items-center gap-2 text-xs mb-2.5">
                              {!post.cover && (
                                <>
                                  <span
                                    className="font-print font-semibold tracking-[0.14em]"
                                    style={{ color: 'var(--accent)' }}
                                  >
                                    {post.category}
                                  </span>
                                  <span className="opacity-30">·</span>
                                </>
                              )}
                              <time className="font-mono tabular-nums text-[11px]" style={{ color: 'var(--muted)' }}>
                                {post.date}
                              </time>
                              {(post.wechatReads || post.originPlatform || post.externalUrl) && (
                                <>
                                  <span className="opacity-25">·</span>
                                  <span
                                    className="inline-flex items-center gap-1 text-[10px] font-mono px-2 py-0.5 rounded-full"
                                    style={{
                                      color: 'var(--accent)',
                                      border: '1px solid var(--rule-strong)'
                                    }}
                                  >
                                    {post.externalUrl
                                      ? '公众号原文'
                                      : post.originPlatform
                                        ? `${post.originPlatform}首发`
                                        : '公众号'}
                                    {post.wechatReads ? (
                                      <>
                                        {' '}·{' '}
                                        <RollingNumber
                                          value={post.wechatReads >= 1000 ? `${(post.wechatReads / 1000).toFixed(1)}k` : post.wechatReads}
                                          duration={700}
                                        />
                                      </>
                                    ) : null}
                                    {post.externalUrl && <ArrowUpRight className="w-3 h-3" />}
                                  </span>
                                </>
                              )}
                            </div>

                            <h2
                              className="font-print font-bold text-lg sm:text-xl leading-snug tracking-[0.02em] group-hover:text-[var(--accent)] transition-colors duration-300 line-clamp-2"
                              style={{ color: 'var(--ink-strong)' }}
                            >
                              <a
                                href={getPostHref(post)}
                                onClick={(e) => {
                                  if (isModifiedClick(e)) {
                                    e.stopPropagation()
                                    return
                                  }
                                  e.preventDefault()
                                  e.stopPropagation()
                                  openArticleWithLensDive(post)
                                }}
                                className="hover:text-[var(--accent)] transition-colors duration-300"
                              >
                                {post.title}
                              </a>
                            </h2>

                            {post.summary && (
                              <p
                                className="mt-2.5 text-sm leading-relaxed line-clamp-2"
                                style={{ color: 'var(--muted)' }}
                              >
                                {post.summary}
                              </p>
                            )}
                          </div>

                          <div
                            className="mt-5 pt-3.5 flex items-center justify-between gap-3"
                            style={{ borderTop: '1px solid var(--rule)' }}
                          >
                            <div className="flex flex-wrap gap-1.5 min-w-0">
                              {post.tags.slice(0, 3).map((tag) => (
                                <button
                                  key={tag}
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation()
                                    setSelectedTag(tag)
                                    jumpToArchiveView('tags')
                                  }}
                                  className="tag-chip tag-chip-interactive text-[11px] px-2 py-0.5 rounded-full"
                                >
                                  <span className="tag-hash">#</span>
                                  <span>{tag}</span>
                                </button>
                              ))}
                            </div>
                            <div
                              className="w-8 h-8 rounded-full flex items-center justify-center shrink-0 transition-all duration-300 group-hover:scale-110 group-hover:border-[var(--accent)]"
                              style={{ border: '1px solid var(--rule-strong)' }}
                            >
                              <ArrowUpRight className="w-3.5 h-3.5 transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-[var(--accent)]" />
                            </div>
                          </div>
                        </div>
                      </article>
                    )
                  })
                )}
              </div>

              {visibleCount < filteredPosts.length && (
                <div ref={loadMoreRef} className="py-12 flex justify-center">
                  <button
                    onClick={() => setVisibleCount((prev) => prev + PAGE_SIZE)}
                    className="mac-glass px-5 py-2 rounded-full text-xs font-print tracking-widest"
                  >
                    <span className="relative z-10">
                      继续滚动加载更多 (<RollingNumber value={displayedPosts.length} duration={600} /> / <RollingNumber value={filteredPosts.length} duration={600} />)
                    </span>
                  </button>
                </div>
              )}
            </>
          )}

          {viewMode === 'archive' && (
            <div key="view-archive" onMouseMove={handleGlassMove} className="mac-glass article-dolly-in rounded-[28px] p-6 sm:p-10">
              <div className="relative z-10">
                <div
                  className="flex items-center justify-between gap-4 pb-6 mb-8"
                  style={{ borderBottom: '1px solid var(--rule)' }}
                >
                  <div>
                    <div className="folio mb-2">时间长卷 · ARCHIVE</div>
                    <h2
                      className="font-print font-black text-2xl sm:text-3xl tracking-[0.06em]"
                      style={{ color: 'var(--ink-strong)' }}
                    >
                      文章归档（共 <RollingNumber value={siteData.totalCount} duration={760} /> 篇）
                    </h2>
                  </div>
                  <button
                    onClick={() => setViewMode('posts')}
                    className="text-xs font-print tracking-widest px-3.5 py-1.5 rounded-full transition hover:opacity-75"
                    style={{ border: '1px solid var(--rule-strong)', color: 'var(--muted)' }}
                  >
                    返回文稿流
                  </button>
                </div>

                <div className="space-y-10">
                  {archiveByYear.map(([year, posts]) => (
                    <div key={year}>
                      <div className="flex items-baseline gap-3 mb-4">
                        <span
                          className="font-print font-black text-2xl tracking-wider"
                          style={{ color: 'var(--ink-strong)' }}
                        >
                          <RollingNumber value={year} duration={720} />
                        </span>
                        <span className="text-xs font-mono" style={{ color: 'var(--muted)' }}>
                          <RollingNumber value={posts.length} duration={680} /> 篇
                        </span>
                      </div>
                      <div
                        className="space-y-1.5 pl-4"
                        style={{ borderLeft: '1px solid var(--rule-strong)' }}
                      >
                        {posts.map((post) => (
                          <a
                            key={post.id}
                            href={getPostHref(post)}
                            onClick={(e) => {
                              if (isModifiedClick(e)) return
                              e.preventDefault()
                              openArticleWithLensDive(post)
                            }}
                            className="group w-full text-left py-2.5 px-3 rounded-xl hover:bg-current/5 flex flex-col sm:flex-row sm:items-center justify-between gap-1.5 sm:gap-4 transition"
                          >
                            <div className="flex items-center gap-3 min-w-0">
                              <time
                                className="text-xs font-mono tabular-nums shrink-0"
                                style={{ color: 'var(--muted)' }}
                              >
                                {(post.date || '').slice(5) || '—'}
                              </time>
                              <span
                                className="font-print font-semibold text-sm sm:text-base truncate group-hover:text-[var(--accent)] transition-colors"
                                style={{ color: 'var(--ink-strong)' }}
                              >
                                {post.title}
                              </span>
                            </div>
                            <span
                              className="text-[11px] font-print tracking-wider shrink-0"
                              style={{ color: 'var(--muted)' }}
                            >
                              {post.category}
                            </span>
                          </a>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {viewMode === 'tags' && (
            <div key="view-tags" onMouseMove={handleGlassMove} className="mac-glass article-dolly-in rounded-[28px] p-6 sm:p-10">
              <div className="relative z-10">
                <div
                  className="flex items-center justify-between gap-4 pb-6 mb-6"
                  style={{ borderBottom: '1px solid var(--rule)' }}
                >
                  <div>
                    <div className="folio mb-2">主题索引 · TAGS</div>
                    <h2
                      className="font-print font-black text-2xl sm:text-3xl tracking-[0.06em]"
                      style={{ color: 'var(--ink-strong)' }}
                    >
                      全部标签（<RollingNumber value={siteData.tags.length} duration={760} />）
                    </h2>
                  </div>
                  <button
                    onClick={() => setViewMode('posts')}
                    className="text-xs font-print tracking-widest px-3.5 py-1.5 rounded-full transition hover:opacity-75"
                    style={{ border: '1px solid var(--rule-strong)', color: 'var(--muted)' }}
                  >
                    返回文稿流
                  </button>
                </div>

                <div className="flex flex-wrap gap-2.5 mb-8">
                  <button
                    type="button"
                    onClick={() => setSelectedTag(null)}
                    data-active={selectedTag === null}
                    className="tag-chip tag-chip-interactive px-3.5 py-1.5 rounded-full text-xs"
                  >
                    <span>全部</span>
                    <span className="opacity-75 text-[11px] ml-0.5">
                      (<RollingNumber value={siteData.totalCount} duration={650} />)
                    </span>
                  </button>
                  {siteData.tags.map((tag) => {
                    const active = selectedTag === tag.name
                    return (
                      <button
                        key={tag.name}
                        type="button"
                        onClick={() => setSelectedTag(active ? null : tag.name)}
                        data-active={active}
                        className="tag-chip tag-chip-interactive px-3.5 py-1.5 rounded-full text-xs"
                      >
                        <span className="tag-hash">#</span>
                        <span>{tag.name}</span>
                        <span className="opacity-75 text-[11px] ml-0.5">
                          (<RollingNumber value={tag.count} duration={650} />)
                        </span>
                      </button>
                    )
                  })}
                </div>

                <div className="divide-y divide-current/10">
                  {tagFilteredPosts.map((post) => (
                    <button
                      key={post.id}
                      onClick={() => openArticleWithLensDive(post)}
                      className="group w-full text-left py-3.5 px-2 rounded-xl hover:bg-current/5 flex items-center justify-between gap-4 transition"
                    >
                      <div className="min-w-0">
                        <div
                          className="font-print font-semibold text-base truncate group-hover:text-[var(--accent)] transition-colors"
                          style={{ color: 'var(--ink-strong)' }}
                        >
                          {post.title}
                        </div>
                        <div
                          className="text-xs mt-1 flex items-center gap-2"
                          style={{ color: 'var(--muted)' }}
                        >
                          <span>{post.category}</span>
                          <span>·</span>
                          <span className="font-mono">{post.date}</span>
                        </div>
                      </div>
                      <ArrowUpRight className="w-4 h-4 opacity-50 group-hover:opacity-100 group-hover:text-[var(--accent)] shrink-0 transition" />
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}

          <footer
            className="mt-16 pt-6 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs"
            style={{
              borderTop: '1px solid var(--rule)',
              color: 'var(--muted)'
            }}
          >
            <span className="font-print tracking-[0.16em]">
              © {siteCfg.since || '2023'} 剑仙 · {siteCfg.title || 'yhy'} · {siteCfg.bio}
            </span>
            <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-2 font-mono">
              <a
                href="https://finderx.fireline.fun/"
                target="_blank"
                rel="noopener"
                className="inline-flex items-center gap-1 whitespace-nowrap hover:underline"
              >
                Finder X
                <ArrowUpRight className="w-3 h-3" />
              </a>
              <a
                href="/rss.xml"
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1 hover:underline"
              >
                <Rss className="w-3 h-3" />
                RSS
              </a>
              <a href="/llms.txt" target="_blank" rel="noreferrer" className="hover:underline">
                /llms.txt
              </a>
              <button
                type="button"
                onClick={openWorksShowcase}
                className="hover:underline"
              >
                作品陈列
              </button>
            </div>
          </footer>
        </section>
      </main>

      <AiOracleModal
        open={aiOpen}
        onClose={() => setAiOpen(false)}
        siteData={siteData}
        onOpenPost={(slugOrId) => {
          setAiOpen(false)
          const found = siteData.posts.find((p) => (p.slug || p.id) === slugOrId)
          if (found) openArticleWithLensDive(found)
          else navigate(`/post/${encodeURIComponent(slugOrId)}`, { direction: 'push-in' })
        }}
      />

      {cmdOpen && (
        <div
          className="fixed inset-0 z-50 flex items-start justify-center pt-[14vh] px-4 bg-black/25 backdrop-blur-sm"
          onClick={() => setCmdOpen(false)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            onMouseMove={handleGlassMove}
            className="mac-glass spring-modal-enter w-full max-w-xl rounded-[26px] p-5"
          >
            <div
              className="relative z-10 flex items-center gap-3 pb-3.5"
              style={{ borderBottom: '1px solid var(--rule)' }}
            >
              <Command className="w-4 h-4 opacity-60" />
              <input
                autoFocus
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="快速检索文章标题、分类或标签..."
                className="flex-1 bg-transparent text-sm focus:outline-none"
              />
              <button
                onClick={() => setCmdOpen(false)}
                className="p-1 rounded-full hover:opacity-70"
                aria-label="关闭检索"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="relative z-10 max-h-[48vh] overflow-y-auto mt-2 divide-y divide-current/10">
              {filteredPosts.slice(0, 8).map((post) => (
                <button
                  key={post.id}
                  onClick={() => {
                    setCmdOpen(false)
                    openArticleWithLensDive(post)
                  }}
                  className="w-full text-left py-3 px-2.5 rounded-xl hover:bg-current/5 flex items-center justify-between gap-4 transition"
                >
                  <div className="min-w-0">
                    <div className="font-print font-semibold text-sm truncate">
                      {post.title}
                    </div>
                    <div className="text-[11px] opacity-65 mt-0.5">
                      {post.category} · {post.date}
                    </div>
                  </div>
                  <ArrowUpRight className="w-3.5 h-3.5 opacity-50 shrink-0" />
                </button>
              ))}
              {filteredPosts.length === 0 && (
                <div className="py-10 text-center text-xs opacity-60">
                  没有找到匹配的文章
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
