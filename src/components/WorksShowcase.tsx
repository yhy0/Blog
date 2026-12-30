'use client'

import { useEffect, useMemo, useRef, useState, type MouseEvent } from 'react'
import { useRouter } from 'next/navigation'
import {
  ArrowLeft,
  ArrowUpRight,
  BookOpen,
  Code2,
  Command,
  ExternalLink,
  GitFork,
  Github,
  Globe,
  Layers,
  Rss,
  Search,
  Sparkles,
  Star,
  X
} from 'lucide-react'
import CinemaWorld, { type WorldMood } from './CinemaWorld'
import KineticMatrix from './KineticMatrix'
import PrecisionCursor from './PrecisionCursor'
import SiteHeader, { type NavSection } from './SiteHeader'
import AiOracleModal from './AiOracleModal'
import ScrambleText from './ScrambleText'
import Magnetic from './Magnetic'
import RollingNumber from './RollingNumber'
import { useRouteTransition } from './RouteTransitionProvider'
import type { NavPage, SiteData, WorkItem } from '@/lib/notion'
import type { CreatorStats, GitHubRepo } from '@/lib/creatorStats'

interface WorksShowcaseProps {
  siteData: SiteData
  creatorStats: CreatorStats
  notionWorks: WorkItem[]
}

interface EnrichedWork {
  id: string
  slug: string
  title: string
  summary: string
  category: string
  tags: string[]
  cover: string
  githubUrl: string
  demoUrl: string
  status: string
  featured: boolean
  order: number
  date: string
  hasDetailPage: boolean
  source: 'notion-db' | 'notion-page' | 'github'
  stars: number
  forks: number
  language: string
  updatedAt: string
}

type SortMode = 'curated' | 'stars' | 'updated'

const LANG_COLORS: Record<string, string> = {
  Go: '#00ADD8',
  TypeScript: '#3178C6',
  JavaScript: '#F1E05A',
  Python: '#3572A5',
  Rust: '#DEA584',
  Swift: '#F05138',
  Java: '#B07219',
  'C++': '#F34B7D',
  C: '#555555',
  Shell: '#89E051',
  Vue: '#41B883',
  HTML: '#E34C26',
  CSS: '#563D7C',
  Dockerfile: '#384D54'
}

function formatCompact(n: number): string {
  if (!Number.isFinite(n) || n <= 0) return '0'
  if (n >= 10000) return `${(n / 10000).toFixed(1)}w`
  if (n >= 1000) return `${(n / 1000).toFixed(1)}k`
  return n.toLocaleString('en-US')
}

function formatRelativeTime(iso: string): string {
  if (!iso) return ''
  const ts = new Date(iso).getTime()
  if (Number.isNaN(ts)) return iso.slice(0, 10)
  const diffSec = Math.max(0, Math.floor((Date.now() - ts) / 1000))
  if (diffSec < 60) return '刚刚'
  if (diffSec < 3600) return `${Math.floor(diffSec / 60)} 分钟前`
  if (diffSec < 86400) return `${Math.floor(diffSec / 3600)} 小时前`
  const days = Math.floor(diffSec / 86400)
  if (days < 30) return `${days} 天前`
  if (days < 365) return `${Math.floor(days / 30)} 个月前`
  return iso.slice(0, 10)
}

function extractRepoKey(url: string): string {
  const m = url.match(/github\.com\/([^/?#]+\/[^/?#]+)/i)
  if (!m) return ''
  return m[1].replace(/\.git$/i, '').toLowerCase()
}

const FINDER_X_URL = 'https://finderx.fireline.fun/'

function isFinderX(work: Pick<EnrichedWork, 'githubUrl'>): boolean {
  return extractRepoKey(work.githubUrl) === 'yhy0/finderx'
}

function getStatusTone(status: string, mood: WorldMood): { color: string; bg: string; border: string } {
  const s = status.toLowerCase()
  const isDusk = mood === 'dusk'
  if (/归档|archive|停止|deprecated/i.test(s)) {
    return {
      color: 'var(--muted)',
      bg: isDusk ? 'rgba(255,255,255,0.06)' : 'rgba(26,36,34,0.06)',
      border: 'var(--rule)'
    }
  }
  if (/beta|实验|孵化|wip|preview/i.test(s)) {
    return {
      color: isDusk ? '#7aa7ff' : '#2563eb',
      bg: isDusk ? 'rgba(91,141,239,0.14)' : 'rgba(37,99,235,0.08)',
      border: isDusk ? 'rgba(91,141,239,0.34)' : 'rgba(37,99,235,0.22)'
    }
  }
  return {
    color: 'var(--accent)',
    bg: isDusk ? 'rgba(240,156,82,0.14)' : 'rgba(184,59,38,0.08)',
    border: isDusk ? 'rgba(240,156,82,0.34)' : 'rgba(184,59,38,0.24)'
  }
}

export default function WorksShowcase({
  siteData,
  creatorStats,
  notionWorks
}: WorksShowcaseProps) {
  const router = useRouter()
  const { navigate } = useRouteTransition()
  const progressRef = useRef(0.32)

  const [mood, setMood] = useState<WorldMood>('dusk')
  const [selectedCategory, setSelectedCategory] = useState<string>('全部')
  const [sortMode, setSortMode] = useState<SortMode>('curated')
  const [query, setQuery] = useState('')
  const [cmdOpen, setCmdOpen] = useState(false)
  const [aiOpen, setAiOpen] = useState(false)
  const [cmdSearch, setCmdSearch] = useState('')

  const siteCfg = siteData.config
  const customNavPages = useMemo(
    () => (siteCfg.customMenu ? (siteData.pages || []).slice(0, 5) : []),
    [siteData.pages, siteCfg.customMenu]
  )

  useEffect(() => {
    const saved = window.localStorage.getItem('fireline-world-mood')
    if (saved === 'celadon' || saved === 'sumi' || saved === 'dusk') {
      setMood(saved)
    }

    const onScroll = () => {
      const h = Math.max(document.documentElement.scrollHeight - window.innerHeight, 1)
      const p = Math.min(Math.max(window.scrollY / h, 0), 1)
      progressRef.current = 0.25 + p * 0.55
    }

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

    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    window.addEventListener('keydown', onKeyDown)
    return () => {
      window.removeEventListener('scroll', onScroll)
      window.removeEventListener('keydown', onKeyDown)
    }
  }, [])

  // Merge Notion curated works with live GitHub telemetry, or gracefully fall back to GitHub repos
  const { items: allWorks, isNotionBacked } = useMemo(() => {
    const githubRepos = creatorStats.github.allRepos?.length
      ? creatorStats.github.allRepos
      : creatorStats.github.topRepos || []

    const repoByFullName = new Map<string, GitHubRepo>()
    const repoByName = new Map<string, GitHubRepo>()
    for (const r of githubRepos) {
      repoByFullName.set(r.fullName.toLowerCase(), r)
      repoByName.set(r.name.toLowerCase(), r)
    }

    if (notionWorks.length > 0) {
      const enriched: EnrichedWork[] = notionWorks.map((w) => {
        const key = extractRepoKey(w.githubUrl)
        const matchedRepo =
          (key ? repoByFullName.get(key) : undefined) ||
          repoByName.get(w.title.trim().toLowerCase()) ||
          (key ? repoByName.get(key.split('/')[1] || '') : undefined)

        const mergedTags =
          w.tags.length > 0
            ? w.tags
            : matchedRepo
              ? [matchedRepo.language, ...(matchedRepo.topics || [])].filter(Boolean).slice(0, 4)
              : []

        return {
          ...w,
          summary: w.summary || matchedRepo?.description || '开源安全与工程实践作品',
          githubUrl: w.githubUrl || matchedRepo?.url || '',
          demoUrl: isFinderX({ githubUrl: w.githubUrl || matchedRepo?.url || '' })
            ? w.demoUrl || FINDER_X_URL
            : w.demoUrl || matchedRepo?.homepage || '',
          tags: mergedTags,
          stars: matchedRepo?.stars || 0,
          forks: matchedRepo?.forks || 0,
          language: matchedRepo?.language || mergedTags[0] || '',
          updatedAt: matchedRepo?.updatedAt || w.date || ''
        }
      })
      return { items: enriched, isNotionBacked: true }
    }

    // Automatic GitHub fallback before Notion is populated
    const fallback: EnrichedWork[] = githubRepos.map((repo, idx) => ({
      id: repo.fullName,
      slug: repo.name,
      title: repo.name,
      summary: repo.description || '开源安全与工程实践作品',
      category: repo.language || '开源工具',
      tags: [repo.language, ...(repo.topics || [])].filter(Boolean).slice(0, 4),
      cover: '',
      githubUrl: repo.url,
      demoUrl: isFinderX({ githubUrl: repo.url })
        ? repo.homepage || FINDER_X_URL
        : repo.homepage || '',
      status: idx < 3 ? '主力开源' : '活跃维护',
      featured: idx < 2,
      order: idx + 1,
      date: repo.updatedAt ? repo.updatedAt.slice(0, 10) : '',
      hasDetailPage: false,
      source: 'github',
      stars: repo.stars,
      forks: repo.forks,
      language: repo.language,
      updatedAt: repo.updatedAt
    }))

    return { items: fallback, isNotionBacked: false }
  }, [notionWorks, creatorStats.github])

  const categories = useMemo(() => {
    const map = new Map<string, number>()
    for (const w of allWorks) {
      const cat = w.category || '开源作品'
      map.set(cat, (map.get(cat) || 0) + 1)
    }
    return Array.from(map.entries())
      .map(([name, count]) => ({ name, count }))
      .sort((a, b) => b.count - a.count)
  }, [allWorks])

  const aggregateStats = useMemo(() => {
    let stars = 0
    let forks = 0
    const langs = new Set<string>()
    for (const w of allWorks) {
      stars += w.stars
      forks += w.forks
      if (w.language) langs.add(w.language)
    }
    return {
      count: allWorks.length,
      stars: Math.max(stars, creatorStats.github.totalStars || 0),
      forks: Math.max(forks, creatorStats.github.totalForks || 0),
      langCount: langs.size || categories.length
    }
  }, [allWorks, creatorStats.github, categories.length])

  const filteredWorks = useMemo(() => {
    const q = query.trim().toLowerCase()
    const list = allWorks.filter((w) => {
      if (selectedCategory !== '全部' && w.category !== selectedCategory) return false
      if (!q) return true
      return (
        w.title.toLowerCase().includes(q) ||
        w.summary.toLowerCase().includes(q) ||
        w.category.toLowerCase().includes(q) ||
        w.language.toLowerCase().includes(q) ||
        w.tags.some((t) => t.toLowerCase().includes(q))
      )
    })

    if (sortMode === 'stars') {
      return [...list].sort((a, b) => b.stars - a.stars || a.order - b.order)
    }
    if (sortMode === 'updated') {
      return [...list].sort((a, b) => (b.updatedAt || b.date || '').localeCompare(a.updatedAt || a.date || ''))
    }
    return list
  }, [allWorks, selectedCategory, query, sortMode])

  const isFiltering = selectedCategory !== '全部' || query.trim() !== '' || sortMode !== 'curated'

  const featuredWorks = useMemo(() => {
    if (isFiltering) return []
    const explicitlyFeatured = filteredWorks.filter((w) => w.featured)
    if (explicitlyFeatured.length > 0) return explicitlyFeatured.slice(0, 4)
    return filteredWorks.slice(0, 2)
  }, [filteredWorks, isFiltering])

  const featuredIdSet = useMemo(() => new Set(featuredWorks.map((w) => w.id)), [featuredWorks])

  const galleryWorks = useMemo(() => {
    if (isFiltering) return filteredWorks
    return filteredWorks.filter((w) => !featuredIdSet.has(w.id))
  }, [filteredWorks, featuredIdSet, isFiltering])

  const filteredCmdPosts = useMemo(() => {
    const q = cmdSearch.trim().toLowerCase()
    if (!q) return siteData.posts
    return siteData.posts.filter(
      (p) =>
        p.title.toLowerCase().includes(q) ||
        p.summary.toLowerCase().includes(q) ||
        p.category.toLowerCase().includes(q) ||
        p.tags.some((t) => t.toLowerCase().includes(q))
    )
  }, [siteData.posts, cmdSearch])

  const selectMood = (next: WorldMood) => {
    setMood(next)
    window.localStorage.setItem('fireline-world-mood', next)
  }

  const handleBackHome = () => {
    navigate('/', {
      title: siteCfg.title || '剑仙',
      subtitle: '返回首页',
      direction: 'pull-out'
    })
  }

  const handleSelectSection = (section: NavSection) => {
    const labelMap: Record<NavSection, string> = {
      posts: '文稿',
      archive: '归档',
      tags: '标签'
    }
    navigate(`/?view=${section}`, {
      title: labelMap[section],
      subtitle: '返回画卷',
      direction: 'pull-out'
    })
  }

  const handleOpenRadar = () => {
    navigate('/radar', {
      title: '观澜雷达',
      subtitle: '安全与 AI 情报流',
      direction: 'shift'
    })
  }

  const handleOpenNavPage = (pg: NavPage) => {
    if (pg.externalUrl) {
      window.open(pg.externalUrl, '_blank', 'noopener,noreferrer')
      return
    }
    const norm = (pg.slug || '').replace(/^\/+|\/+$/g, '').toLowerCase()
    if (norm === 'works' || norm === 'projects' || norm === 'portfolio') {
      window.scrollTo({ top: 0, behavior: 'smooth' })
      return
    }
    if (norm === 'radar' || norm === 'intel' || norm === 'signal' || norm === 'signals') {
      handleOpenRadar()
      return
    }
    navigate(`/post/${encodeURIComponent(pg.slug || pg.id)}`, {
      title: pg.title,
      subtitle: '页面',
      direction: 'shift'
    })
  }

  const handleGlassMove = (e: MouseEvent<HTMLElement>) => {
    const rect = e.currentTarget.getBoundingClientRect()
    e.currentTarget.style.setProperty('--gx', `${e.clientX - rect.left}px`)
    e.currentTarget.style.setProperty('--gy', `${e.clientY - rect.top}px`)
  }

  const openDetailPage = (work: EnrichedWork) => {
    navigate(`/post/${encodeURIComponent(work.slug || work.id)}`, {
      title: work.title,
      subtitle: work.category || '开源作品',
      direction: 'push-in'
    })
  }

  const isDusk = mood === 'dusk'

  return (
    <div
      className={`relative min-h-screen transition-colors duration-700 mood-${mood}`}
      style={{ color: 'var(--ink)' }}
    >
      <CinemaWorld mood={mood} progressRef={progressRef} mode="article" />
      <KineticMatrix mood={mood} progressRef={progressRef} />
      <PrecisionCursor />

      <SiteHeader
        mood={mood}
        onSelectMood={selectMood}
        config={siteCfg}
        customNavPages={customNavPages}
        activeWorks={true}
        elevated={true}
        onLogoClick={handleBackHome}
        onSelectSection={handleSelectSection}
        onOpenWorks={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
        onOpenRadar={handleOpenRadar}
        onOpenNavPage={handleOpenNavPage}
        onOpenAi={() => setAiOpen(true)}
        onOpenSearch={() => setCmdOpen(true)}
      />

      <main className="relative z-10 max-w-6xl mx-auto px-4 sm:px-8 pt-24 sm:pt-28 pb-28 scene-dolly-in">
        {/* Hero Exhibition Header */}
        <section
          onMouseMove={handleGlassMove}
          className="mac-glass blade-card rounded-[30px] p-6 sm:p-10 mb-8"
        >
          <span className="blade-edge-sweep" aria-hidden="true" />
          <span className="blade-corner blade-corner-tl" aria-hidden="true" />
          <span className="blade-corner blade-corner-br" aria-hidden="true" />

          <div className="relative z-10">
            <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
              <button
                type="button"
                onClick={handleBackHome}
                data-cursor="action"
                className="inline-flex items-center gap-1.5 text-xs font-print tracking-[0.12em] transition hover:opacity-75"
                style={{ color: 'var(--muted)' }}
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                返回首页
              </button>

              <span
                className="inline-flex items-center gap-1.5 text-[10px] font-mono tracking-[0.16em] uppercase px-3 py-1 rounded-full"
                style={{
                  border: '1px solid var(--rule-strong)',
                  color: 'var(--tab-ink)',
                  backgroundColor: isDusk ? 'rgba(10,13,20,0.45)' : 'rgba(255,255,255,0.55)'
                }}
              >
                <span
                  className="w-1.5 h-1.5 rounded-full"
                  style={{
                    backgroundColor: 'var(--accent)',
                    boxShadow: '0 0 8px var(--accent)'
                  }}
                />
                {isNotionBacked ? 'NOTION CURATED · GITHUB LIVE' : 'GITHUB LIVE SYNC'}
              </span>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-[1fr_auto] gap-8 items-end">
              <div>
                <div className="folio mb-3">
                  <ScrambleText
                    text="剑匣 · OPEN SOURCE SHOWCASE"
                    scrambleOnMount={true}
                    scrambleOnHover={true}
                    duration={360}
                  />
                </div>
                <h1
                  className="font-print font-black text-3xl sm:text-5xl tracking-[0.06em] leading-[1.22]"
                  style={{ color: 'var(--ink-strong)' }}
                >
                  开源作品陈列柜
                </h1>
                <p
                  className="font-hand text-base sm:text-lg leading-relaxed mt-3.5 max-w-2xl"
                  style={{ color: 'var(--tab-ink)' }}
                >
                  以代码为刃，藏锋于器。收录公开维护的安全工具、工程实践与实验性项目，星标与动态与 GitHub 实时同步。
                </p>
              </div>

              {/* Compact Telemetry Strip */}
              <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-2 gap-2.5 sm:gap-3 shrink-0">
                <div
                  className="rounded-2xl px-4 py-3 min-w-[116px]"
                  style={{
                    border: '1px solid var(--rule)',
                    backgroundColor: isDusk ? 'rgba(10,13,20,0.46)' : 'rgba(255,255,255,0.58)'
                  }}
                >
                  <div className="text-[10px] font-mono uppercase tracking-[0.14em]" style={{ color: 'var(--muted)' }}>
                    WORKS
                  </div>
                  <div className="font-mono font-bold text-xl sm:text-2xl tabular-nums mt-0.5" style={{ color: 'var(--ink-strong)' }}>
                    <RollingNumber value={String(aggregateStats.count).padStart(2, '0')} />
                  </div>
                </div>

                <div
                  className="rounded-2xl px-4 py-3 min-w-[116px]"
                  style={{
                    border: '1px solid var(--rule)',
                    backgroundColor: isDusk ? 'rgba(10,13,20,0.46)' : 'rgba(255,255,255,0.58)'
                  }}
                >
                  <div className="text-[10px] font-mono uppercase tracking-[0.14em] flex items-center gap-1" style={{ color: 'var(--muted)' }}>
                    <Star className="w-2.5 h-2.5" style={{ color: 'var(--accent)' }} />
                    STARS
                  </div>
                  <div className="font-mono font-bold text-xl sm:text-2xl tabular-nums mt-0.5" style={{ color: 'var(--ink-strong)' }}>
                    <RollingNumber value={formatCompact(aggregateStats.stars)} />
                  </div>
                </div>

                <div
                  className="rounded-2xl px-4 py-3 min-w-[116px]"
                  style={{
                    border: '1px solid var(--rule)',
                    backgroundColor: isDusk ? 'rgba(10,13,20,0.46)' : 'rgba(255,255,255,0.58)'
                  }}
                >
                  <div className="text-[10px] font-mono uppercase tracking-[0.14em] flex items-center gap-1" style={{ color: 'var(--muted)' }}>
                    <GitFork className="w-2.5 h-2.5" style={{ color: 'var(--accent)' }} />
                    FORKS
                  </div>
                  <div className="font-mono font-bold text-xl sm:text-2xl tabular-nums mt-0.5" style={{ color: 'var(--ink-strong)' }}>
                    <RollingNumber value={formatCompact(aggregateStats.forks)} />
                  </div>
                </div>

                <a
                  href={creatorStats.github.profileUrl}
                  target="_blank"
                  rel="noreferrer"
                  data-cursor="action"
                  className="group rounded-2xl px-4 py-3 min-w-[116px] flex flex-col justify-between transition hover:-translate-y-0.5"
                  style={{
                    border: '1px solid var(--rule-strong)',
                    backgroundColor: isDusk ? 'rgba(240,156,82,0.1)' : 'rgba(184,59,38,0.06)'
                  }}
                >
                  <div className="flex items-center justify-between text-[10px] font-mono uppercase tracking-[0.14em]" style={{ color: 'var(--accent)' }}>
                    <span>GITHUB</span>
                    <ArrowUpRight className="w-3 h-3 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                  </div>
                  <div className="font-mono font-semibold text-xs truncate mt-1" style={{ color: 'var(--ink-strong)' }}>
                    @{creatorStats.github.username || 'yhy0'}
                  </div>
                </a>
              </div>
            </div>
          </div>
        </section>

        {/* Featured Showcase Shelf (镇馆之宝 / 精选主打) */}
        {featuredWorks.length > 0 && (
          <section className="mb-10">
            <div className="flex items-center justify-between gap-4 mb-4 px-1">
              <span className="folio">
                <ScrambleText text="镇匣名剑 · FEATURED" scrambleOnHover={true} duration={280} />
              </span>
              <span className="text-[11px] font-mono" style={{ color: 'var(--muted)' }}>
                代表性开源项目
              </span>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
              {featuredWorks.map((work, idx) => {
                const langColor = LANG_COLORS[work.language] || 'var(--accent)'
                const statusTone = getStatusTone(work.status, mood)
                const serial = `FEATURED · ${String(idx + 1).padStart(2, '0')}`

                return (
                  <article
                    key={work.id}
                    onMouseMove={handleGlassMove}
                    className="mac-glass blade-card group rounded-[28px] overflow-hidden flex flex-col transition-transform duration-300 hover:-translate-y-1"
                  >
                    <span className="blade-edge-sweep" aria-hidden="true" />
                    <span className="blade-corner blade-corner-tl" aria-hidden="true" />
                    <span className="blade-corner blade-corner-br" aria-hidden="true" />

                    {/* Exhibition Visual Plate (Notion Cover or Bespoke Optical Blueprint) */}
                    <div
                      className="relative h-48 sm:h-52 overflow-hidden flex flex-col justify-between p-5"
                      style={{
                        borderBottom: '1px solid var(--rule)',
                        background: work.cover
                          ? undefined
                          : isDusk
                            ? `radial-gradient(circle at 82% 24%, ${langColor}33 0%, transparent 55%), linear-gradient(135deg, rgba(16,19,28,0.92) 0%, rgba(10,12,18,0.86) 100%)`
                            : `radial-gradient(circle at 82% 24%, ${langColor}22 0%, transparent 58%), linear-gradient(135deg, rgba(255,255,255,0.85) 0%, rgba(242,240,234,0.72) 100%)`
                      }}
                    >
                      {work.cover ? (
                        <>
                          <img
                            src={work.cover}
                            alt={work.title}
                            loading="lazy"
                            className="absolute inset-0 w-full h-full object-cover transition-transform duration-700 ease-out group-hover:scale-105"
                          />
                          <div
                            className="absolute inset-0"
                            style={{
                              background:
                                'linear-gradient(180deg, rgba(10,12,16,0.34) 0%, rgba(10,12,16,0.74) 100%)'
                            }}
                          />
                        </>
                      ) : (
                        <>
                          {/* Subtle geometric exhibition grid */}
                          <div
                            className="absolute inset-0 pointer-events-none opacity-25"
                            style={{
                              backgroundImage:
                                'linear-gradient(to right, var(--rule-strong) 1px, transparent 1px), linear-gradient(to bottom, var(--rule-strong) 1px, transparent 1px)',
                              backgroundSize: '28px 28px'
                            }}
                          />
                          {/* Giant watermark monogram */}
                          <div
                            className="absolute -right-3 -bottom-6 font-print font-black text-[110px] leading-none select-none pointer-events-none opacity-[0.08] transition-transform duration-500 group-hover:scale-105"
                            style={{ color: 'var(--ink-strong)' }}
                          >
                            {work.title.slice(0, 2).toUpperCase()}
                          </div>
                        </>
                      )}

                      <div className="relative z-10 flex items-center justify-between gap-2">
                        <span
                          className="text-[10px] font-mono tracking-[0.2em] uppercase px-2.5 py-1 rounded-full backdrop-blur-md"
                          style={{
                            color: work.cover ? '#ffffff' : 'var(--accent)',
                            backgroundColor: work.cover
                              ? 'rgba(0,0,0,0.42)'
                              : isDusk
                                ? 'rgba(240,156,82,0.14)'
                                : 'rgba(184,59,38,0.09)',
                            border: work.cover
                              ? '1px solid rgba(255,255,255,0.2)'
                              : '1px solid var(--rule-strong)'
                          }}
                        >
                          {serial}
                        </span>

                        {work.stars > 0 && (
                          <span
                            className="inline-flex items-center gap-1.5 text-xs font-mono font-semibold tabular-nums px-3 py-1 rounded-full backdrop-blur-md"
                            style={{
                              color: work.cover ? '#ffd39b' : 'var(--accent)',
                              backgroundColor: work.cover
                                ? 'rgba(0,0,0,0.48)'
                                : isDusk
                                  ? 'rgba(10,13,20,0.62)'
                                  : 'rgba(255,255,255,0.86)',
                              border: work.cover
                                ? '1px solid rgba(255,255,255,0.22)'
                                : '1px solid var(--rule-strong)'
                            }}
                          >
                            <Star className="w-3 h-3 fill-current" />
                            <RollingNumber value={formatCompact(work.stars)} duration={760} />
                          </span>
                        )}
                      </div>

                      <div className="relative z-10 flex items-end justify-between gap-3">
                        <div>
                          <div
                            className="text-[11px] font-print tracking-[0.16em] mb-1"
                            style={{ color: work.cover ? 'rgba(255,255,255,0.82)' : 'var(--accent)' }}
                          >
                            {work.category}
                          </div>
                          <h2
                            className="font-print font-black text-2xl sm:text-3xl tracking-[0.03em] leading-tight"
                            style={{ color: work.cover ? '#ffffff' : 'var(--ink-strong)' }}
                          >
                            {work.title}
                          </h2>
                        </div>

                        {work.language && (
                          <span
                            className="inline-flex items-center gap-1.5 text-[11px] font-mono px-2.5 py-1 rounded-full shrink-0 backdrop-blur-md"
                            style={{
                              color: work.cover ? '#ffffff' : 'var(--ink-strong)',
                              backgroundColor: work.cover
                                ? 'rgba(0,0,0,0.42)'
                                : isDusk
                                  ? 'rgba(10,13,20,0.55)'
                                  : 'rgba(255,255,255,0.82)',
                              border: work.cover
                                ? '1px solid rgba(255,255,255,0.2)'
                                : '1px solid var(--rule)'
                            }}
                          >
                            <span className="w-2 h-2 rounded-full" style={{ backgroundColor: langColor }} />
                            {work.language}
                          </span>
                        )}
                      </div>
                    </div>

                    {/* Featured Card Body */}
                    <div
                      className="relative z-10 p-5 sm:p-6 flex-1 flex flex-col justify-between gap-5"
                      style={{
                        textShadow: isDusk ? '0 1px 2px rgba(0,0,0,0.55)' : undefined
                      }}
                    >
                      <div>
                        <div className="flex flex-wrap items-center gap-2 mb-3">
                          <span
                            className="text-[10.5px] font-mono px-2.5 py-0.5 rounded-full"
                            style={{
                              color: statusTone.color,
                              backgroundColor: statusTone.bg,
                              border: `1px solid ${statusTone.border}`
                            }}
                          >
                            {work.status}
                          </span>
                          {work.forks > 0 && (
                            <span
                              className="inline-flex items-center gap-1 text-[11px] font-mono"
                              style={{ color: 'var(--tab-ink)' }}
                            >
                              <GitFork className="w-3 h-3 opacity-80" />
                              <RollingNumber value={formatCompact(work.forks)} duration={740} /> Forks
                            </span>
                          )}
                          {work.updatedAt && (
                            <span className="text-[11px] font-mono" style={{ color: 'var(--muted)' }}>
                              · 更新于 {formatRelativeTime(work.updatedAt)}
                            </span>
                          )}
                        </div>

                        <p
                          className="text-sm leading-relaxed line-clamp-3"
                          style={{ color: 'var(--ink)' }}
                        >
                          {work.summary}
                        </p>

                        {isFinderX(work) && (
                          <p
                            className="mt-3 text-sm leading-relaxed"
                            style={{ color: 'var(--ink)' }}
                          >
                            免费开源（GPL-3.0），使用 Swift + AppKit 开发，还集成了剪贴板历史、文件暂存架和磁盘清理。可以在{' '}
                            <a
                              href={FINDER_X_URL}
                              target="_blank"
                              rel="noopener"
                              data-cursor="action"
                              className="underline underline-offset-4 hover:opacity-80"
                              style={{ color: 'var(--accent)' }}
                            >
                              Finder X 官网
                            </a>
                            {' '}在线试用并下载。
                          </p>
                        )}

                        {work.tags.length > 0 && (
                          <div className="mt-4 flex flex-wrap gap-2">
                            {work.tags.slice(0, 5).map((tag) => (
                              <span
                                key={tag}
                                className="tag-chip text-[11px] px-2.5 py-0.5 rounded-full"
                              >
                                <span className="tag-hash">#</span>
                                <span>{tag}</span>
                              </span>
                            ))}
                          </div>
                        )}
                      </div>

                      {/* Action Footer */}
                      <div
                        className="pt-4 flex flex-wrap items-center gap-2.5"
                        style={{ borderTop: '1px solid var(--rule)' }}
                      >
                        {work.githubUrl && (
                          <Magnetic strength={0.2} maxOffset={5}>
                            <a
                              href={work.githubUrl}
                              target="_blank"
                              rel="noreferrer"
                              data-cursor="action"
                              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-xs font-mono font-semibold transition hover:opacity-90"
                              style={{
                                backgroundColor: 'var(--accent)',
                                color: isDusk ? '#14110e' : '#ffffff'
                              }}
                            >
                              <Github className="w-3.5 h-3.5" />
                              <span>GitHub</span>
                              <ArrowUpRight className="w-3.5 h-3.5" />
                            </a>
                          </Magnetic>
                        )}

                        {work.demoUrl && !work.githubUrl && (
                          <Magnetic strength={0.2} maxOffset={5}>
                            <a
                              href={work.demoUrl}
                              target="_blank"
                              rel="noreferrer"
                              data-cursor="action"
                              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-xs font-print font-semibold tracking-wider transition hover:opacity-90"
                              style={{
                                backgroundColor: 'var(--accent)',
                                color: isDusk ? '#14110e' : '#ffffff'
                              }}
                            >
                              <Globe className="w-3.5 h-3.5" />
                              <span>访问站点</span>
                              <ArrowUpRight className="w-3.5 h-3.5" />
                            </a>
                          </Magnetic>
                        )}

                        {work.demoUrl && work.githubUrl && (
                          <a
                            href={work.demoUrl}
                            target="_blank"
                            rel="noreferrer"
                            data-cursor="action"
                            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full text-xs font-print font-semibold tracking-wider transition hover:border-[var(--accent)]"
                            style={{
                              border: '1px solid var(--rule-strong)',
                              color: 'var(--ink-strong)'
                            }}
                          >
                            <ExternalLink className="w-3.5 h-3.5" style={{ color: 'var(--accent)' }} />
                            <span>{isFinderX(work) ? 'Finder X 官网' : '在线体验'}</span>
                          </a>
                        )}

                        {work.hasDetailPage && (
                          <button
                            type="button"
                            onClick={() => openDetailPage(work)}
                            data-cursor="action"
                            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full text-xs font-print font-semibold tracking-wider transition hover:border-[var(--accent)]"
                            style={{
                              border: '1px solid var(--rule-strong)',
                              color: 'var(--tab-ink)'
                            }}
                          >
                            <BookOpen className="w-3.5 h-3.5" />
                            <span>设计手记</span>
                          </button>
                        )}
                      </div>
                    </div>
                  </article>
                )
              })}
            </div>
          </section>
        )}

        {/* Sticky Glass Filter & Sort Bar */}
        <div className="sticky top-20 z-20 mb-7">
          <div
            onMouseMove={handleGlassMove}
            className="mac-glass rounded-2xl px-4 py-3 flex flex-col md:flex-row md:items-center justify-between gap-3"
          >
            <div className="relative z-10 flex items-center gap-4 overflow-x-auto no-scrollbar py-0.5">
              <button
                type="button"
                onClick={() => setSelectedCategory('全部')}
                data-active={selectedCategory === '全部'}
                className="nav-tab text-xs py-1 whitespace-nowrap"
              >
                全部 (<RollingNumber value={allWorks.length} duration={650} />)
              </button>
              {categories.map((cat) => (
                <button
                  key={cat.name}
                  type="button"
                  onClick={() => setSelectedCategory(cat.name)}
                  data-active={selectedCategory === cat.name}
                  className="nav-tab text-xs py-1 whitespace-nowrap"
                >
                  {cat.name} (<RollingNumber value={cat.count} duration={650} />)
                </button>
              ))}
            </div>

            <div className="relative z-10 flex items-center gap-2.5 shrink-0">
              {/* Sort Segmented Pill */}
              <div
                className="inline-flex items-center rounded-full p-0.5 text-[11px] font-mono shrink-0"
                style={{
                  border: '1px solid var(--rule-strong)',
                  backgroundColor: isDusk ? 'rgba(10,13,20,0.45)' : 'rgba(255,255,255,0.5)'
                }}
              >
                {(
                  [
                    { id: 'curated', label: '推荐' },
                    { id: 'stars', label: 'Star' },
                    { id: 'updated', label: '最新' }
                  ] as { id: SortMode; label: string }[]
                ).map((s) => {
                  const active = sortMode === s.id
                  return (
                    <button
                      key={s.id}
                      type="button"
                      onClick={() => setSortMode(s.id)}
                      className="px-2.5 py-1 rounded-full transition"
                      style={{
                        backgroundColor: active ? 'var(--accent)' : 'transparent',
                        color: active ? (isDusk ? '#14110e' : '#ffffff') : 'var(--tab-ink)',
                        fontWeight: active ? 600 : 400
                      }}
                    >
                      {s.label}
                    </button>
                  )
                })}
              </div>

              <div className="relative w-full sm:w-48">
                <Search
                  className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                  style={{ color: 'var(--muted)' }}
                />
                <input
                  type="text"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="检索作品或技术栈..."
                  className="w-full pl-8 pr-3 py-1.5 rounded-full text-xs bg-transparent focus:outline-none"
                  style={{ border: '1px solid var(--rule-strong)' }}
                />
              </div>
            </div>
          </div>
        </div>

        {/* All Works Display Cabinet Grid */}
        <section>
          <div className="flex items-center justify-between gap-4 mb-4 px-1">
            <span className="folio">
              <ScrambleText
                text={isFiltering ? '筛选结果 · FILTERED' : '百兵谱 · ALL WORKS'}
                scrambleOnHover={true}
                duration={280}
              />
            </span>
            <span className="text-[11px] font-mono tabular-nums" style={{ color: 'var(--muted)' }}>
              共展示 <RollingNumber value={isFiltering ? filteredWorks.length : galleryWorks.length} duration={680} /> 件作品
            </span>
          </div>

          {galleryWorks.length === 0 ? (
            <div
              className="mac-glass rounded-[26px] py-16 px-6 text-center"
              style={{ color: 'var(--muted)' }}
            >
              <Layers className="w-7 h-7 mx-auto mb-3 opacity-55" style={{ color: 'var(--accent)' }} />
              <p className="text-sm font-print">
                {allWorks.length === 0
                  ? '暂无可展示的开源作品，可在 Notion 添加 Project 记录或配置 GITHUB_USERNAME。'
                  : isFiltering
                    ? '没有找到匹配的开源作品，试试切换分类或清空搜索词。'
                    : '全部作品已在上方精选展柜展示。'}
              </p>
              {isFiltering && (
                <button
                  type="button"
                  onClick={() => {
                    setSelectedCategory('全部')
                    setQuery('')
                    setSortMode('curated')
                  }}
                  className="mt-4 px-4 py-1.5 rounded-full text-xs font-print tracking-wider"
                  style={{ border: '1px solid var(--rule-strong)', color: 'var(--accent)' }}
                >
                  重置筛选
                </button>
              )}
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-5">
              {galleryWorks.map((work, idx) => {
                const langColor = LANG_COLORS[work.language] || 'var(--accent)'
                const statusTone = getStatusTone(work.status, mood)
                const serial = `#${String(idx + 1).padStart(2, '0')}`

                return (
                  <article
                    key={work.id}
                    onMouseMove={handleGlassMove}
                    className="mac-glass blade-card group rounded-[24px] overflow-hidden flex flex-col justify-between transition-transform duration-300 hover:-translate-y-1"
                    style={{
                      textShadow: isDusk ? '0 1px 2px rgba(0,0,0,0.55)' : undefined
                    }}
                  >
                    <span className="blade-edge-sweep" aria-hidden="true" />
                    <span className="blade-corner blade-corner-tl" aria-hidden="true" />
                    <span className="blade-corner blade-corner-br" aria-hidden="true" />

                    {/* Optional Cover Thumbnail */}
                    {work.cover && (
                      <div className="relative h-36 overflow-hidden" style={{ borderBottom: '1px solid var(--rule)' }}>
                        <img
                          src={work.cover}
                          alt={work.title}
                          loading="lazy"
                          className="w-full h-full object-cover transition-transform duration-700 ease-out group-hover:scale-105"
                        />
                        <div
                          className="absolute inset-0"
                          style={{
                            background: 'linear-gradient(180deg, transparent 40%, rgba(10,12,16,0.58) 100%)'
                          }}
                        />
                      </div>
                    )}

                    <div className="relative z-10 p-5 flex-1 flex flex-col justify-between gap-4">
                      <div>
                        {/* Card Top Meta */}
                        <div className="flex items-center justify-between gap-2 mb-2.5">
                          <div className="flex items-center gap-2 min-w-0">
                            <span
                              className="text-[10px] font-mono tabular-nums"
                              style={{ color: 'var(--muted)' }}
                            >
                              {serial}
                            </span>
                            <span
                              className="text-[10.5px] font-print font-semibold tracking-wider truncate"
                              style={{ color: 'var(--accent)' }}
                            >
                              {work.category}
                            </span>
                          </div>

                          <span
                            className="text-[10px] font-mono px-2 py-0.5 rounded-full shrink-0"
                            style={{
                              color: statusTone.color,
                              backgroundColor: statusTone.bg,
                              border: `1px solid ${statusTone.border}`
                            }}
                          >
                            {work.status}
                          </span>
                        </div>

                        {/* Title */}
                        <div className="flex items-start justify-between gap-2">
                          <h3
                            className="font-print font-bold text-lg leading-snug tracking-[0.02em] group-hover:text-[var(--accent)] transition-colors truncate"
                            style={{ color: 'var(--ink-strong)' }}
                          >
                            {work.title}
                          </h3>
                          {work.stars > 0 && (
                            <span
                              className="inline-flex items-center gap-1 text-[11px] font-mono tabular-nums shrink-0 px-2 py-0.5 rounded-full"
                              style={{
                                color: 'var(--accent)',
                                backgroundColor: isDusk
                                  ? 'rgba(240,156,82,0.14)'
                                  : 'rgba(184,59,38,0.08)'
                              }}
                            >
                              <Star className="w-2.5 h-2.5 fill-current" />
                              <RollingNumber value={formatCompact(work.stars)} duration={740} />
                            </span>
                          )}
                        </div>

                        {/* Description */}
                        <p
                          className="mt-2.5 text-xs sm:text-[13px] leading-relaxed line-clamp-3 min-h-[3.6rem]"
                          style={{ color: 'var(--tab-ink)' }}
                        >
                          {work.summary}
                        </p>

                        {/* Tags */}
                        {work.tags.length > 0 && (
                          <div className="mt-3.5 flex flex-wrap gap-1.5">
                            {work.tags.slice(0, 4).map((tag) => (
                              <span
                                key={tag}
                                className="tag-chip text-[10.5px] px-2 py-0.5 rounded-full"
                              >
                                <span className="tag-hash">#</span>
                                <span>{tag}</span>
                              </span>
                            ))}
                          </div>
                        )}
                      </div>

                      {/* Card Footer: Language + Forks + Links */}
                      <div
                        className="pt-3.5 flex items-center justify-between gap-2 text-[11px] font-mono"
                        style={{ borderTop: '1px solid var(--rule)', color: 'var(--tab-ink)' }}
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          {work.language ? (
                            <span className="inline-flex items-center gap-1.5 truncate">
                              <span
                                className="w-2 h-2 rounded-full shrink-0"
                                style={{ backgroundColor: langColor }}
                              />
                              <span className="truncate">{work.language}</span>
                            </span>
                          ) : work.demoUrl ? (
                            <span className="inline-flex items-center gap-1 opacity-80 truncate">
                              <Globe className="w-3 h-3 shrink-0" style={{ color: 'var(--accent)' }} />
                              <span className="truncate">
                                {work.demoUrl.replace(/^https?:\/\//i, '').replace(/\/.*$/, '')}
                              </span>
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 opacity-75">
                              <Code2 className="w-3 h-3" />
                              Open Source
                            </span>
                          )}
                          {work.forks > 0 && (
                            <span className="inline-flex items-center gap-0.5 shrink-0 opacity-85">
                              <GitFork className="w-3 h-3" />
                              <RollingNumber value={formatCompact(work.forks)} duration={740} />
                            </span>
                          )}
                        </div>

                        <div className="flex items-center gap-2 shrink-0">
                          {work.hasDetailPage && (
                            <button
                              type="button"
                              onClick={() => openDetailPage(work)}
                              data-cursor="action"
                              title="查看作品手记"
                              className="p-1.5 rounded-full transition hover:text-[var(--accent)]"
                              style={{ border: '1px solid var(--rule-strong)' }}
                            >
                              <BookOpen className="w-3.5 h-3.5" />
                            </button>
                          )}
                          {work.demoUrl && !work.githubUrl && (
                            <a
                              href={work.demoUrl}
                              target="_blank"
                              rel="noreferrer"
                              data-cursor="action"
                              title="访问在线站点"
                              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full transition hover:border-[var(--accent)] hover:text-[var(--accent)]"
                              style={{
                                border: '1px solid var(--rule-strong)',
                                color: 'var(--ink-strong)'
                              }}
                            >
                              <Globe className="w-3 h-3" />
                              <ArrowUpRight className="w-3 h-3" />
                            </a>
                          )}
                          {work.demoUrl && work.githubUrl && (
                            <a
                              href={work.demoUrl}
                              target="_blank"
                              rel="noreferrer"
                              data-cursor="action"
                              title={isFinderX(work) ? 'Finder X 官网' : '在线体验 / 文档'}
                              aria-label={isFinderX(work) ? 'Finder X 官网' : undefined}
                              className={`${isFinderX(work) ? 'inline-flex items-center gap-1 px-2.5 py-1' : 'p-1.5'} rounded-full transition hover:text-[var(--accent)]`}
                              style={{ border: '1px solid var(--rule-strong)' }}
                            >
                              <ExternalLink className="w-3.5 h-3.5" />
                              {isFinderX(work) && <span>Finder X 官网</span>}
                            </a>
                          )}
                          {work.githubUrl && (
                            <a
                              href={work.githubUrl}
                              target="_blank"
                              rel="noreferrer"
                              data-cursor="action"
                              title="打开 GitHub 仓库"
                              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full transition hover:border-[var(--accent)] hover:text-[var(--accent)]"
                              style={{
                                border: '1px solid var(--rule-strong)',
                                color: 'var(--ink-strong)'
                              }}
                            >
                              <Github className="w-3 h-3" />
                              <ArrowUpRight className="w-3 h-3" />
                            </a>
                          )}
                        </div>
                      </div>
                    </div>
                  </article>
                )
              })}
            </div>
          )}
        </section>

        {/* Footer */}
        <footer
          className="mt-16 pt-6 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs"
          style={{
            borderTop: '1px solid var(--rule)',
            color: 'var(--muted)'
          }}
        >
          <span className="font-print tracking-[0.16em]">
            © {siteCfg.since || '2023'} 剑仙 · {siteCfg.title || 'yhy'} · 开源作品陈列柜
          </span>
          <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-2 font-mono">
            <button type="button" onClick={handleBackHome} className="hover:underline">
              返回首页
            </button>
            <a
              href="https://finderx.fireline.fun/"
              target="_blank"
              rel="noopener"
              className="inline-flex items-center gap-1 whitespace-nowrap hover:underline"
            >
              Finder X
              <ArrowUpRight className="w-3 h-3" />
            </a>
            <a href="/rss.xml" target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 hover:underline">
              <Rss className="w-3 h-3" />
              RSS
            </a>
            <a href={creatorStats.github.profileUrl} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 hover:underline">
              <Sparkles className="w-3 h-3" />
              GitHub
            </a>
          </div>
        </footer>
      </main>

      <AiOracleModal
        open={aiOpen}
        onClose={() => setAiOpen(false)}
        siteData={siteData}
        onOpenPost={(slugOrId) => {
          setAiOpen(false)
          const found = siteData.posts.find((p) => (p.slug || p.id) === slugOrId)
          if (found?.externalUrl) {
            window.open(found.externalUrl, '_blank', 'noopener,noreferrer')
            return
          }
          navigate(`/post/${encodeURIComponent(slugOrId)}`, {
            title: found?.title,
            subtitle: found?.category,
            direction: 'push-in'
          })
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
            className="mac-glass w-full max-w-xl rounded-[26px] p-5"
          >
            <div
              className="relative z-10 flex items-center gap-3 pb-3.5"
              style={{ borderBottom: '1px solid var(--rule)' }}
            >
              <Command className="w-4 h-4 opacity-60" />
              <input
                autoFocus
                type="text"
                value={cmdSearch}
                onChange={(e) => setCmdSearch(e.target.value)}
                placeholder="快速检索文章标题、分类或标签..."
                className="flex-1 bg-transparent text-sm focus:outline-none"
              />
              <button
                type="button"
                onClick={() => setCmdOpen(false)}
                className="p-1 rounded-full hover:opacity-70"
                aria-label="关闭检索"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="relative z-10 max-h-[48vh] overflow-y-auto mt-2 divide-y divide-current/10">
              {filteredCmdPosts.slice(0, 8).map((p) => (
                <button
                  key={p.id}
                  onClick={() => {
                    setCmdOpen(false)
                    if (p.externalUrl) {
                      window.open(p.externalUrl, '_blank', 'noopener,noreferrer')
                      return
                    }
                    navigate(`/post/${encodeURIComponent(p.slug || p.id)}`, {
                      title: p.title,
                      subtitle: p.category,
                      direction: 'shift'
                    })
                  }}
                  className="w-full text-left py-3 px-2.5 rounded-xl hover:bg-current/5 flex items-center justify-between gap-4 transition"
                >
                  <div className="min-w-0">
                    <div className="font-print font-semibold text-sm truncate">
                      {p.title}
                    </div>
                    <div className="text-[11px] opacity-65 mt-0.5">
                      {p.category} · {p.date}
                    </div>
                  </div>
                  <ArrowUpRight className="w-3.5 h-3.5 opacity-50 shrink-0" />
                </button>
              ))}
              {filteredCmdPosts.length === 0 && (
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
