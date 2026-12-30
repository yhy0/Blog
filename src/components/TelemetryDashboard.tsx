'use client'

import { useEffect, useMemo, useRef, useState, type MouseEvent } from 'react'
import {
  Activity,
  ArrowLeft,
  ArrowUpRight,
  Command,
  Globe,
  Laptop,
  Monitor,
  RefreshCw,
  Rss,
  Smartphone,
  Sparkles,
  Terminal,
  TrendingUp,
  X
} from 'lucide-react'
import CinemaWorld, { type WorldMood } from './CinemaWorld'
import KineticMatrix from './KineticMatrix'
import PrecisionCursor from './PrecisionCursor'
import SiteHeader, { type NavSection } from './SiteHeader'
import AiOracleModal from './AiOracleModal'
import ScrambleText from './ScrambleText'
import RollingNumber from './RollingNumber'
import { useRouteTransition } from './RouteTransitionProvider'
import type { NavPage, SiteData } from '@/lib/notion'
import type { CreatorStats } from '@/lib/creatorStats'
import type { TelemetryRegionItem, TelemetrySnapshot } from '@/lib/telemetry'

interface TelemetryDashboardProps {
  siteData: SiteData
  initialTelemetry: TelemetrySnapshot
  creatorStats: CreatorStats
}

// ============================================================
// Natural Earth dotted world map
// Pre-baked from Natural Earth 1:50m land polygons (public domain).
// 120x54 equirectangular grid, row-major hex bitmask.
// Each hex digit stores 4 columns, most-significant bit on the left.
// Cell centers use the same lon/lat window as projectLonLat, so
// region pins stay geographically aligned with the coastline dots.
// Antarctica below -56° is omitted, matching the previous map window.
// ============================================================
const MAP_DOT_COLS = 120
const MAP_DOT_ROWS = 54
const MAP_DOT_HEX: string[] = [
  '00003dff8ffff00020000006000000',
  '0000611080fffc00000210ff402400',
  '00005f47c0fff00000043ffffe3401',
  '0ff5efaa387fe000fc11bfffffffff',
  '8ffffffe7c7f0000ffbfefffffffff',
  '47fffffb38380c01defffffffffffe',
  '1ffffff1e0380007bfffffffffffdc',
  '2e0fffe074000007bffffffffffb40',
  '0107fff87c000043ffffffffffc0c0',
  '3003fffeff0000a33fffffffff8080',
  '0002ffff7f0000f7fffffffffff081',
  '0000fffff500001ffffffffffff000',
  '00007ffffe00003ffff7ffffffd000',
  '00007ffff000001efaefffffff9000',
  '00007fffe00000f33867fffffe0000',
  '00007fffc00000ea3ff7ffffe82000',
  '00003fff800000e32ff7fffffa2000',
  '00003fff8000007e13fffffff08000',
  '00000fff000000ff21fffffff10000',
  '00000fe9000000ffffeffffff00000',
  '000003c1000001fffff7fffff00000',
  '000005c0000003fffef83fffe80000',
  '000001c0800007fffffe3fff800000',
  '020000ec200003ffff7e0f1e800000',
  '00000078480003ffff7c0e1e080000',
  '0000000e020007ffffb00c0f000000',
  '00000002000003ffffc0040b0c0000',
  '000000003e0001fffff004081c0000',
  '000000007e0001fffff00200040000',
  '000000007fc000a7ffe00014200000',
  '000000007fc00003ffe00008600000',
  '00000008ffe00003ffc00006e30000',
  '00000000fff80001ff800007d6e000',
  '00000000fffe0001ff00000208b300',
  '00000000fffe0000ff000000f87800',
  '000000007ffe0000ff800000140440',
  '000000007ffc0000ff800000019000',
  '000000003ffc0001ff900000039010',
  '008000001ffc0001ff3000000fd801',
  '000000001ffc0000fe3000001ff800',
  '000000001ff80000fe2000003ffc10',
  '000000001fe00000fe2000003ffe00',
  '000000001fe00000fc0000003ffe00',
  '000000001fc000007c0000003ffe00',
  '000000001f800000780000003cfe00',
  '000000001f00000000000000207c00',
  '000000003f00000000000000003c02',
  '000000003c00000000000000000002',
  '000000003800000000000000000804',
  '000000003800000000000000000008',
  '000000003800000000000000000000',
  '000000007000000000002000000000',
  '000000003300000000000000000000',
  '000000003c02000000000000000000'
]

function projectLonLat(lon: number, lat: number): { x: number; y: number } {
  // Map lon [-175..180] -> [20..780], lat [78..-56] -> [18..362]
  const x = 20 + ((lon + 175) / 355) * 760
  const y = 18 + ((78 - lat) / 134) * 344
  return { x, y }
}

const WORLD_MAP_DOTS: { x: number; y: number }[] = (() => {
  const dots: { x: number; y: number }[] = []
  const dlon = 355 / MAP_DOT_COLS
  const dlat = 134 / MAP_DOT_ROWS
  for (let row = 0; row < MAP_DOT_ROWS; row++) {
    const hex = MAP_DOT_HEX[row]
    const lat = 78 - (row + 0.5) * dlat
    for (let col = 0; col < MAP_DOT_COLS; col++) {
      const nibble = parseInt(hex[col >> 2], 16)
      if (((nibble >> (3 - (col & 3))) & 1) === 1) {
        const lon = -175 + (col + 0.5) * dlon
        dots.push(projectLonLat(lon, lat))
      }
    }
  }
  return dots
})()

function renderOsIcon(name: string) {
  const s = name.toLowerCase()
  if (s.includes('ios') || s.includes('android') || s.includes('mobile')) {
    return <Smartphone className="w-3.5 h-3.5 shrink-0" />
  }
  if (s.includes('linux')) {
    return <Terminal className="w-3.5 h-3.5 shrink-0" />
  }
  if (s.includes('mac')) {
    return <Laptop className="w-3.5 h-3.5 shrink-0" />
  }
  return <Monitor className="w-3.5 h-3.5 shrink-0" />
}

function formatCompact(n: number): string {
  if (!Number.isFinite(n) || n <= 0) return '0'
  if (n >= 10000) return `${(n / 10000).toFixed(1)}w`
  if (n >= 1000) return `${(n / 1000).toFixed(1)}k`
  return n.toLocaleString('en-US')
}

export default function TelemetryDashboard({
  siteData,
  initialTelemetry,
  creatorStats
}: TelemetryDashboardProps) {
  const { navigate } = useRouteTransition()
  const progressRef = useRef(0.32)

  const [mood, setMood] = useState<WorldMood>('dusk')
  const [telemetry, setTelemetry] = useState<TelemetrySnapshot>(initialTelemetry)
  const [refreshing, setRefreshing] = useState(false)
  const [clientTab, setClientTab] = useState<'os' | 'browser'>('os')
  const [hoveredRegion, setHoveredRegion] = useState<TelemetryRegionItem | null>(null)
  const [hoveredTrendIdx, setHoveredTrendIdx] = useState<number | null>(null)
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
      progressRef.current = 0.24 + p * 0.56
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

  const refreshingRef = useRef(false)

  const refreshTelemetry = async (force = false) => {
    if (refreshingRef.current) return
    refreshingRef.current = true
    setRefreshing(true)
    try {
      const url = force ? '/api/telemetry?refresh=1' : '/api/telemetry'
      const res = await fetch(url, { cache: 'no-store' })
      if (res.ok) {
        const json = (await res.json()) as TelemetrySnapshot
        if (json?.fetchedAt) setTelemetry(json)
      }
    } catch {
      // ignore transient network errors
    } finally {
      refreshingRef.current = false
      setRefreshing(false)
    }
  }

  // Auto-load live telemetry immediately on mount + poll every 60s
  useEffect(() => {
    refreshTelemetry(!initialTelemetry.ok)
    const timer = window.setInterval(() => {
      refreshTelemetry(false)
    }, 60_000)
    return () => window.clearInterval(timer)
  }, [])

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

  const handleGlassMove = (e: MouseEvent<HTMLElement>) => {
    const rect = e.currentTarget.getBoundingClientRect()
    e.currentTarget.style.setProperty('--gx', `${e.clientX - rect.left}px`)
    e.currentTarget.style.setProperty('--gy', `${e.clientY - rect.top}px`)
  }

  const isDusk = mood === 'dusk'

  // Prepare SVG smooth area chart from dailyTrend
  const chartData = useMemo(() => {
    const points = telemetry.dailyTrend.slice(-14)
    if (points.length < 2) return null
    const maxVal = Math.max(...points.map((p) => p.pageViews || p.visits), 4)
    const width = 460
    const height = 210
    const padL = 36
    const padR = 16
    const padT = 18
    const padB = 30
    const innerW = width - padL - padR
    const innerH = height - padT - padB

    const coords = points.map((pt, i) => {
      const val = pt.pageViews || pt.visits
      const x = padL + (i / (points.length - 1)) * innerW
      const y = padT + innerH - (val / maxVal) * innerH
      return {
        x,
        y,
        val,
        pageViews: pt.pageViews,
        visits: pt.visits,
        label: pt.label,
        date: pt.date
      }
    })

    // Catmull-Rom / quadratic smooth path
    let lineD = `M ${coords[0].x.toFixed(1)} ${coords[0].y.toFixed(1)}`
    for (let i = 1; i < coords.length; i++) {
      const prev = coords[i - 1]
      const cur = coords[i]
      const cx = ((prev.x + cur.x) / 2).toFixed(1)
      lineD += ` C ${cx} ${prev.y.toFixed(1)}, ${cx} ${cur.y.toFixed(1)}, ${cur.x.toFixed(1)} ${cur.y.toFixed(1)}`
    }
    const baseY = padT + innerH
    const areaD = `${lineD} L ${coords[coords.length - 1].x.toFixed(1)} ${baseY} L ${coords[0].x.toFixed(1)} ${baseY} Z`

    const yTicks = [0, 0.25, 0.5, 0.75, 1].map((ratio) => ({
      y: padT + innerH - ratio * innerH,
      label: formatCompact(Math.round(maxVal * ratio))
    }))

    const xLabels = [
      coords[0],
      coords[Math.floor(coords.length / 2)],
      coords[coords.length - 1]
    ]

    let peakIdx = 0
    for (let i = 1; i < coords.length; i++) {
      if (coords[i].val > coords[peakIdx].val) peakIdx = i
    }

    return { width, height, padL, padT, innerW, baseY, coords, lineD, areaD, yTicks, xLabels, maxVal, peakIdx }
  }, [telemetry.dailyTrend])

  const topRegions = telemetry.regions.slice(0, 6)
  const maxRegionCount = Math.max(topRegions[0]?.count || 1, 1)
  const totalRegionCount = useMemo(
    () => telemetry.regions.reduce((sum, r) => sum + r.count, 0) || 1,
    [telemetry.regions]
  )

  const clientItems = clientTab === 'os' ? telemetry.operatingSystems : telemetry.browsers
  const maxClientCount = Math.max(clientItems[0]?.count || 1, 1)

  const sourceLabel =
    telemetry.sources.ga4 && telemetry.sources.cloudflare
      ? 'GA4 + CLOUDFLARE · LIVE'
      : telemetry.sources.ga4
        ? 'GOOGLE ANALYTICS 4 · LIVE'
        : telemetry.sources.cloudflare
          ? 'CLOUDFLARE EDGE · LIVE'
          : refreshing
            ? 'LOADING TELEMETRY...'
            : 'AWAITING TELEMETRY DATA'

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
        elevated={true}
        onLogoClick={handleBackHome}
        onSelectSection={handleSelectSection}
        onOpenWorks={handleOpenWorks}
        onOpenRadar={handleOpenRadar}
        onOpenNavPage={handleOpenNavPage}
        onOpenAi={() => setAiOpen(true)}
        onOpenSearch={() => setCmdOpen(true)}
      />

      <main className="relative z-10 max-w-6xl mx-auto px-4 sm:px-8 pt-24 sm:pt-28 pb-28 scene-dolly-in">
        {/* Top Header Strip */}
        <div className="flex flex-wrap items-center justify-between gap-3 mb-5 px-1">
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
                  style={{ backgroundColor: telemetry.ok ? '#22c55e' : 'var(--accent)' }}
                />
                <span
                  className="relative w-1.5 h-1.5 rounded-full"
                  style={{
                    backgroundColor: telemetry.ok ? '#22c55e' : 'var(--accent)',
                    boxShadow: `0 0 8px ${telemetry.ok ? '#22c55e' : 'var(--accent)'}`
                  }}
                />
              </span>
              {sourceLabel}
            </span>

            <button
              type="button"
              onClick={() => refreshTelemetry(true)}
              disabled={refreshing}
              data-cursor="action"
              title="立即刷新遥测数据"
              className="inline-flex items-center gap-1.5 text-[11px] font-mono px-3 py-1 rounded-full transition hover:border-[var(--accent)]"
              style={{
                border: '1px solid var(--rule-strong)',
                color: 'var(--tab-ink)'
              }}
            >
              <RefreshCw className={`w-3 h-3 ${refreshing ? 'animate-spin' : ''}`} />
              <span>刷新</span>
            </button>
          </div>
        </div>

        {/* Upper 2-Column Showcase: Traffic Trend (5 cols) + Global Realtime Map (7 cols) */}
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-5 mb-5">
          {/* Left (5 cols): 14-Day Traffic Curve */}
          <div
            onMouseMove={handleGlassMove}
            className="mac-glass blade-card lg:col-span-5 rounded-[26px] p-5 sm:p-6 flex flex-col justify-between"
          >
            <span className="blade-edge-sweep" aria-hidden="true" />
            <span className="blade-corner blade-corner-tl" aria-hidden="true" />
            <span className="blade-corner blade-corner-br" aria-hidden="true" />

            <div className="relative z-10">
              <div className="flex items-start justify-between gap-3 mb-5">
                <div>
                  <h1
                    className="font-print font-bold text-lg sm:text-xl tracking-[0.04em]"
                    style={{ color: 'var(--ink-strong)' }}
                  >
                    全站访问走势
                  </h1>
                  <p className="text-xs font-mono mt-1" style={{ color: 'var(--muted)' }}>
                    {siteCfg.link ? siteCfg.link.replace(/^https?:\/\//, '') : 'fireline.fun'} · 近 {telemetry.days} 天聚合
                  </p>
                </div>

                <span
                  className="inline-flex items-center gap-1.5 text-xs font-mono font-semibold px-3 py-1 rounded-full shrink-0"
                  style={{
                    color: 'var(--accent)',
                    backgroundColor: isDusk ? 'rgba(240,156,82,0.14)' : 'rgba(184,59,38,0.08)',
                    border: '1px solid var(--rule-strong)'
                  }}
                >
                  <TrendingUp className="w-3.5 h-3.5" />
                  <RollingNumber value={formatCompact(telemetry.totalPageViews)} duration={820} />
                </span>
              </div>

              {/* Glowing Smooth Area Chart */}
              <div
                className="relative w-full"
                onMouseLeave={() => setHoveredTrendIdx(null)}
              >
                {chartData ? (
                  <>
                    <svg
                      viewBox={`0 0 ${chartData.width} ${chartData.height}`}
                      className="w-full h-52 overflow-visible select-none"
                      role="img"
                      aria-label="近 14 天全站访问量走势图"
                    >
                      <defs>
                        <linearGradient id="telemetryAreaGrad" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="0%" stopColor="var(--accent)" stopOpacity="0.34" />
                          <stop offset="100%" stopColor="var(--accent)" stopOpacity="0.01" />
                        </linearGradient>
                      </defs>

                      {/* Horizontal Grid Lines + Y Labels */}
                      {chartData.yTicks.map((t, idx) => (
                        <g key={idx}>
                          <line
                            x1={chartData.padL}
                            y1={t.y}
                            x2={chartData.width - 16}
                            y2={t.y}
                            stroke="var(--rule)"
                            strokeOpacity="0.55"
                            strokeWidth="1"
                          />
                          <text
                            x={chartData.padL - 8}
                            y={t.y + 3}
                            textAnchor="end"
                            fontSize="10"
                            fill="var(--muted)"
                            className="font-mono"
                          >
                            {t.label}
                          </text>
                        </g>
                      ))}

                      {/* Area + Curve */}
                      <path d={chartData.areaD} fill="url(#telemetryAreaGrad)" />
                      <path
                        d={chartData.lineD}
                        fill="none"
                        stroke="var(--accent)"
                        strokeWidth="2.4"
                        strokeLinecap="round"
                      />

                      {/* Active Vertical Crosshair Guide */}
                      {hoveredTrendIdx !== null && chartData.coords[hoveredTrendIdx] && (
                        <line
                          x1={chartData.coords[hoveredTrendIdx].x}
                          y1={chartData.padT}
                          x2={chartData.coords[hoveredTrendIdx].x}
                          y2={chartData.baseY}
                          stroke="var(--accent)"
                          strokeOpacity="0.48"
                          strokeDasharray="3 4"
                          strokeWidth="1.2"
                        />
                      )}

                      {/* Interactive Data Points + Outlier Peak Highlight + Full-Column Hover Targets */}
                      {chartData.coords.map((pt, idx) => {
                        const isActive = hoveredTrendIdx === idx
                        const isPeak = idx === chartData.peakIdx && pt.val > 0
                        const isEdge =
                          idx === 0 ||
                          idx === chartData.coords.length - 1 ||
                          idx === Math.floor(chartData.coords.length / 2)
                        const prevX = idx > 0 ? (chartData.coords[idx - 1].x + pt.x) / 2 : chartData.padL - 8
                        const nextX =
                          idx < chartData.coords.length - 1
                            ? (pt.x + chartData.coords[idx + 1].x) / 2
                            : chartData.width - 8

                        return (
                          <g key={pt.date}>
                            {(isActive || (isPeak && hoveredTrendIdx === null)) && (
                              <circle
                                cx={pt.x}
                                cy={pt.y}
                                r={isActive ? 9 : 7.5}
                                fill="var(--accent)"
                                opacity={isActive ? 0.24 : 0.16}
                                className="pointer-events-none"
                              />
                            )}
                            <circle
                              cx={pt.x}
                              cy={pt.y}
                              r={isActive ? 4.8 : isPeak ? 4 : isEdge ? 3.2 : 2.2}
                              fill={isActive || isPeak ? 'var(--accent)' : isDusk ? '#0c0d10' : '#ffffff'}
                              stroke={isActive || isPeak ? (isDusk ? '#0c0d10' : '#ffffff') : 'var(--accent)'}
                              strokeWidth={isActive ? 2 : 1.8}
                              opacity={isActive || isPeak || isEdge || hoveredTrendIdx !== null ? 1 : 0.72}
                              className="pointer-events-none transition-all duration-150"
                            />
                            {isPeak && hoveredTrendIdx === null && (
                              <text
                                x={Math.min(Math.max(pt.x, chartData.padL + 18), chartData.width - 24)}
                                y={Math.max(pt.y - 11, 11)}
                                textAnchor="middle"
                                fontSize="9.5"
                                fontWeight="600"
                                fill="var(--accent)"
                                className="font-mono pointer-events-none"
                              >
                                PEAK {formatCompact(pt.val)}
                              </text>
                            )}
                            <rect
                              x={prevX}
                              y={chartData.padT - 8}
                              width={Math.max(nextX - prevX, 14)}
                              height={chartData.baseY - chartData.padT + 16}
                              fill="transparent"
                              className="cursor-crosshair"
                              onMouseEnter={() => setHoveredTrendIdx(idx)}
                              onClick={() => setHoveredTrendIdx(idx)}
                            />
                          </g>
                        )
                      })}

                      {/* X Axis Labels */}
                      {chartData.xLabels.map((pt, idx) => (
                        <text
                          key={pt.date}
                          x={pt.x}
                          y={chartData.height - 6}
                          textAnchor={idx === 0 ? 'start' : idx === 2 ? 'end' : 'middle'}
                          fontSize="10"
                          fill="var(--muted)"
                          className="font-mono"
                        >
                          {pt.label}
                        </text>
                      ))}
                    </svg>

                    {/* Floating Hover Tooltip */}
                    {hoveredTrendIdx !== null && chartData.coords[hoveredTrendIdx] && (() => {
                      const pt = chartData.coords[hoveredTrendIdx]
                      const leftPct = Math.min(Math.max((pt.x / chartData.width) * 100, 14), 86)
                      const topPct = Math.max((pt.y / chartData.height) * 100 - 8, 6)
                      return (
                        <div
                          className="pointer-events-none absolute z-20 -translate-x-1/2 -translate-y-full rounded-xl px-3 py-2 text-[11px] font-mono backdrop-blur-md shadow-lg transition-all duration-150 whitespace-nowrap"
                          style={{
                            left: `${leftPct}%`,
                            top: `${topPct}%`,
                            backgroundColor: isDusk ? 'rgba(12,14,20,0.92)' : 'rgba(255,255,255,0.95)',
                            border: '1px solid var(--rule-strong)',
                            color: 'var(--ink-strong)'
                          }}
                        >
                          <div className="text-[10px] mb-0.5" style={{ color: 'var(--muted)' }}>
                            {pt.date}
                          </div>
                          <div className="flex items-center gap-2.5">
                            <span>
                              PV{' '}
                              <strong style={{ color: 'var(--accent)' }}>
                                {pt.pageViews.toLocaleString('en-US')}
                              </strong>
                            </span>
                            {pt.visits > 0 && (
                              <span>
                                UV{' '}
                                <strong style={{ color: 'var(--ink-strong)' }}>
                                  {pt.visits.toLocaleString('en-US')}
                                </strong>
                              </span>
                            )}
                          </div>
                        </div>
                      )
                    })()}
                  </>
                ) : (
                  <div
                    className="h-52 rounded-2xl flex flex-col items-center justify-center text-xs font-mono text-center px-4"
                    style={{
                      border: '1px dashed var(--rule-strong)',
                      color: 'var(--muted)'
                    }}
                  >
                    <Activity className={`w-5 h-5 mb-2 opacity-60 ${refreshing ? 'animate-pulse' : ''}`} style={{ color: 'var(--accent)' }} />
                    {refreshing
                      ? '正在自动拉取全网遥测数据...'
                      : '暂无趋势曲线数据（部署至 Vercel 并配置 GA4 / Cloudflare 凭据后自动绘制）'}
                  </div>
                )}
              </div>
            </div>

            <div
              className="relative z-10 mt-5 pt-3.5 flex items-center justify-between text-xs font-mono"
              style={{ borderTop: '1px solid var(--rule)', color: 'var(--muted)' }}
            >
              <span>
                近 {telemetry.days} 天访客 ·{' '}
                <strong style={{ color: 'var(--ink-strong)' }}>
                  <RollingNumber value={formatCompact(telemetry.totalVisits)} duration={760} />
                </strong>
              </span>
              <span>
                GitHub Stars ·{' '}
                <strong style={{ color: 'var(--accent)' }}>
                  <RollingNumber value={formatCompact(creatorStats.github.totalStars)} duration={760} />
                </strong>
              </span>
            </div>
          </div>

          {/* Right (7 cols): Global Realtime Visitors Dotted Map */}
          <div
            onMouseMove={handleGlassMove}
            className="mac-glass blade-card lg:col-span-7 rounded-[26px] p-5 sm:p-6 flex flex-col justify-between"
          >
            <span className="blade-edge-sweep" aria-hidden="true" />
            <span className="blade-corner blade-corner-tl" aria-hidden="true" />
            <span className="blade-corner blade-corner-br" aria-hidden="true" />

            <div className="relative z-10">
              <div className="flex flex-wrap items-start justify-between gap-3 mb-4">
                <div>
                  <h2
                    className="font-print font-bold text-lg sm:text-xl tracking-[0.04em]"
                    style={{ color: 'var(--ink-strong)' }}
                  >
                    全球实时访问
                  </h2>
                  <p className="text-xs font-mono mt-1" style={{ color: 'var(--muted)' }}>
                    按边缘地区与 GA4 汇总，不记录原始 IP 地址
                  </p>
                </div>

                <div className="flex items-center gap-4 text-[11px] font-mono" style={{ color: 'var(--tab-ink)' }}>
                  <span className="inline-flex items-center gap-1.5">
                    <span className="w-2 h-2 rounded-full" style={{ backgroundColor: 'var(--accent)' }} />
                    地区热度
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <span className="w-2 h-2 rounded-full bg-emerald-400" style={{ boxShadow: '0 0 8px #34d399' }} />
                    实时脉冲
                  </span>
                </div>
              </div>

              {/* Dotted World Map Viewport */}
              <div
                className="relative rounded-2xl overflow-hidden px-2 py-3"
                style={{
                  border: '1px solid var(--rule)',
                  backgroundColor: isDusk ? 'rgba(8, 10, 15, 0.56)' : 'rgba(255, 255, 255, 0.52)'
                }}
              >
                <svg
                  viewBox="0 0 800 380"
                  className="w-full h-52 sm:h-60 select-none"
                  role="img"
                  aria-label="全球访问热度点阵地图"
                >
                  {/* Subtle lat/lon reticle lines */}
                  {[95, 190, 285].map((y) => (
                    <line
                      key={`lat-${y}`}
                      x1="16"
                      y1={y}
                      x2="784"
                      y2={y}
                      stroke="var(--rule)"
                      strokeDasharray="2 6"
                      strokeWidth="0.7"
                    />
                  ))}
                  {[200, 400, 600].map((x) => (
                    <line
                      key={`lon-${x}`}
                      x1={x}
                      y1="16"
                      x2={x}
                      y2="364"
                      stroke="var(--rule)"
                      strokeDasharray="2 6"
                      strokeWidth="0.7"
                    />
                  ))}

                  {/* Continent Dot Matrix */}
                  <g fill="var(--ink)" opacity={isDusk ? 0.2 : 0.16}>
                    {WORLD_MAP_DOTS.map((d, i) => (
                      <circle key={i} cx={d.x} cy={d.y} r="1.28" />
                    ))}
                  </g>

                  {/* Country Heat & Realtime Pulse Nodes */}
                  {telemetry.regions.slice(0, 20).map((reg) => {
                    const { x, y } = projectLonLat(reg.lon, reg.lat)
                    const weight = Math.max(0.25, Math.min(1, reg.count / maxRegionCount))
                    const r = 3.2 + weight * 3.2
                    const isRt = Boolean(reg.realtime)

                    return (
                      <g
                        key={reg.code}
                        transform={`translate(${x.toFixed(1)}, ${y.toFixed(1)})`}
                        className="cursor-pointer"
                        onMouseEnter={() => setHoveredRegion(reg)}
                        onMouseLeave={() => setHoveredRegion((cur) => (cur?.code === reg.code ? null : cur))}
                      >
                        {/* Outer aura */}
                        <circle
                          r={r * 2.4}
                          fill={isRt ? '#34d399' : 'var(--accent)'}
                          opacity={isRt ? 0.18 : 0.16}
                        />
                        {isRt && (
                          <circle
                            r={r * 1.9}
                            fill="none"
                            stroke="#34d399"
                            strokeWidth="1.2"
                            className="radar-pulse-ring"
                          />
                        )}
                        <circle
                          r={r}
                          fill={isRt ? '#34d399' : 'var(--accent)'}
                          stroke={isDusk ? '#0c0d10' : '#ffffff'}
                          strokeWidth="1.2"
                        />
                      </g>
                    )
                  })}
                </svg>

                {/* Hover Tooltip */}
                {hoveredRegion && (
                  <div
                    className="pointer-events-none absolute top-3 left-3 rounded-xl px-3 py-2 text-xs font-mono backdrop-blur-md shadow-lg"
                    style={{
                      backgroundColor: isDusk ? 'rgba(12,14,20,0.88)' : 'rgba(255,255,255,0.92)',
                      border: '1px solid var(--rule-strong)',
                      color: 'var(--ink-strong)'
                    }}
                  >
                    <div className="flex items-center gap-1.5 font-semibold">
                      <span>{hoveredRegion.flag}</span>
                      <span>{hoveredRegion.name}</span>
                      {hoveredRegion.realtime && (
                        <span className="text-[10px] text-emerald-400">· LIVE</span>
                      )}
                    </div>
                    <div className="text-[11px] mt-0.5" style={{ color: 'var(--muted)' }}>
                      {hoveredRegion.count.toLocaleString('en-US')} 访客 ·{' '}
                      {Math.round((hoveredRegion.count / totalRegionCount) * 100)}%
                    </div>
                  </div>
                )}
              </div>
            </div>

            <div
              className="relative z-10 mt-5 pt-3.5 flex items-center justify-between text-xs font-mono"
              style={{ borderTop: '1px solid var(--rule)', color: 'var(--muted)' }}
            >
              <span>
                覆盖国家与地区 ·{' '}
                <strong style={{ color: 'var(--ink-strong)' }}>
                  <RollingNumber value={telemetry.countryCount} duration={760} />
                </strong>
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
                当前在线{' '}
                <strong style={{ color: 'var(--ink-strong)' }}>
                  <RollingNumber value={telemetry.onlineNow} duration={720} />
                </strong>{' '}
                人
              </span>
            </div>
          </div>
        </section>

        {/* Lower 3-Column Breakdown Grid: Top Regions + OS/Browser + Realtime Events */}
        <section className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {/* Card 1: Top Visiting Regions */}
          <div
            onMouseMove={handleGlassMove}
            className="mac-glass blade-card rounded-[24px] p-5 sm:p-6 flex flex-col justify-between"
          >
            <span className="blade-edge-sweep" aria-hidden="true" />
            <div className="relative z-10">
              <div className="flex items-center justify-between mb-5">
                <h3
                  className="font-print font-bold text-sm tracking-[0.08em]"
                  style={{ color: 'var(--ink-strong)' }}
                >
                  热门访问地区
                </h3>
                <Globe className="w-3.5 h-3.5 opacity-60" style={{ color: 'var(--accent)' }} />
              </div>

              {topRegions.length === 0 ? (
                <div className="py-10 text-center text-xs font-mono" style={{ color: 'var(--muted)' }}>
                  暂无地区分布数据
                </div>
              ) : (
                <div className="space-y-4">
                  {topRegions.map((reg) => {
                    const pct = Math.max(6, Math.round((reg.count / maxRegionCount) * 100))
                    return (
                      <div key={reg.code}>
                        <div className="flex items-center justify-between text-xs mb-1.5">
                          <span className="inline-flex items-center gap-2 font-medium" style={{ color: 'var(--ink-strong)' }}>
                            <span className="text-sm leading-none">{reg.flag}</span>
                            <span>{reg.name}</span>
                          </span>
                          <span className="font-mono font-semibold tabular-nums" style={{ color: 'var(--ink-strong)' }}>
                            <RollingNumber value={reg.count} duration={760} />
                          </span>
                        </div>
                        <div
                          className="h-1 rounded-full overflow-hidden"
                          style={{ backgroundColor: 'var(--rule)' }}
                        >
                          <div
                            className="h-full rounded-full transition-all duration-700 ease-out"
                            style={{
                              width: `${pct}%`,
                              background: 'linear-gradient(90deg, var(--accent), #ffd39b)'
                            }}
                          />
                        </div>
                      </div>
                    )
                  })}
                </div>
              )}
            </div>
          </div>

          {/* Card 2: Operating Systems / Browsers Toggle */}
          <div
            onMouseMove={handleGlassMove}
            className="mac-glass blade-card rounded-[24px] p-5 sm:p-6 flex flex-col justify-between"
          >
            <span className="blade-edge-sweep" aria-hidden="true" />
            <div className="relative z-10">
              <div className="flex items-center justify-between mb-5">
                <div
                  className="inline-flex items-center rounded-full p-0.5 text-[11px] font-print"
                  style={{
                    border: '1px solid var(--rule-strong)',
                    backgroundColor: isDusk ? 'rgba(10,13,20,0.5)' : 'rgba(255,255,255,0.55)'
                  }}
                >
                  <button
                    type="button"
                    onClick={() => setClientTab('os')}
                    className="px-3 py-1 rounded-full transition"
                    style={{
                      backgroundColor: clientTab === 'os' ? 'var(--accent)' : 'transparent',
                      color: clientTab === 'os' ? (isDusk ? '#14110e' : '#ffffff') : 'var(--tab-ink)',
                      fontWeight: clientTab === 'os' ? 600 : 400
                    }}
                  >
                    操作系统
                  </button>
                  <button
                    type="button"
                    onClick={() => setClientTab('browser')}
                    className="px-3 py-1 rounded-full transition"
                    style={{
                      backgroundColor: clientTab === 'browser' ? 'var(--accent)' : 'transparent',
                      color: clientTab === 'browser' ? (isDusk ? '#14110e' : '#ffffff') : 'var(--tab-ink)',
                      fontWeight: clientTab === 'browser' ? 600 : 400
                    }}
                  >
                    浏览器
                  </button>
                </div>
                <span className="text-[10px] font-mono uppercase tracking-wider" style={{ color: 'var(--muted)' }}>
                  TOP 6
                </span>
              </div>

              {clientItems.length === 0 ? (
                <div className="py-10 text-center text-xs font-mono" style={{ color: 'var(--muted)' }}>
                  暂无设备与浏览器数据
                </div>
              ) : (
                <div className="space-y-4">
                  {clientItems.slice(0, 6).map((item) => {
                    const pct = Math.max(6, Math.round((item.count / maxClientCount) * 100))
                    return (
                      <div key={`${clientTab}-${item.name}`}>
                        <div className="flex items-center justify-between text-xs mb-1.5">
                          <span className="inline-flex items-center gap-2 font-mono" style={{ color: 'var(--ink-strong)' }}>
                            <span style={{ color: 'var(--muted)' }}>{renderOsIcon(item.name)}</span>
                            <span>{item.name}</span>
                          </span>
                          <span className="font-mono font-semibold tabular-nums" style={{ color: 'var(--ink-strong)' }}>
                            <RollingNumber value={item.count} duration={760} />
                          </span>
                        </div>
                        <div
                          className="h-1 rounded-full overflow-hidden"
                          style={{ backgroundColor: 'var(--rule)' }}
                        >
                          <div
                            className="h-full rounded-full transition-all duration-700 ease-out"
                            style={{
                              width: `${pct}%`,
                              background: 'linear-gradient(90deg, var(--accent), #ffd39b)'
                            }}
                          />
                        </div>
                      </div>
                    )
                  })}
                </div>
              )}
            </div>
          </div>

          {/* Card 3: Realtime Visit Stream */}
          <div
            onMouseMove={handleGlassMove}
            className="mac-glass blade-card rounded-[24px] p-5 sm:p-6 flex flex-col justify-between"
          >
            <span className="blade-edge-sweep" aria-hidden="true" />
            <div className="relative z-10">
              <div className="flex items-center justify-between mb-5">
                <h3
                  className="font-print font-bold text-sm tracking-[0.08em]"
                  style={{ color: 'var(--ink-strong)' }}
                >
                  实时访问动态
                </h3>
                <span className="inline-flex items-center gap-1.5 text-[10px] font-mono text-emerald-400">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
                  STREAM
                </span>
              </div>

              {telemetry.liveEvents.length === 0 ? (
                <div className="py-10 text-center text-xs font-mono" style={{ color: 'var(--muted)' }}>
                  近期暂无实时访客记录
                </div>
              ) : (
                <div className="space-y-3">
                  {telemetry.liveEvents.slice(0, 6).map((ev) => (
                    <div
                      key={ev.id}
                      className="flex items-center justify-between gap-2 text-xs py-1.5"
                      style={{ borderBottom: '1px dashed var(--rule)' }}
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        <span
                          className="w-1.5 h-1.5 rounded-full shrink-0"
                          style={{
                            backgroundColor: ev.minutesAgo <= 5 ? '#34d399' : 'var(--accent)',
                            boxShadow: ev.minutesAgo <= 5 ? '0 0 6px #34d399' : undefined
                          }}
                        />
                        <span className="text-sm leading-none shrink-0">{ev.flag}</span>
                        <span className="truncate font-medium" style={{ color: 'var(--ink-strong)' }}>
                          {ev.countryName}
                        </span>
                      </div>

                      <div className="flex items-center gap-2 shrink-0 text-[11px] font-mono" style={{ color: 'var(--muted)' }}>
                        <span
                          className="px-1.5 py-0.5 rounded text-[10px]"
                          style={{
                            border: '1px solid var(--rule)',
                            color: 'var(--tab-ink)'
                          }}
                        >
                          {ev.os}
                        </span>
                        <span className="tabular-nums">{ev.timeLabel}</span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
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
            © {siteCfg.since || '2023'} 剑仙 · 全网遥测 · 数据校准于 {telemetry.fetchedAt.slice(11, 19)} UTC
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
            <span className="inline-flex items-center gap-1 opacity-70">
              <Sparkles className="w-3 h-3" />
              Privacy-first
            </span>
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
