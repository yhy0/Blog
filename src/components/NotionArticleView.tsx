'use client'

import { useEffect, useMemo, useRef, useState, type MouseEvent } from 'react'
import dynamic from 'next/dynamic'
import { ArrowLeft, ArrowUpRight, Calendar, Check, Command, Copy, Eye, FileText, Folder, List, Tag, X } from 'lucide-react'
import { getTextContent } from 'notion-utils'
import type { ExtendedRecordMap } from 'notion-types'
import type { BlogPost, NavPage, SiteData } from '@/lib/notion'
import { renderPostMarkdown, type SsrArticleBlock } from '@/lib/notionMarkdown'
import CinemaWorld, { type WorldMood } from './CinemaWorld'
import SiteHeader, { type NavSection } from './SiteHeader'
import { useRouteTransition } from './RouteTransitionProvider'
import AiOracleModal from './AiOracleModal'
import ArticleAiCompanion from './ArticleAiCompanion'
import CommentSection from './CommentSection'
import PrecisionCursor from './PrecisionCursor'
import RollingNumber from './RollingNumber'
import CareerTimeline, { extractCareerTimeline } from './CareerTimeline'

const NotionRenderer = dynamic(
  () => import('react-notion-x').then((m) => m.NotionRenderer),
  { ssr: false }
)

const Collection = dynamic(
  () => import('react-notion-x/build/third-party/collection').then((m) => m.Collection),
  { ssr: false }
)

const Code = dynamic(
  () => import('react-notion-x/build/third-party/code').then((m) => m.Code),
  { ssr: false }
)

interface TocItem {
  id: string
  cleanId: string
  text: string
  level: 1 | 2 | 3
}

interface NotionArticleViewProps {
  recordMap: ExtendedRecordMap | null
  post: BlogPost | null
  siteData: SiteData
  error?: string
  ssrBlocks?: SsrArticleBlock[]
}

function isModifiedClick(e: MouseEvent): boolean {
  return e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0
}

function extractToc(recordMap: ExtendedRecordMap | null): TocItem[] {
  if (!recordMap?.block) return []
  const blockMap = recordMap.block as Record<string, any>
  const entries = Object.values(blockMap)
  const rootEntry = entries.find((e) => {
    const v = e?.value?.value || e?.value
    return v?.type === 'page'
  })
  const rootBlock = rootEntry?.value?.value || rootEntry?.value
  if (!rootBlock) return []

  const items: TocItem[] = []
  const visited = new Set<string>()

  const walk = (blockId: string) => {
    if (!blockId || visited.has(blockId)) return
    visited.add(blockId)
    const entry = blockMap[blockId]
    const b = entry?.value?.value || entry?.value
    if (!b) return

    if (b.type === 'header' || b.type === 'sub_header' || b.type === 'sub_sub_header') {
      const text = getTextContent(b.properties?.title || []).trim()
      if (text) {
        const level: 1 | 2 | 3 =
          b.type === 'header' ? 1 : b.type === 'sub_header' ? 2 : 3
        items.push({
          id: b.id || blockId,
          cleanId: (b.id || blockId).replace(/-/g, ''),
          text,
          level
        })
      }
    }

    if (Array.isArray(b.content)) {
      for (const childId of b.content) {
        walk(childId)
      }
    }
  }

  if (Array.isArray(rootBlock.content)) {
    for (const cid of rootBlock.content) {
      walk(cid)
    }
  }
  return items
}

export default function NotionArticleView({
  recordMap,
  post,
  siteData,
  error,
  ssrBlocks = []
}: NotionArticleViewProps) {
  const [notionReady, setNotionReady] = useState(false)

  useEffect(() => {
    let cancelled = false
    import('react-notion-x')
      .then(() => {
        if (!cancelled) setNotionReady(true)
      })
      .catch(() => {
        if (!cancelled) setNotionReady(true)
      })
    return () => {
      cancelled = true
    }
  }, [])

  const { prevPost, nextPost } = useMemo(() => {
    if (!post || !siteData.posts.length) return { prevPost: null, nextPost: null }
    const idx = siteData.posts.findIndex(
      (p) => p.id === post.id || (post.slug && p.slug === post.slug)
    )
    if (idx === -1) return { prevPost: null, nextPost: null }
    return {
      prevPost: idx > 0 ? siteData.posts[idx - 1] : null,
      nextPost: idx < siteData.posts.length - 1 ? siteData.posts[idx + 1] : null
    }
  }, [post, siteData.posts])
  const { navigate } = useRouteTransition()
  const progressRef = useRef(0.68)
  const [mood, setMood] = useState<WorldMood>('dusk')
  const [readPercent, setReadPercent] = useState(0)
  const [activeTocId, setActiveTocId] = useState<string | null>(null)
  const [cmdOpen, setCmdOpen] = useState(false)
  const [aiOpen, setAiOpen] = useState(false)
  const [searchQuery, setSearchQuery] = useState('')
  const [pagePv, setPagePv] = useState<number>(0)
  const [copiedMd, setCopiedMd] = useState(false)

  const siteCfg = siteData.config
  const customNavPages = useMemo(
    () => (siteCfg.customMenu ? (siteData.pages || []).slice(0, 5) : []),
    [siteData.pages, siteCfg.customMenu]
  )

  const tocItems = useMemo(() => extractToc(recordMap), [recordMap])
  const hasToc = tocItems.length > 0
  const careerTimeline = useMemo(() => extractCareerTimeline(recordMap), [recordMap])

  const filteredPosts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase()
    if (!q) return siteData.posts
    return siteData.posts.filter(
      (p) =>
        p.title.toLowerCase().includes(q) ||
        p.summary.toLowerCase().includes(q) ||
        p.category.toLowerCase().includes(q) ||
        p.tags.some((t) => t.toLowerCase().includes(q))
    )
  }, [siteData.posts, searchQuery])

  // Optical dolly-in camera settle on article enter
  useEffect(() => {
    let rafId = 0
    const start = performance.now()
    const duration = 820
    const from = 0.68
    const to = 0.92

    const tick = (now: number) => {
      const t = Math.min(1, (now - start) / duration)
      const ease = 1 - Math.pow(1 - t, 3)
      progressRef.current = from + (to - from) * ease
      if (t < 1) {
        rafId = requestAnimationFrame(tick)
      }
    }
    rafId = requestAnimationFrame(tick)

    // Record & display live article reading count
    if (post?.id) {
      const pagePath = `/post/${encodeURIComponent(post.slug || post.id)}`
      fetch('/api/views', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ path: pagePath })
      })
        .then((r) => (r.ok ? r.json() : null))
        .then((data) => {
          if (data?.pagePv > 0) setPagePv(Number(data.pagePv))
        })
        .catch(() => {})
    }

    return () => cancelAnimationFrame(rafId)
  }, [post?.id, post?.slug])

  useEffect(() => {
    const saved = window.localStorage.getItem('fireline-world-mood')
    if (saved === 'celadon' || saved === 'sumi' || saved === 'dusk') {
      setMood(saved)
    }

    const onScroll = () => {
      const h = document.documentElement.scrollHeight - window.innerHeight
      setReadPercent(h > 0 ? Math.min(Math.max((window.scrollY / h) * 100, 0), 100) : 0)

      if (tocItems.length > 0) {
        let current: string | null = tocItems[0].cleanId
        for (const item of tocItems) {
          const el =
            document.querySelector(`[data-id="${item.cleanId}"]`) ||
            document.getElementById(item.cleanId) ||
            document.getElementById(item.id)
          if (el) {
            const top = el.getBoundingClientRect().top
            if (top <= 130) {
              current = item.cleanId
            }
          }
        }
        setActiveTocId(current)
      }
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
  }, [tocItems])

  const scrollToHeading = (item: TocItem) => {
    const el =
      document.querySelector(`[data-id="${item.cleanId}"]`) ||
      document.getElementById(item.cleanId) ||
      document.getElementById(item.id)
    if (el) {
      const y = el.getBoundingClientRect().top + window.scrollY - 92
      window.scrollTo({ top: Math.max(0, y), behavior: 'smooth' })
      setActiveTocId(item.cleanId)
    }
  }

  const selectMood = (next: WorldMood) => {
    setMood(next)
    window.localStorage.setItem('fireline-world-mood', next)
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

  const handleOpenWorks = () => {
    navigate('/works', {
      title: '开源作品陈列柜',
      subtitle: 'WORKS SHOWCASE',
      direction: 'shift'
    })
  }

  const handleOpenRadar = () => {
    navigate('/radar', {
      title: '观澜雷达 · 情报流',
      subtitle: 'GROK SIGNAL RADAR',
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
      handleOpenWorks()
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

  const handleBackHome = () => {
    navigate('/', {
      title: siteCfg.title || '剑仙',
      subtitle: '返回首页',
      direction: 'pull-out'
    })
  }

  const mdHref = post ? `/post/${encodeURIComponent(post.slug || post.id)}.md` : ''

  const handleCopyMarkdown = async () => {
    if (!post) return
    try {
      const baseUrl = window.location.origin
      const md = renderPostMarkdown(post, recordMap, baseUrl)
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(md)
      } else {
        const ta = document.createElement('textarea')
        ta.value = md
        ta.style.position = 'fixed'
        ta.style.opacity = '0'
        document.body.appendChild(ta)
        ta.select()
        document.execCommand('copy')
        document.body.removeChild(ta)
      }
      setCopiedMd(true)
      window.setTimeout(() => setCopiedMd(false), 2000)
    } catch {
      // fallback: open .md view if clipboard blocked
      if (mdHref) window.open(mdHref, '_blank', 'noopener,noreferrer')
    }
  }

  const handleGlassMove = (e: MouseEvent<HTMLElement>) => {
    const rect = e.currentTarget.getBoundingClientRect()
    e.currentTarget.style.setProperty('--gx', `${e.clientX - rect.left}px`)
    e.currentTarget.style.setProperty('--gy', `${e.clientY - rect.top}px`)
  }

  return (
    <div
      className={`relative min-h-screen transition-colors duration-700 mood-${mood}`}
      style={{ color: 'var(--ink)' }}
    >
      <CinemaWorld mood={mood} progressRef={progressRef} mode="article" />
      <PrecisionCursor />

      {/* Top reading progress hairline with luminous focal tip */}
      <div className="fixed top-0 left-0 right-0 h-[2px] z-50 bg-transparent pointer-events-none">
        <div
          className="relative h-full transition-all duration-150"
          style={{
            width: `${readPercent}%`,
            backgroundColor: 'var(--accent)',
            boxShadow: readPercent > 1 ? '0 0 10px var(--accent)' : 'none'
          }}
        >
          {readPercent > 1 && readPercent < 99.5 && (
            <span
              className="absolute right-0 top-1/2 -translate-y-1/2 w-1.5 h-1.5 rounded-full"
              style={{
                backgroundColor: '#ffffff',
                boxShadow: '0 0 8px 2px var(--accent)'
              }}
            />
          )}
        </div>
      </div>

      {/* Persistent Unified Top Navigation Bar */}
      <SiteHeader
        mood={mood}
        onSelectMood={selectMood}
        config={siteCfg}
        customNavPages={customNavPages}
        activeSlug={post?.slug || post?.id || null}
        elevated={true}
        onLogoClick={handleBackHome}
        onSelectSection={handleSelectSection}
        onOpenWorks={handleOpenWorks}
        onOpenRadar={handleOpenRadar}
        onOpenNavPage={handleOpenNavPage}
        onOpenAi={() => setAiOpen(true)}
        onOpenSearch={() => setCmdOpen(true)}
      />

      <main className="relative z-10 w-[min(94%,1280px)] mx-auto pt-24 sm:pt-28 pb-28">
        <div className="grid grid-cols-1 xl:grid-cols-[minmax(0,1fr)_280px] gap-6 items-start">
          {/* Main Article Reading Sheet */}
          <article
            onMouseMove={handleGlassMove}
            className="mac-glass article-dolly-in rounded-[30px] overflow-hidden"
          >
            {/* Immersive Cover Banner Header with Architectural Reeded Glass Lower Veil */}
            {post && post.cover ? (
              <div className="relative min-h-[300px] sm:min-h-[340px] flex flex-col justify-between overflow-hidden">
                <img
                  src={post.cover}
                  alt={post.title}
                  className="absolute inset-0 w-full h-full object-cover scale-105 brightness-[0.82]"
                />
                <div
                  className="absolute inset-0"
                  style={{
                    background:
                      'linear-gradient(180deg, rgba(10,12,16,0.34) 0%, rgba(10,12,16,0.18) 46%, rgba(10,12,16,0.52) 100%)'
                  }}
                />
                {/* Prominent Reeded Glass (长虹玻璃) fluted optical band behind title/meta */}
                <div
                  aria-hidden="true"
                  className="reeded-glass-strong absolute inset-x-0 bottom-0 h-[56%] pointer-events-none"
                />
                <div className="relative z-10 flex flex-col justify-between flex-1 p-6 sm:p-10 md:p-12">

                <div className="relative z-10 flex flex-wrap items-center justify-between gap-3">
                  <a
                    href="/"
                    onClick={(e) => {
                      if (isModifiedClick(e)) return
                      e.preventDefault()
                      handleBackHome()
                    }}
                    className="inline-flex items-center gap-1.5 text-xs font-print tracking-[0.12em] text-white/80 hover:text-white transition"
                  >
                    <ArrowLeft className="w-3.5 h-3.5" />
                    返回首页
                  </a>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={handleCopyMarkdown}
                      data-cursor="action"
                      title="一键复制完整 Markdown 原文"
                      className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-mono text-white/90 bg-white/15 hover:bg-white/25 backdrop-blur-md border border-white/20 transition"
                    >
                      {copiedMd ? (
                        <Check className="w-3 h-3 text-emerald-300" />
                      ) : (
                        <Copy className="w-3 h-3" />
                      )}
                      <span>{copiedMd ? '已复制 MD' : '复制 MD'}</span>
                    </button>
                    {mdHref && (
                      <a
                        href={mdHref}
                        target="_blank"
                        rel="noreferrer"
                        data-cursor="action"
                        title="查看纯 Markdown 原文"
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-mono text-white/80 hover:text-white bg-black/25 hover:bg-black/40 backdrop-blur-md border border-white/20 transition"
                      >
                        <FileText className="w-3 h-3" />
                        <span>.md</span>
                      </a>
                    )}
                    {post.category && (
                      <span className="px-3 py-1 rounded-full text-[11px] font-print tracking-[0.14em] text-white/95 bg-white/15 backdrop-blur-md border border-white/20">
                        {post.category}
                      </span>
                    )}
                  </div>
                </div>

                <div className="relative z-10 mt-8">
                  <h1 className="stagger-1 font-print font-black text-2xl sm:text-4xl leading-[1.32] tracking-[0.04em] text-white drop-shadow-sm">
                    {post.title}
                  </h1>

                  {post.summary && (
                    <p className="stagger-2 font-hand text-sm sm:text-base leading-relaxed mt-3 text-white/80 max-w-3xl">
                      {post.summary}
                    </p>
                  )}

                  <div className="stagger-3 flex flex-wrap items-center gap-4 text-xs mt-5 text-white/75">
                    {post.date && (
                      <span className="inline-flex items-center gap-1.5 font-mono">
                        <Calendar className="w-3.5 h-3.5" />
                        {post.date}
                      </span>
                    )}
                    {pagePv > 0 && (
                      <span className="inline-flex items-center gap-1.5 font-mono">
                        <Eye className="w-3.5 h-3.5" />
                        <RollingNumber value={pagePv.toLocaleString('en-US')} duration={760} /> 阅读
                      </span>
                    )}
                    {(post.wechatUrl || post.wechatReads) && (
                      post.wechatUrl ? (
                        <a
                          href={post.wechatUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1 font-mono px-2.5 py-0.5 rounded-full bg-white/15 text-white/90 hover:bg-white/25 transition"
                        >
                          <span>
                            {post.originPlatform ? `${post.originPlatform}首发` : '公众号原文'}
                            {post.wechatReads ? (
                              <>
                                {' '}· <RollingNumber value={post.wechatReads.toLocaleString('en-US')} duration={760} /> 阅读
                              </>
                            ) : null}
                          </span>
                          <ArrowUpRight className="w-3 h-3" />
                        </a>
                      ) : (
                        <span className="inline-flex items-center gap-1 font-mono px-2.5 py-0.5 rounded-full bg-white/15 text-white/90">
                          {post.originPlatform ? `${post.originPlatform}首发` : '公众号'}
                          {post.wechatReads ? (
                            <>
                              {' '}· <RollingNumber value={post.wechatReads.toLocaleString('en-US')} duration={760} /> 阅读
                            </>
                          ) : null}
                        </span>
                      )
                    )}
                    {post.tags.length > 0 && (
                      <span className="inline-flex items-center gap-1.5 flex-wrap">
                        <Tag className="w-3.5 h-3.5 text-white/85" />
                        {post.tags.map((t) => (
                          <span
                            key={t}
                            className="font-mono font-medium text-[11.5px] px-2.5 py-0.5 rounded-full bg-black/40 backdrop-blur-md border border-white/25 text-white/95 shadow-sm"
                          >
                            <span className="text-[#f09c52] font-semibold">#</span>
                            {t}
                          </span>
                        ))}
                      </span>
                    )}
                  </div>
                </div>
                </div>
              </div>
            ) : (
              <div className="relative z-10 px-6 sm:px-10 md:px-12 pt-7 sm:pt-10">
                <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
                  <a
                    href="/"
                    onClick={(e) => {
                      if (isModifiedClick(e)) return
                      e.preventDefault()
                      handleBackHome()
                    }}
                    className="inline-flex items-center gap-1.5 text-xs font-print tracking-[0.12em] transition hover:opacity-75"
                    style={{ color: 'var(--muted)' }}
                  >
                    <ArrowLeft className="w-3.5 h-3.5" />
                    返回首页
                  </a>
                  {post && (
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={handleCopyMarkdown}
                        data-cursor="action"
                        title="一键复制完整 Markdown 原文"
                        className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-mono transition hover:border-[var(--accent)]"
                        style={{
                          border: '1px solid var(--rule-strong)',
                          color: copiedMd ? '#22c55e' : 'var(--tab-ink)'
                        }}
                      >
                        {copiedMd ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
                        <span>{copiedMd ? '已复制 MD' : '复制 MD'}</span>
                      </button>
                      {mdHref && (
                        <a
                          href={mdHref}
                          target="_blank"
                          rel="noreferrer"
                          data-cursor="action"
                          title="查看纯 Markdown 原文"
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-mono transition hover:border-[var(--accent)]"
                          style={{
                            border: '1px solid var(--rule-strong)',
                            color: 'var(--muted)'
                          }}
                        >
                          <FileText className="w-3 h-3" />
                          <span>.md</span>
                        </a>
                      )}
                    </div>
                  )}
                </div>

                {post && (
                  <div className="pb-7" style={{ borderBottom: '1px solid var(--rule)' }}>
                    {post.category && <div className="folio mb-3">{post.category}</div>}

                    <h1
                      className="stagger-1 font-print font-black text-3xl sm:text-4xl leading-[1.32] tracking-[0.04em]"
                      style={{ color: 'var(--ink-strong)' }}
                    >
                      {post.title}
                    </h1>

                    {post.summary && (
                      <p
                        className="stagger-2 font-hand text-base sm:text-lg leading-relaxed mt-3.5"
                        style={{ color: 'var(--muted)' }}
                      >
                        {post.summary}
                      </p>
                    )}

                    <div
                      className="stagger-3 flex flex-wrap items-center gap-4 text-xs mt-5"
                      style={{ color: 'var(--muted)' }}
                    >
                      {post.date && (
                        <span className="inline-flex items-center gap-1.5 font-mono">
                          <Calendar className="w-3.5 h-3.5" />
                          {post.date}
                        </span>
                      )}
                      {pagePv > 0 && (
                        <span className="inline-flex items-center gap-1.5 font-mono">
                          <Eye className="w-3.5 h-3.5" />
                          <RollingNumber value={pagePv.toLocaleString('en-US')} duration={760} /> 阅读
                        </span>
                      )}
                      {(post.wechatUrl || post.wechatReads) && (
                        post.wechatUrl ? (
                          <a
                            href={post.wechatUrl}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-1 font-mono px-2.5 py-0.5 rounded-full transition hover:opacity-80"
                            style={{ border: '1px solid var(--rule-strong)', color: 'var(--accent)' }}
                          >
                            <span>
                              {post.originPlatform ? `${post.originPlatform}首发` : '公众号原文'}
                              {post.wechatReads ? (
                                <>
                                  {' '}· <RollingNumber value={post.wechatReads.toLocaleString('en-US')} duration={760} /> 阅读
                                </>
                              ) : null}
                            </span>
                            <ArrowUpRight className="w-3 h-3" />
                          </a>
                        ) : (
                          <span
                            className="inline-flex items-center gap-1 font-mono px-2.5 py-0.5 rounded-full"
                            style={{ border: '1px solid var(--rule)', color: 'var(--accent)' }}
                          >
                            {post.originPlatform ? `${post.originPlatform}首发` : '公众号'}
                            {post.wechatReads ? (
                              <>
                                {' '}· <RollingNumber value={post.wechatReads.toLocaleString('en-US')} duration={760} /> 阅读
                              </>
                            ) : null}
                          </span>
                        )
                      )}
                      {post.category && (
                        <span className="inline-flex items-center gap-1.5">
                          <Folder className="w-3.5 h-3.5" />
                          {post.category}
                        </span>
                      )}
                      {post.tags.length > 0 && (
                        <span className="inline-flex items-center gap-1.5 flex-wrap">
                          <Tag className="w-3.5 h-3.5" style={{ color: 'var(--accent)' }} />
                          {post.tags.map((t) => (
                            <span
                              key={t}
                              className="tag-chip text-[11.5px] px-2.5 py-0.5 rounded-full"
                            >
                              <span className="tag-hash">#</span>
                              <span>{t}</span>
                            </span>
                          ))}
                        </span>
                      )}
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* Article Body + Comments */}
            <div className="relative z-10 p-6 sm:p-10 md:p-12">
              <div className="xl:hidden">
                <ArticleAiCompanion
                  post={post}
                  recordMap={recordMap}
                  mood={mood}
                  readPercent={readPercent}
                  copiedMd={copiedMd}
                  onCopyMarkdown={handleCopyMarkdown}
                  onOpenAi={() => setAiOpen(true)}
                  compact={true}
                />
              </div>
              {error || !recordMap ? (
                <div
                  className="p-6 rounded-2xl text-sm"
                  style={{
                    border: '1px solid var(--accent)',
                    color: 'var(--accent)',
                    backgroundColor: 'rgba(173, 57, 35, 0.06)'
                  }}
                >
                  文章正文加载失败：{error || '未获取到 Notion 页面内容'}
                </div>
              ) : (
                <div className="notion-editorial">
                  {!notionReady && ssrBlocks.length > 0 && (
                    <div
                      data-ssr-article="true"
                      className="space-y-4 text-[15px] leading-8"
                      style={{ color: 'var(--ink)' }}
                    >
                      {ssrBlocks.map((block, idx) => {
                        if (block.type === 'h2') {
                          return (
                            <h2
                              key={idx}
                              className="font-print font-bold text-xl pt-3"
                              style={{ color: 'var(--ink-strong)' }}
                            >
                              {block.text}
                            </h2>
                          )
                        }
                        if (block.type === 'h3') {
                          return (
                            <h3
                              key={idx}
                              className="font-print font-semibold text-lg pt-2"
                              style={{ color: 'var(--ink-strong)' }}
                            >
                              {block.text}
                            </h3>
                          )
                        }
                        if (block.type === 'code') {
                          return (
                            <pre
                              key={idx}
                              className="p-4 rounded-xl overflow-x-auto text-xs font-mono leading-relaxed"
                              style={{
                                backgroundColor: 'var(--surface-l1)',
                                border: '1px solid var(--rule)'
                              }}
                            >
                              <code>{block.text}</code>
                            </pre>
                          )
                        }
                        if (block.type === 'quote') {
                          return (
                            <blockquote
                              key={idx}
                              className="pl-4 py-1 text-sm"
                              style={{
                                borderLeft: '3px solid var(--accent)',
                                color: 'var(--muted)'
                              }}
                            >
                              {block.text}
                            </blockquote>
                          )
                        }
                        if (block.type === 'li') {
                          return (
                            <p key={idx} className="pl-4">
                              · {block.text}
                            </p>
                          )
                        }
                        return <p key={idx}>{block.text}</p>
                      })}
                    </div>
                  )}
                  <NotionRenderer
                    recordMap={recordMap}
                    fullPage={false}
                    darkMode={mood === 'dusk'}
                    disableHeader={true}
                    mapPageUrl={(id) => `/post/${id.replace(/-/g, '')}`}
                    components={{
                      Collection,
                      Code
                    }}
                  />
                  {careerTimeline && (
                    <CareerTimeline timeline={careerTimeline} mood={mood} />
                  )}
                </div>
              )}

              {(() => {
                if (!post) return null
                const isAbout = post.slug === 'about' || post.title === '关于我'
                const isToolPost = ['工具', '开源工具'].includes(post.category)
                const isMacPost = /macOS|MacBook|访达|Finder\s?X|剪贴板/i.test(
                  [post.title, post.summary, ...post.tags].join(' ')
                )
                if (!isAbout && !isToolPost && !isMacPost) return null
                if (recordMap && JSON.stringify(recordMap).includes('finderx.fireline.fun')) return null
                return (
                  <aside
                    aria-label="开源作品推荐"
                    className="mt-10 p-5 rounded-2xl text-sm leading-7"
                    style={{
                      backgroundColor: 'var(--surface-l1)',
                      border: '1px solid var(--rule)',
                      color: 'var(--ink)'
                    }}
                  >
                    <div className="text-[11px] font-mono mb-2" style={{ color: 'var(--muted)' }}>
                      {isAbout ? '近期开源作品' : '作者的开源工具'}
                    </div>
                    <p>
                      如果你使用 macOS，可以试试我用 Swift + AppKit 写的{' '}
                      <a
                        href="https://finderx.fireline.fun/"
                        target="_blank"
                        rel="noopener"
                        data-cursor="action"
                        className="font-semibold underline underline-offset-4 hover:opacity-80"
                        style={{ color: 'var(--accent)' }}
                      >
                        Finder X
                      </a>
                      ：一款免费开源的多分区文件管理器，集成了剪贴板历史、文件暂存架和磁盘清理。你可以在官网在线体验，或前往{' '}
                      <a
                        href="https://github.com/yhy0/FinderX"
                        target="_blank"
                        rel="noopener"
                        data-cursor="action"
                        className="underline underline-offset-4 hover:opacity-80"
                        style={{ color: 'var(--accent)' }}
                      >
                        GitHub
                      </a>
                      {' '}查看源代码。
                    </p>
                  </aside>
                )
              })()}

              {(prevPost || nextPost) && (
                <nav
                  aria-label="上下篇导航"
                  className="mt-10 pt-6 grid grid-cols-1 sm:grid-cols-2 gap-3"
                  style={{ borderTop: '1px solid var(--rule)' }}
                >
                  {prevPost ? (
                    <a
                      href={`/post/${encodeURIComponent(prevPost.slug || prevPost.id)}`}
                      onClick={(e) => {
                        if (isModifiedClick(e)) return
                        e.preventDefault()
                        navigate(`/post/${encodeURIComponent(prevPost.slug || prevPost.id)}`, {
                          title: prevPost.title,
                          subtitle: prevPost.category,
                          direction: 'push-in'
                        })
                      }}
                      className="group p-4 rounded-2xl transition hover:border-[var(--accent)]"
                      style={{
                        backgroundColor: 'var(--surface-l1)',
                        border: '1px solid var(--rule)'
                      }}
                    >
                      <div className="text-[11px] font-mono mb-1" style={{ color: 'var(--muted)' }}>
                        ← 上一篇
                      </div>
                      <div
                        className="font-print font-semibold text-sm line-clamp-1 group-hover:text-[var(--accent)] transition-colors"
                        style={{ color: 'var(--ink-strong)' }}
                      >
                        {prevPost.title}
                      </div>
                    </a>
                  ) : (
                    <div />
                  )}
                  {nextPost && (
                    <a
                      href={`/post/${encodeURIComponent(nextPost.slug || nextPost.id)}`}
                      onClick={(e) => {
                        if (isModifiedClick(e)) return
                        e.preventDefault()
                        navigate(`/post/${encodeURIComponent(nextPost.slug || nextPost.id)}`, {
                          title: nextPost.title,
                          subtitle: nextPost.category,
                          direction: 'push-in'
                        })
                      }}
                      className="group p-4 rounded-2xl text-right transition hover:border-[var(--accent)]"
                      style={{
                        backgroundColor: 'var(--surface-l1)',
                        border: '1px solid var(--rule)'
                      }}
                    >
                      <div className="text-[11px] font-mono mb-1" style={{ color: 'var(--muted)' }}>
                        下一篇 →
                      </div>
                      <div
                        className="font-print font-semibold text-sm line-clamp-1 group-hover:text-[var(--accent)] transition-colors"
                        style={{ color: 'var(--ink-strong)' }}
                      >
                        {nextPost.title}
                      </div>
                    </a>
                  )}
                </nav>
              )}

              <CommentSection
                comments={siteCfg.comments}
                mood={mood}
                pageId={post?.slug || post?.id || 'post'}
                pageTitle={post?.title || '剑仙'}
              />
            </div>
          </article>

          {/* Right Sticky AI Companion + Table of Contents Rail */}
          <aside className="hidden xl:block sticky top-24 toc-dolly-in">
            <ArticleAiCompanion
              post={post}
              recordMap={recordMap}
              mood={mood}
              readPercent={readPercent}
              copiedMd={copiedMd}
              onCopyMarkdown={handleCopyMarkdown}
              onOpenAi={() => setAiOpen(true)}
            />
            {hasToc && (
              <div
                onMouseMove={handleGlassMove}
                className="mac-glass rounded-[24px] p-5"
              >
                <div className="relative z-10">
                  <div
                    className="flex items-center justify-between pb-3 mb-3"
                    style={{ borderBottom: '1px solid var(--rule)' }}
                  >
                    <span
                      className="inline-flex items-center gap-1.5 text-xs font-print font-semibold tracking-[0.16em]"
                      style={{ color: 'var(--ink-strong)' }}
                    >
                      <List className="w-3.5 h-3.5" style={{ color: 'var(--accent)' }} />
                      章节目录
                    </span>
                    <span
                      className="text-[11px] font-mono tabular-nums"
                      style={{ color: 'var(--muted)' }}
                    >
                      {Math.round(readPercent)}%
                    </span>
                  </div>

                  <nav
                    aria-label="文章目录"
                    className="max-h-[65vh] overflow-y-auto pr-1 space-y-1"
                  >
                    {tocItems.map((item) => {
                      const active = activeTocId === item.cleanId
                      const indent =
                        item.level === 1 ? 'pl-2' : item.level === 2 ? 'pl-4' : 'pl-6'
                      return (
                        <button
                          key={item.id}
                          onClick={() => scrollToHeading(item)}
                          className={`w-full text-left py-1.5 pr-2 text-xs leading-snug rounded-lg transition-all line-clamp-2 ${indent}`}
                          style={{
                            color: active ? 'var(--accent)' : 'var(--muted)',
                            fontWeight: active ? 600 : 400,
                            borderLeft: active
                              ? '2px solid var(--accent)'
                              : '2px solid transparent',
                            backgroundColor: active
                              ? mood === 'dusk'
                                ? 'rgba(240, 156, 82, 0.08)'
                                : 'rgba(184, 59, 38, 0.06)'
                              : 'transparent'
                          }}
                        >
                          {item.text}
                        </button>
                      )
                    })}
                  </nav>
                </div>
              </div>
            )}
          </aside>
        </div>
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
            direction: 'shift'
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
              {filteredPosts.slice(0, 8).map((p) => (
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
