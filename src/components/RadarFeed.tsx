'use client'

import { useEffect, useMemo, useRef, useState, type MouseEvent } from 'react'
import {
  ArrowLeft,
  ArrowUpRight,
  BookOpen,
  Check,
  ChevronDown,
  ChevronUp,
  Command,
  Copy,
  FileText,
  Flame,
  LayoutList,
  Newspaper,
  Radio,
  Rss,
  Search,
  ShieldAlert,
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
import type { NavPage, RadarCategory, RadarSignal, SiteData } from '@/lib/notion'

interface RadarFeedProps {
  siteData: SiteData
  signals: RadarSignal[]
  source: 'notion' | 'empty'
  fetchedAt: string
}

type FilterCategory = 'all' | RadarCategory
type FeedViewMode = 'timeline' | 'digest'

// Preview sample entries shown only before Grok Bot writes real entries into Notion
const DEMO_SIGNALS: RadarSignal[] = [
  {
    id: 'demo-incident-1',
    title: '【示例】主流 AI Agent 框架曝出 MCP Tool Poisoning 链路风险与沙箱逃逸分析',
    category: 'incident',
    categoryLabel: '热点事件',
    summary:
      '安全研究员披露了多起通过恶意工具描述注入（Tool Description Prompt Injection）劫持 Agent 工具调用链的实测案例。\n• 攻击者可在第三方 MCP Server 元数据中隐藏指令，诱导模型静默外泄本地环境变量与 SSH 凭据\n• 建议对所有外部 MCP 工具做 Schema 审计、最小权限隔离及敏感外发二次确认',
    comment: 'AI Agent 时代的供应链攻击面正在从代码依赖转向 Prompt/工具描述层，值得把防御规则沉淀进自研检测工具。',
    url: 'https://x.com',
    source: '@GrokSecurityRadar',
    tags: ['AI安全', 'MCP', 'Agent', 'Prompt注入'],
    priority: 'high',
    priorityLabel: 'P0 · 高优',
    date: new Date().toISOString().slice(0, 10),
    timestamp: Date.now() - 1000 * 60 * 35
  },
  {
    id: 'demo-x-2',
    title: '【示例】实战复盘：利用 eBPF + 无文件内存加载绕过现代 EDR 行为检测的边界探讨',
    category: 'x',
    categoryLabel: 'X文章',
    summary:
      'X 上一篇高赞红队研究长推，系统梳理了 Linux 生产环境下常见 EDR 的 Hook 点与审计盲区。\n• 对比了传统 ptrace / LD_PRELOAD 与内核态 tracepoint 监控的延迟与绕过面\n• 给出了蓝队侧基于内核完整性校验与异常系统调用基线的检测思路',
    comment: '攻防视角都很扎实，尤其是蓝队检测基线部分，可以直接参考补充到主机入侵排查手册里。',
    url: 'https://x.com',
    source: '@RedTeamNotes',
    tags: ['红队', 'eBPF', 'EDR', 'Linux安全'],
    priority: 'medium',
    priorityLabel: 'P1 · 关注',
    date: new Date().toISOString().slice(0, 10),
    timestamp: Date.now() - 1000 * 60 * 60 * 4
  },
  {
    id: 'demo-paper-3',
    title: '【示例】Automated Vulnerability Discovery with Multi-Agent Symbolic & Fuzzing Hybrids',
    category: 'paper',
    categoryLabel: '论文',
    summary:
      'arXiv 最新安全顶会方向论文，提出将大模型语义推理与覆盖率引导模糊测试（Greybox Fuzzing）结合的混合漏洞挖掘框架。\n• 由 Planner Agent 生成高价值协议状态机种子，Symbolic Agent 突破复杂路径约束\n• 在 18 个真实 C/Go 开源项目中检出 11 个此前未公开的内存与逻辑缺陷',
    comment: '与被动扫描器/Fuzz 引擎结合的思路非常清晰，适合评估引入到 Jie 的自动化测试模块中。',
    url: 'https://arxiv.org',
    source: 'arXiv · cs.CR',
    tags: ['论文', 'Fuzzing', 'AI安全', '漏洞挖掘'],
    priority: 'high',
    priorityLabel: '高优',
    date: new Date(Date.now() - 86400 * 1000).toISOString().slice(0, 10),
    timestamp: Date.now() - 86400 * 1000
  }
]

function formatDayGroupLabel(dateStr: string): string {
  if (!dateStr) return '近期收录'
  const today = new Date().toISOString().slice(0, 10)
  const yesterday = new Date(Date.now() - 86400 * 1000).toISOString().slice(0, 10)
  if (dateStr === today) return `今日情报 · ${dateStr}`
  if (dateStr === yesterday) return `昨日情报 · ${dateStr}`
  return dateStr
}

function getCategoryMeta(cat: RadarCategory, mood: WorldMood) {
  const isDusk = mood === 'dusk'
  switch (cat) {
    case 'incident':
      return {
        label: '热点事件',
        short: 'ALERT',
        accent: isDusk ? '#ff7b54' : '#c92a2a',
        bg: isDusk ? 'rgba(255, 123, 84, 0.14)' : 'rgba(201, 42, 42, 0.08)',
        border: isDusk ? 'rgba(255, 123, 84, 0.36)' : 'rgba(201, 42, 42, 0.24)'
      }
    case 'paper':
      return {
        label: '前沿论文',
        short: 'PAPER',
        accent: isDusk ? '#7aa7ff' : '#2563eb',
        bg: isDusk ? 'rgba(122, 167, 255, 0.14)' : 'rgba(37, 99, 235, 0.08)',
        border: isDusk ? 'rgba(122, 167, 255, 0.34)' : 'rgba(37, 99, 235, 0.24)'
      }
    case 'x':
      return {
        label: 'X 深度帖',
        short: '𝕏 POST',
        accent: 'var(--accent)',
        bg: isDusk ? 'rgba(240, 156, 82, 0.14)' : 'rgba(184, 59, 38, 0.08)',
        border: isDusk ? 'rgba(240, 156, 82, 0.34)' : 'rgba(184, 59, 38, 0.24)'
      }
    default:
      return {
        label: '情报速递',
        short: 'INTEL',
        accent: 'var(--accent)',
        bg: isDusk ? 'rgba(255, 255, 255, 0.08)' : 'rgba(26, 36, 34, 0.06)',
        border: 'var(--rule-strong)'
      }
  }
}

export default function RadarFeed({
  siteData,
  signals,
  source,
  fetchedAt
}: RadarFeedProps) {
  const { navigate } = useRouteTransition()
  const progressRef = useRef(0.3)

  const [mood, setMood] = useState<WorldMood>('dusk')
  const [categoryFilter, setCategoryFilter] = useState<FilterCategory>('all')
  const [highPriorityOnly, setHighPriorityOnly] = useState(false)
  const [viewMode, setViewMode] = useState<FeedViewMode>('timeline')
  const [query, setQuery] = useState('')
  const [collapsedIds, setCollapsedIds] = useState<Set<string>>(() => new Set())
  const [copiedId, setCopiedId] = useState<string | null>(null)
  const [cmdOpen, setCmdOpen] = useState(false)
  const [aiOpen, setAiOpen] = useState(false)
  const [cmdSearch, setCmdSearch] = useState('')

  const isLiveNotion = source === 'notion' && signals.length > 0
  const activeSignals = isLiveNotion ? signals : DEMO_SIGNALS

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
      progressRef.current = 0.22 + p * 0.58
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

  const stats = useMemo(() => {
    const today = new Date().toISOString().slice(0, 10)
    let todayCount = 0
    let paperCount = 0
    let incidentCount = 0
    let xCount = 0
    let highCount = 0
    for (const s of activeSignals) {
      if (s.date === today) todayCount += 1
      if (s.category === 'paper') paperCount += 1
      else if (s.category === 'incident') incidentCount += 1
      else if (s.category === 'x') xCount += 1
      if (s.priority === 'high') highCount += 1
    }
    return {
      total: activeSignals.length,
      todayCount,
      paperCount,
      incidentCount,
      xCount,
      highCount
    }
  }, [activeSignals])

  const filteredSignals = useMemo(() => {
    const q = query.trim().toLowerCase()
    return activeSignals.filter((s) => {
      if (categoryFilter !== 'all' && s.category !== categoryFilter) return false
      if (highPriorityOnly && s.priority !== 'high') return false
      if (!q) return true
      return (
        s.title.toLowerCase().includes(q) ||
        s.summary.toLowerCase().includes(q) ||
        s.comment.toLowerCase().includes(q) ||
        s.source.toLowerCase().includes(q) ||
        s.tags.some((t) => t.toLowerCase().includes(q))
      )
    })
  }, [activeSignals, categoryFilter, highPriorityOnly, query])

  const groupedByDate = useMemo(() => {
    const map = new Map<string, RadarSignal[]>()
    for (const item of filteredSignals) {
      const key = item.date || '近期收录'
      const list = map.get(key) || []
      list.push(item)
      map.set(key, list)
    }
    return Array.from(map.entries()).sort((a, b) => b[0].localeCompare(a[0]))
  }, [filteredSignals])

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

  const handleOpenWorks = () => {
    navigate('/works', {
      title: '开源作品陈列柜',
      subtitle: 'WORKS SHOWCASE',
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
    if (norm === 'radar' || norm === 'intel' || norm === 'signal') {
      window.scrollTo({ top: 0, behavior: 'smooth' })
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

  const toggleExpand = (id: string) => {
    setCollapsedIds((prev) => {
      const next = new Set(prev)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })
  }

  const handleCopySignal = async (sig: RadarSignal) => {
    const text = `[${sig.categoryLabel}] ${sig.title}\n${sig.summary}${sig.url ? `\n原文：${sig.url}` : ''}`
    try {
      await navigator.clipboard.writeText(text)
      setCopiedId(sig.id)
      window.setTimeout(() => setCopiedId((cur) => (cur === sig.id ? null : cur)), 1800)
    } catch {
      // ignore clipboard errors
    }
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
        activeRadar={true}
        elevated={true}
        onLogoClick={handleBackHome}
        onSelectSection={handleSelectSection}
        onOpenWorks={handleOpenWorks}
        onOpenRadar={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
        onOpenNavPage={handleOpenNavPage}
        onOpenAi={() => setAiOpen(true)}
        onOpenSearch={() => setCmdOpen(true)}
      />

      <main className="relative z-10 max-w-6xl mx-auto px-4 sm:px-8 pt-24 sm:pt-28 pb-28 scene-dolly-in">
        {/* Top Signal HUD with Subtle Optical Radar Sweep */}
        <section
          onMouseMove={handleGlassMove}
          className="mac-glass blade-card rounded-[30px] p-6 sm:p-10 mb-7 overflow-hidden"
        >
          <span className="blade-edge-sweep" aria-hidden="true" />
          <span className="blade-corner blade-corner-tl" aria-hidden="true" />
          <span className="blade-corner blade-corner-br" aria-hidden="true" />

          {/* Ambient Optical Radar Dial SVG (background right) */}
          <div
            className="pointer-events-none select-none absolute -right-12 -top-12 w-72 h-72 sm:w-96 sm:h-96 opacity-[0.14]"
            aria-hidden="true"
          >
            <svg viewBox="0 0 240 240" className="w-full h-full">
              <defs>
                <radialGradient id="radarBeamGrad" cx="50%" cy="50%" r="50%">
                  <stop offset="0%" stopColor="var(--accent)" stopOpacity="0.6" />
                  <stop offset="100%" stopColor="var(--accent)" stopOpacity="0" />
                </radialGradient>
              </defs>
              <circle cx="120" cy="120" r="108" fill="none" stroke="var(--accent)" strokeWidth="0.7" strokeDasharray="3 5" />
              <circle cx="120" cy="120" r="76" fill="none" stroke="var(--accent)" strokeWidth="0.7" opacity="0.75" />
              <circle cx="120" cy="120" r="44" fill="none" stroke="var(--accent)" strokeWidth="0.7" opacity="0.55" />
              <line x1="120" y1="8" x2="120" y2="232" stroke="var(--accent)" strokeWidth="0.5" opacity="0.5" />
              <line x1="8" y1="120" x2="232" y2="120" stroke="var(--accent)" strokeWidth="0.5" opacity="0.5" />
              <g className="radar-sweep">
                <path
                  d="M120 120 L120 12 A108 108 0 0 1 206 55 Z"
                  fill="url(#radarBeamGrad)"
                />
                <line x1="120" y1="120" x2="120" y2="12" stroke="var(--accent)" strokeWidth="1.2" />
              </g>
              <circle cx="120" cy="120" r="3" fill="var(--accent)" />
            </svg>
          </div>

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

              <div className="flex items-center gap-2.5">
                <span
                  className="inline-flex items-center gap-2 text-[10px] font-mono tracking-[0.16em] uppercase px-3 py-1 rounded-full"
                  style={{
                    border: '1px solid var(--rule-strong)',
                    color: 'var(--tab-ink)',
                    backgroundColor: isDusk ? 'rgba(10,13,20,0.52)' : 'rgba(255,255,255,0.65)'
                  }}
                >
                  <span className="relative flex items-center justify-center w-2 h-2">
                    <span
                      className="radar-pulse-ring absolute inset-0 rounded-full"
                      style={{ backgroundColor: isLiveNotion ? '#22c55e' : 'var(--accent)' }}
                    />
                    <span
                      className="relative w-1.5 h-1.5 rounded-full"
                      style={{
                        backgroundColor: isLiveNotion ? '#22c55e' : 'var(--accent)',
                        boxShadow: `0 0 8px ${isLiveNotion ? '#22c55e' : 'var(--accent)'}`
                      }}
                    />
                  </span>
                  {isLiveNotion ? 'GROK BOT · LIVE' : 'PREVIEW · AWAITING NOTION'}
                </span>
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-[1fr_auto] gap-8 items-end">
              <div>
                <div className="folio mb-3">
                  <ScrambleText
                    text="观澜雷达 · GROK SIGNAL RADAR"
                    scrambleOnMount={true}
                    scrambleOnHover={true}
                    duration={360}
                  />
                </div>
                <h1
                  className="font-print font-black text-3xl sm:text-5xl tracking-[0.06em] leading-[1.22]"
                  style={{ color: 'var(--ink-strong)' }}
                >
                  安全与前沿情报流
                </h1>
                <p
                  className="font-hand text-base sm:text-lg leading-relaxed mt-3.5 max-w-2xl"
                  style={{ color: 'var(--tab-ink)' }}
                >
                  由 Grok Bot 自动巡航 X 安全社区、漏洞预警与学术前沿，提炼核心摘要并沉淀至 Notion 情报库，实时同步展示。
                </p>
              </div>

              {/* 4 Precision HUD Stat Tiles */}
              <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-2 gap-2.5 sm:gap-3 shrink-0">
                <div
                  className="rounded-2xl px-4 py-3 min-w-[116px]"
                  style={{
                    border: '1px solid var(--rule)',
                    backgroundColor: isDusk ? 'rgba(10,13,20,0.48)' : 'rgba(255,255,255,0.6)'
                  }}
                >
                  <div className="text-[10px] font-mono uppercase tracking-[0.14em]" style={{ color: 'var(--muted)' }}>
                    TODAY
                  </div>
                  <div className="font-mono font-bold text-xl sm:text-2xl tabular-nums mt-0.5" style={{ color: 'var(--accent)' }}>
                    <RollingNumber value={`+${stats.todayCount}`} />
                  </div>
                </div>

                <div
                  className="rounded-2xl px-4 py-3 min-w-[116px]"
                  style={{
                    border: '1px solid var(--rule)',
                    backgroundColor: isDusk ? 'rgba(10,13,20,0.48)' : 'rgba(255,255,255,0.6)'
                  }}
                >
                  <div className="text-[10px] font-mono uppercase tracking-[0.14em]" style={{ color: 'var(--muted)' }}>
                    SIGNALS
                  </div>
                  <div className="font-mono font-bold text-xl sm:text-2xl tabular-nums mt-0.5" style={{ color: 'var(--ink-strong)' }}>
                    <RollingNumber value={String(stats.total).padStart(2, '0')} />
                  </div>
                </div>

                <div
                  className="rounded-2xl px-4 py-3 min-w-[116px]"
                  style={{
                    border: '1px solid var(--rule)',
                    backgroundColor: isDusk ? 'rgba(10,13,20,0.48)' : 'rgba(255,255,255,0.6)'
                  }}
                >
                  <div className="text-[10px] font-mono uppercase tracking-[0.14em] flex items-center gap-1" style={{ color: 'var(--muted)' }}>
                    <Flame className="w-2.5 h-2.5" style={{ color: 'var(--accent)' }} />
                    ALERTS
                  </div>
                  <div className="font-mono font-bold text-xl sm:text-2xl tabular-nums mt-0.5" style={{ color: 'var(--ink-strong)' }}>
                    <RollingNumber value={String(stats.incidentCount).padStart(2, '0')} />
                  </div>
                </div>

                <div
                  className="rounded-2xl px-4 py-3 min-w-[116px]"
                  style={{
                    border: '1px solid var(--rule)',
                    backgroundColor: isDusk ? 'rgba(10,13,20,0.48)' : 'rgba(255,255,255,0.6)'
                  }}
                >
                  <div className="text-[10px] font-mono uppercase tracking-[0.14em] flex items-center gap-1" style={{ color: 'var(--muted)' }}>
                    <FileText className="w-2.5 h-2.5" style={{ color: 'var(--accent)' }} />
                    PAPERS
                  </div>
                  <div className="font-mono font-bold text-xl sm:text-2xl tabular-nums mt-0.5" style={{ color: 'var(--ink-strong)' }}>
                    <RollingNumber value={String(stats.paperCount).padStart(2, '0')} />
                  </div>
                </div>
              </div>
            </div>

            {/* Demo Preview Banner (automatically disappears once Notion radar page has real entries) */}
            {!isLiveNotion && (
              <div
                className="mt-6 rounded-2xl px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs"
                style={{
                  border: '1px dashed var(--rule-strong)',
                  backgroundColor: isDusk ? 'rgba(240,156,82,0.08)' : 'rgba(184,59,38,0.05)',
                  color: 'var(--tab-ink)'
                }}
              >
                <span className="inline-flex items-center gap-2">
                  <Radio className="w-3.5 h-3.5 shrink-0" style={{ color: 'var(--accent)' }} />
                  <span>
                    当前展示为<strong>预览样例</strong>。在 Notion 主库新建 <code className="font-mono px-1">type=Page, slug=radar</code> 页面并放入 Inline Database（或配置 <code className="font-mono px-1">NOTION_RADAR_PAGE_ID</code>）后，Grok Bot 写入的数据将自动接管展示。
                  </span>
                </span>
              </div>
            )}
          </div>
        </section>

        {/* Sticky Filter, Priority Toggle & View Switch Bar */}
        <div className="sticky top-20 z-20 mb-8">
          <div
            onMouseMove={handleGlassMove}
            className="mac-glass rounded-2xl px-4 py-3 flex flex-col lg:flex-row lg:items-center justify-between gap-3"
          >
            <div className="relative z-10 flex items-center gap-4 overflow-x-auto no-scrollbar py-0.5">
              {(
                [
                  { id: 'all', name: '全部', count: stats.total },
                  { id: 'incident', name: '热点事件', count: stats.incidentCount },
                  { id: 'x', name: '𝕏 深度帖', count: stats.xCount },
                  { id: 'paper', name: '前沿论文', count: stats.paperCount }
                ] as { id: FilterCategory; name: string; count: number }[]
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setCategoryFilter(tab.id)}
                  data-active={categoryFilter === tab.id}
                  className="nav-tab text-xs py-1 whitespace-nowrap"
                >
                  {tab.name} (<RollingNumber value={tab.count} duration={650} />)
                </button>
              ))}
            </div>

            <div className="relative z-10 flex flex-wrap items-center gap-2.5 shrink-0">
              {/* High Priority Filter */}
              <button
                type="button"
                onClick={() => setHighPriorityOnly((v) => !v)}
                data-cursor="action"
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-[11px] font-mono transition"
                style={{
                  border: `1px solid ${highPriorityOnly ? 'var(--accent)' : 'var(--rule-strong)'}`,
                  backgroundColor: highPriorityOnly
                    ? 'var(--accent)'
                    : isDusk
                      ? 'rgba(10,13,20,0.45)'
                      : 'rgba(255,255,255,0.55)',
                  color: highPriorityOnly ? (isDusk ? '#14110e' : '#ffffff') : 'var(--tab-ink)',
                  fontWeight: highPriorityOnly ? 600 : 400
                }}
              >
                <Star className="w-3 h-3" />
                <span>
                  仅看高优 (<RollingNumber value={stats.highCount} duration={650} />)
                </span>
              </button>

              {/* View Mode Switch: Timeline vs Digest */}
              <div
                className="inline-flex items-center rounded-full p-0.5 text-[11px] font-mono"
                style={{
                  border: '1px solid var(--rule-strong)',
                  backgroundColor: isDusk ? 'rgba(10,13,20,0.45)' : 'rgba(255,255,255,0.55)'
                }}
              >
                <button
                  type="button"
                  onClick={() => setViewMode('timeline')}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full transition"
                  style={{
                    backgroundColor: viewMode === 'timeline' ? 'var(--accent)' : 'transparent',
                    color: viewMode === 'timeline' ? (isDusk ? '#14110e' : '#ffffff') : 'var(--tab-ink)'
                  }}
                >
                  <LayoutList className="w-3 h-3" />
                  <span>时间轴</span>
                </button>
                <button
                  type="button"
                  onClick={() => setViewMode('digest')}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full transition"
                  style={{
                    backgroundColor: viewMode === 'digest' ? 'var(--accent)' : 'transparent',
                    color: viewMode === 'digest' ? (isDusk ? '#14110e' : '#ffffff') : 'var(--tab-ink)'
                  }}
                >
                  <Newspaper className="w-3 h-3" />
                  <span>简报</span>
                </button>
              </div>

              <div className="relative w-full sm:w-44">
                <Search
                  className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                  style={{ color: 'var(--muted)' }}
                />
                <input
                  type="text"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="搜索情报、标签..."
                  className="w-full pl-8 pr-3 py-1.5 rounded-full text-xs bg-transparent focus:outline-none"
                  style={{ border: '1px solid var(--rule-strong)' }}
                />
              </div>
            </div>
          </div>
        </div>

        {/* Feed Body */}
        {filteredSignals.length === 0 ? (
          <div
            className="mac-glass rounded-[28px] py-16 px-6 text-center"
            style={{ color: 'var(--muted)' }}
          >
            <Radio className="w-7 h-7 mx-auto mb-3 opacity-55" style={{ color: 'var(--accent)' }} />
            <p className="text-sm font-print">没有找到匹配的情报条目，试试切换分类或清空搜索词。</p>
            <button
              type="button"
              onClick={() => {
                setCategoryFilter('all')
                setHighPriorityOnly(false)
                setQuery('')
              }}
              className="mt-4 px-4 py-1.5 rounded-full text-xs font-print tracking-wider"
              style={{ border: '1px solid var(--rule-strong)', color: 'var(--accent)' }}
            >
              重置筛选
            </button>
          </div>
        ) : viewMode === 'timeline' ? (
          <div className="space-y-10">
            {groupedByDate.map(([dateKey, items]) => (
              <section key={dateKey}>
                <div className="flex items-center justify-between gap-3 mb-4 px-1">
                  <div className="folio">{formatDayGroupLabel(dateKey)}</div>
                  <span className="text-[11px] font-mono tabular-nums" style={{ color: 'var(--muted)' }}>
                    <RollingNumber value={items.length} duration={650} /> 条信号
                  </span>
                </div>

                <div
                  className="relative pl-5 sm:pl-8 space-y-4"
                  style={{ borderLeft: '1.5px solid var(--rule-strong)' }}
                >
                  {items.map((sig, idx) => {
                    const meta = getCategoryMeta(sig.category, mood)
                    const isHigh = sig.priority === 'high'
                    const isExpanded = !collapsedIds.has(sig.id)
                    const lines = sig.summary
                      .split(/\n+/)
                      .map((l) => l.trim())
                      .filter(Boolean)
                    const hasMore = lines.length > 2 || sig.summary.length > 140 || Boolean(sig.comment)
                    const serial = `SIG-${(sig.date || '0000').replace(/-/g, '').slice(4)}-${String(idx + 1).padStart(2, '0')}`

                    return (
                      <article
                        key={sig.id}
                        onMouseMove={handleGlassMove}
                        className="mac-glass blade-card group relative rounded-[24px] p-5 sm:p-6 transition-transform duration-300 hover:-translate-y-0.5"
                        style={{
                          borderLeft: sig.category === 'incident' ? `3px solid ${meta.accent}` : undefined,
                          textShadow: isDusk ? '0 1px 2px rgba(0,0,0,0.55)' : undefined
                        }}
                      >
                        <span className="blade-edge-sweep" aria-hidden="true" />
                        <span className="blade-corner blade-corner-tl" aria-hidden="true" />
                        <span className="blade-corner blade-corner-br" aria-hidden="true" />

                        {/* Luminous Timeline Node */}
                        <span
                          className="absolute -left-[26px] sm:-left-[38px] top-7 flex items-center justify-center w-3 h-3"
                          aria-hidden="true"
                        >
                          {isHigh && (
                            <span
                              className="radar-pulse-ring absolute inset-0 rounded-full"
                              style={{ backgroundColor: meta.accent }}
                            />
                          )}
                          <span
                            className="relative w-2.5 h-2.5 rounded-full transition-transform duration-300 group-hover:scale-125"
                            style={{
                              backgroundColor: isHigh ? meta.accent : 'var(--ink-strong)',
                              boxShadow: isHigh ? `0 0 10px ${meta.accent}` : '0 0 0 3px var(--rule)'
                            }}
                          />
                        </span>

                        <div className="relative z-10">
                          {/* Top Meta Strip */}
                          <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                            <div className="flex flex-wrap items-center gap-2">
                              <span
                                className="inline-flex items-center gap-1.5 text-[10.5px] font-mono font-semibold px-2.5 py-0.5 rounded-full"
                                style={{
                                  color: meta.accent,
                                  backgroundColor: meta.bg,
                                  border: `1px solid ${meta.border}`
                                }}
                              >
                                {sig.category === 'incident' && <ShieldAlert className="w-3 h-3" />}
                                {sig.category === 'paper' && <BookOpen className="w-3 h-3" />}
                                {sig.category === 'x' && <Sparkles className="w-3 h-3" />}
                                <span>{sig.categoryLabel}</span>
                              </span>

                              {isHigh && (
                                <span
                                  className="inline-flex items-center gap-1 text-[10px] font-mono font-semibold px-2 py-0.5 rounded-full"
                                  style={{
                                    color: isDusk ? '#14110e' : '#ffffff',
                                    backgroundColor: meta.accent
                                  }}
                                >
                                  ★ {sig.priorityLabel}
                                </span>
                              )}

                              <span
                                className="text-[10px] font-mono tracking-[0.12em] opacity-70"
                                style={{ color: 'var(--tab-ink)' }}
                              >
                                <ScrambleText text={serial} scrambleOnHover={true} duration={240} />
                              </span>
                            </div>

                            <div className="flex items-center gap-2 text-[11px] font-mono" style={{ color: 'var(--tab-ink)' }}>
                              {sig.source && (
                                <span
                                  className="px-2 py-0.5 rounded-full"
                                  style={{
                                    border: '1px solid var(--rule)',
                                    backgroundColor: isDusk ? 'rgba(10,13,20,0.45)' : 'rgba(255,255,255,0.55)'
                                  }}
                                >
                                  {sig.source}
                                </span>
                              )}
                              {sig.date && <span className="opacity-75">{sig.date}</span>}
                            </div>
                          </div>

                          {/* Title */}
                          <h2
                            className="font-print font-bold text-lg sm:text-xl leading-snug tracking-[0.02em] group-hover:text-[var(--accent)] transition-colors"
                            style={{ color: 'var(--ink-strong)' }}
                          >
                            {sig.url ? (
                              <a
                                href={sig.url}
                                target="_blank"
                                rel="noreferrer"
                                data-cursor="action"
                                className="hover:underline decoration-1 underline-offset-4"
                              >
                                {sig.title}
                              </a>
                            ) : (
                              sig.title
                            )}
                          </h2>

                          {/* Summary (TL;DR + Expandable Details) */}
                          {sig.summary && (
                            <div
                              className="mt-3 rounded-2xl p-3.5 sm:p-4 text-xs sm:text-sm leading-relaxed"
                              style={{
                                backgroundColor: isDusk ? 'rgba(10,13,20,0.42)' : 'rgba(255,255,255,0.52)',
                                border: '1px solid var(--rule)',
                                color: 'var(--ink)'
                              }}
                            >
                              {isExpanded ? (
                                <div className="space-y-2 stagger-1">
                                  {lines.map((line, li) => (
                                    <p key={li}>{line}</p>
                                  ))}
                                </div>
                              ) : (
                                <p className="line-clamp-3">{sig.summary}</p>
                              )}

                              {isExpanded && sig.comment && (
                                <div
                                  className="mt-3 pt-3 text-xs leading-relaxed flex items-start gap-2"
                                  style={{
                                    borderTop: '1px dashed var(--rule-strong)',
                                    color: 'var(--tab-ink)'
                                  }}
                                >
                                  <Sparkles className="w-3.5 h-3.5 shrink-0 mt-0.5" style={{ color: 'var(--accent)' }} />
                                  <span>
                                    <strong style={{ color: 'var(--accent)' }}>Grok 简评：</strong>
                                    {sig.comment}
                                  </span>
                                </div>
                              )}
                            </div>
                          )}

                          {/* Bottom Row: Tags + Action Buttons */}
                          <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
                            <div className="flex flex-wrap gap-1.5">
                              {sig.tags.slice(0, 5).map((tag) => (
                                <button
                                  key={tag}
                                  type="button"
                                  onClick={() => setQuery(tag)}
                                  className="tag-chip tag-chip-interactive text-[11px] px-2.5 py-0.5 rounded-full"
                                >
                                  <span className="tag-hash">#</span>
                                  <span>{tag}</span>
                                </button>
                              ))}
                            </div>

                            <div className="flex items-center gap-2 shrink-0">
                              {hasMore && (
                                <button
                                  type="button"
                                  onClick={() => toggleExpand(sig.id)}
                                  data-cursor="action"
                                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full text-[11px] font-print font-semibold tracking-wider transition hover:border-[var(--accent)]"
                                  style={{
                                    border: '1px solid var(--rule-strong)',
                                    color: 'var(--tab-ink)'
                                  }}
                                >
                                  <span>{isExpanded ? '收起' : 'AI 速读'}</span>
                                  {isExpanded ? (
                                    <ChevronUp className="w-3.5 h-3.5" />
                                  ) : (
                                    <ChevronDown className="w-3.5 h-3.5" />
                                  )}
                                </button>
                              )}

                              <button
                                type="button"
                                onClick={() => handleCopySignal(sig)}
                                data-cursor="action"
                                title="复制摘要与链接"
                                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-full text-[11px] font-mono transition hover:text-[var(--accent)]"
                                style={{
                                  border: '1px solid var(--rule-strong)',
                                  color: copiedId === sig.id ? 'var(--accent)' : 'var(--muted)'
                                }}
                              >
                                {copiedId === sig.id ? (
                                  <>
                                    <Check className="w-3 h-3" />
                                    <span>已复制</span>
                                  </>
                                ) : (
                                  <Copy className="w-3 h-3" />
                                )}
                              </button>

                              {sig.url && (
                                <Magnetic strength={0.18} maxOffset={4}>
                                  <a
                                    href={sig.url}
                                    target="_blank"
                                    rel="noreferrer"
                                    data-cursor="action"
                                    className="inline-flex items-center gap-1 px-3.5 py-1.5 rounded-full text-[11px] font-print font-semibold tracking-wider transition hover:opacity-90"
                                    style={{
                                      backgroundColor: 'var(--accent)',
                                      color: isDusk ? '#14110e' : '#ffffff'
                                    }}
                                  >
                                    <span>直达原文</span>
                                    <ArrowUpRight className="w-3.5 h-3.5" />
                                  </a>
                                </Magnetic>
                              )}
                            </div>
                          </div>
                        </div>
                      </article>
                    )
                  })}
                </div>
              </section>
            ))}
          </div>
        ) : (
          /* Daily Digest Compact Briefing View */
          <div className="space-y-6">
            {groupedByDate.map(([dateKey, items]) => (
              <section
                key={dateKey}
                onMouseMove={handleGlassMove}
                className="mac-glass rounded-[28px] p-6 sm:p-8"
              >
                <div className="relative z-10">
                  <div
                    className="flex items-center justify-between gap-3 pb-4 mb-5"
                    style={{ borderBottom: '1px solid var(--rule)' }}
                  >
                    <div className="folio">{formatDayGroupLabel(dateKey)}</div>
                    <span className="text-[11px] font-mono" style={{ color: 'var(--muted)' }}>
                      共 <RollingNumber value={items.length} duration={650} /> 条简报
                    </span>
                  </div>

                  <div className="divide-y divide-current/10">
                    {items.map((sig) => {
                      const meta = getCategoryMeta(sig.category, mood)
                      return (
                        <div key={sig.id} className="py-4 first:pt-0 last:pb-0 flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                          <div className="min-w-0 flex-1">
                            <div className="flex flex-wrap items-center gap-2 mb-1.5">
                              <span
                                className="text-[10px] font-mono font-semibold px-2 py-0.5 rounded-full"
                                style={{
                                  color: meta.accent,
                                  backgroundColor: meta.bg,
                                  border: `1px solid ${meta.border}`
                                }}
                              >
                                {sig.categoryLabel}
                              </span>
                              {sig.priority === 'high' && (
                                <span className="text-[10px] font-mono font-semibold" style={{ color: meta.accent }}>
                                  ★ {sig.priorityLabel}
                                </span>
                              )}
                              {sig.source && (
                                <span className="text-[11px] font-mono opacity-70" style={{ color: 'var(--tab-ink)' }}>
                                  {sig.source}
                                </span>
                              )}
                            </div>

                            <h3
                              className="font-print font-bold text-base leading-snug"
                              style={{ color: 'var(--ink-strong)' }}
                            >
                              {sig.title}
                            </h3>

                            {sig.summary && (
                              <p
                                className="mt-1.5 text-xs sm:text-[13px] leading-relaxed line-clamp-2"
                                style={{ color: 'var(--tab-ink)' }}
                              >
                                {sig.summary}
                              </p>
                            )}
                          </div>

                          {sig.url && (
                            <a
                              href={sig.url}
                              target="_blank"
                              rel="noreferrer"
                              data-cursor="action"
                              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full text-[11px] font-mono shrink-0 self-start transition hover:border-[var(--accent)] hover:text-[var(--accent)]"
                              style={{ border: '1px solid var(--rule-strong)', color: 'var(--ink-strong)' }}
                            >
                              <span>原文</span>
                              <ArrowUpRight className="w-3 h-3" />
                            </a>
                          )}
                        </div>
                      )
                    })}
                  </div>
                </div>
              </section>
            ))}
          </div>
        )}

        {/* Footer */}
        <footer
          className="mt-16 pt-6 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs"
          style={{
            borderTop: '1px solid var(--rule)',
            color: 'var(--muted)'
          }}
        >
          <span className="font-print tracking-[0.16em]">
            © {siteCfg.since || '2023'} 剑仙 · 观澜雷达 · 最近校准 {fetchedAt.slice(11, 19)} UTC
          </span>
          <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-2 font-mono">
            <button type="button" onClick={handleBackHome} className="hover:underline">
              返回首页
            </button>
            <button type="button" onClick={handleOpenWorks} className="hover:underline">
              开源作品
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
