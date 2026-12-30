'use client'

import { useEffect, useState, type MouseEvent } from 'react'
import { createPortal } from 'react-dom'
import { useRouter } from 'next/navigation'
import {
  Activity,
  ArrowUpRight,
  Eye,
  GitFork,
  Github,
  MessageSquareHeart,
  QrCode,
  Sparkles,
  Star,
  Users,
  X
} from 'lucide-react'
import type { CreatorStats } from '@/lib/creatorStats'
import type { SiteConfig } from '@/lib/notion'
import type { TelemetryDailyPoint } from '@/lib/telemetry'
import type { WorldMood } from './CinemaWorld'
import ScrambleText from './ScrambleText'
import Magnetic from './Magnetic'
import RollingNumber from './RollingNumber'
import { useRouteTransition } from './RouteTransitionProvider'

interface CreatorHubProps {
  stats: CreatorStats
  config: SiteConfig
  mood: WorldMood
  sitePv: number
  siteUv: number
  totalPosts: number
  dailyTrend?: TelemetryDailyPoint[]
}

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
  HTML: '#E34C26'
}

function formatCompact(n: number): string {
  if (!Number.isFinite(n) || n <= 0) return '—'
  if (n >= 10000) return `${(n / 10000).toFixed(1)}w`
  if (n >= 1000) return `${(n / 1000).toFixed(1)}k`
  return n.toLocaleString('en-US')
}

function formatRelativeTime(iso: string): string {
  if (!iso) return ''
  const ts = new Date(iso).getTime()
  if (Number.isNaN(ts)) return ''
  const diffSec = Math.max(0, Math.floor((Date.now() - ts) / 1000))
  if (diffSec < 60) return '刚刚'
  if (diffSec < 3600) return `${Math.floor(diffSec / 60)} 分钟前`
  if (diffSec < 86400) return `${Math.floor(diffSec / 3600)} 小时前`
  const days = Math.floor(diffSec / 86400)
  if (days < 30) return `${days} 天前`
  return iso.slice(5, 10)
}

export default function CreatorHub({
  stats,
  config,
  mood,
  sitePv,
  siteUv,
  totalPosts,
  dailyTrend = []
}: CreatorHubProps) {
  const router = useRouter()
  const { navigate } = useRouteTransition()
  const [qrOpen, setQrOpen] = useState(false)
  const [expanded, setExpanded] = useState(true)
  const [mounted, setMounted] = useState(false)

  useEffect(() => {
    setMounted(true)
  }, [])

  useEffect(() => {
    if (!qrOpen) return
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setQrOpen(false)
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [qrOpen])

  const { github, x, wechat, cloudflare, sitePvBase } = stats
  const liveSitePv = cloudflare?.ok ? Math.max(sitePv, cloudflare.pageViews) : sitePv
  const totalSitePv = liveSitePv + sitePvBase
  const combinedReads = totalSitePv + wechat.totalReads
  const avatarSrc = config.avatar || github.avatarUrl || ''

  // Braun-style micro sparkline for the 14-day telemetry trend inside the 「全网阅读」 card
  const sparkline = (() => {
    const pts = dailyTrend.slice(-14)
    if (pts.length < 2) return null
    const w = 68
    const h = 24
    const pad = 2
    const vals = pts.map((p) => p.pageViews || p.visits || 0)
    const maxV = Math.max(...vals, 1)
    const minV = Math.min(...vals)
    const span = Math.max(maxV - minV, 1)
    const coords = vals.map((v, i) => ({
      x: pad + (i / (vals.length - 1)) * (w - pad * 2),
      y: pad + (h - pad * 2) - ((v - minV) / span) * (h - pad * 2)
    }))
    const lineD = coords
      .map((c, i) => `${i === 0 ? 'M' : 'L'} ${c.x.toFixed(1)} ${c.y.toFixed(1)}`)
      .join(' ')
    const last = coords[coords.length - 1]
    const areaD = `${lineD} L ${last.x.toFixed(1)} ${h} L ${coords[0].x.toFixed(1)} ${h} Z`
    return { w, h, lineD, areaD, lastX: last.x, lastY: last.y }
  })()

  const handleGlassMove = (e: MouseEvent<HTMLElement>) => {
    const rect = e.currentTarget.getBoundingClientRect()
    e.currentTarget.style.setProperty('--gx', `${e.clientX - rect.left}px`)
    e.currentTarget.style.setProperty('--gy', `${e.clientY - rect.top}px`)
  }

  return (
    <section className="max-w-6xl mx-auto px-4 sm:px-8 mb-14">
      {/* Header Row */}
      <div className="flex items-center justify-between gap-4 mb-4 px-1">
        <div className="flex items-center gap-3 min-w-0">
          {avatarSrc && (
            <img
              src={avatarSrc}
              alt={config.title || github.username || 'Avatar'}
              className="w-9 h-9 rounded-full object-cover shrink-0 shadow-sm"
              style={{
                border: '1.5px solid var(--rule-strong)',
                boxShadow: '0 0 0 2px var(--surface-tint, transparent)'
              }}
              referrerPolicy="no-referrer"
            />
          )}
          <div className="flex flex-col sm:flex-row sm:items-center gap-0.5 sm:gap-3 min-w-0">
            <span className="folio shrink-0">
              <ScrambleText text="剑心印记 · SIGNAL HUB" scrambleOnHover={true} duration={300} />
            </span>
            <span
              className="text-[11px] font-mono opacity-65 truncate"
              style={{ color: 'var(--muted)' }}
            >
              {config.bio || '开源星图 · 实时动态 · 跨平台影响力'}
            </span>
          </div>
        </div>

        <button
          type="button"
          onClick={() => setExpanded((v) => !v)}
          data-cursor="action"
          className="text-[11px] font-mono tracking-wider px-3 py-1 rounded-full transition hover:opacity-80"
          style={{
            border: '1px solid var(--rule-strong)',
            color: 'var(--muted)'
          }}
        >
          {expanded ? '收起全景 −' : '展开全景 +'}
        </button>
      </div>

      {/* Top 4 Precision Metric Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4 mb-4">
        {/* 1. GitHub Stars */}
        <a
          href={github.profileUrl}
          target="_blank"
          rel="noreferrer"
          onMouseMove={handleGlassMove}
          data-cursor="action"
          className="mac-glass blade-card group rounded-[22px] p-4 sm:p-5 block transition-transform duration-300 hover:-translate-y-0.5"
        >
          <span className="blade-edge-sweep" aria-hidden="true" />
          <span className="blade-corner blade-corner-tl" aria-hidden="true" />
          <span className="blade-corner blade-corner-br" aria-hidden="true" />
          <div className="relative z-10">
            <div className="flex items-center justify-between text-[11px] mb-2" style={{ color: 'var(--muted)' }}>
              <span className="inline-flex items-center gap-1.5 font-mono">
                <Star className="w-3.5 h-3.5" style={{ color: 'var(--accent)' }} />
                GITHUB STARS
              </span>
              <ArrowUpRight className="w-3.5 h-3.5 opacity-45 group-hover:opacity-100 group-hover:text-[var(--accent)] transition" />
            </div>
            <div
              className="font-mono font-bold text-2xl sm:text-3xl tracking-tight tabular-nums"
              style={{ color: 'var(--ink-strong)' }}
            >
              {github.ok ? <RollingNumber value={formatCompact(github.totalStars)} /> : '—'}
            </div>
            <div className="mt-1.5 text-[11px] font-mono opacity-75 truncate" style={{ color: 'var(--muted)' }}>
              {github.ok ? (
                <>
                  <RollingNumber value={github.publicRepos} duration={720} /> 公开仓库 ·{' '}
                  <RollingNumber value={formatCompact(github.totalForks)} duration={760} /> Forks
                </>
              ) : (
                `@${github.username} · 自动同步中`
              )}
            </div>
          </div>
        </a>

        {/* 2. GitHub Followers + X (Twitter) */}
        <a
          href={x.url || github.profileUrl}
          target="_blank"
          rel="noreferrer"
          onMouseMove={handleGlassMove}
          data-cursor="action"
          className="mac-glass blade-card group rounded-[22px] p-4 sm:p-5 block transition-transform duration-300 hover:-translate-y-0.5"
        >
          <span className="blade-edge-sweep" aria-hidden="true" />
          <span className="blade-corner blade-corner-tl" aria-hidden="true" />
          <span className="blade-corner blade-corner-br" aria-hidden="true" />
          <div className="relative z-10">
            <div className="flex items-center justify-between text-[11px] mb-2" style={{ color: 'var(--muted)' }}>
              <span className="inline-flex items-center gap-1.5 font-mono">
                <Users className="w-3.5 h-3.5" style={{ color: 'var(--accent)' }} />
                {x.source !== 'none' ? 'GITHUB & X' : 'GITHUB FOLLOWERS'}
              </span>
              <ArrowUpRight className="w-3.5 h-3.5 opacity-45 group-hover:opacity-100 group-hover:text-[var(--accent)] transition" />
            </div>
            <div
              className="font-mono font-bold text-2xl sm:text-3xl tracking-tight tabular-nums"
              style={{ color: 'var(--ink-strong)' }}
            >
              {github.ok ? (
                <RollingNumber value={formatCompact(github.followers)} />
              ) : x.followers ? (
                <RollingNumber value={x.followers} />
              ) : (
                '—'
              )}
            </div>
            <div className="mt-1.5 text-[11px] font-mono opacity-75 truncate" style={{ color: 'var(--muted)' }}>
              {x.source !== 'none' ? (
                <>
                  X @{x.handle || '—'}
                  {x.followers && (
                    <>
                      {' '}· <RollingNumber value={x.followers} duration={720} /> 关注者
                    </>
                  )}
                  {x.following && (
                    <>
                      {' '}/ <RollingNumber value={x.following} duration={760} /> 关注
                    </>
                  )}
                </>
              ) : (
                <>
                  关注 <RollingNumber value={github.following || 0} duration={720} /> · 开源社区
                </>
              )}
            </div>
          </div>
        </a>

        {/* 3. WeChat Official Account */}
        <div
          onMouseMove={handleGlassMove}
          onClick={() => {
            if (wechat.qr) setQrOpen(true)
          }}
          data-cursor={wechat.qr ? 'action' : undefined}
          className={`mac-glass blade-card group rounded-[22px] p-4 sm:p-5 transition-transform duration-300 ${
            wechat.qr ? 'cursor-pointer hover:-translate-y-0.5' : ''
          }`}
        >
          <span className="blade-edge-sweep" aria-hidden="true" />
          <span className="blade-corner blade-corner-tl" aria-hidden="true" />
          <span className="blade-corner blade-corner-br" aria-hidden="true" />
          <div className="relative z-10">
            <div className="flex items-center justify-between text-[11px] mb-2" style={{ color: 'var(--muted)' }}>
              <span className="inline-flex items-center gap-1.5 font-mono">
                <MessageSquareHeart className="w-3.5 h-3.5" style={{ color: 'var(--accent)' }} />
                公众号
              </span>
              {wechat.qr && (
                <QrCode className="w-3.5 h-3.5 opacity-60 group-hover:opacity-100 group-hover:text-[var(--accent)] transition" />
              )}
            </div>
            <div
              className="font-mono font-bold text-2xl sm:text-3xl tracking-tight tabular-nums"
              style={{ color: 'var(--ink-strong)' }}
            >
              {wechat.fans ? (
                <RollingNumber value={wechat.fans} />
              ) : wechat.totalReads > 0 ? (
                <RollingNumber value={formatCompact(wechat.totalReads)} />
              ) : (
                '待配置'
              )}
            </div>
            <div className="mt-1.5 text-[11px] font-print opacity-75 truncate" style={{ color: 'var(--muted)' }}>
              {wechat.name ? (
                <>
                  {wechat.name}
                  {wechat.articleCount > 0 && (
                    <>
                      {' '}· <RollingNumber value={wechat.articleCount} duration={720} /> 篇首发
                    </>
                  )}
                </>
              ) : (
                '在 Notion CONFIG 添加 WECHAT_FANS'
              )}
            </div>
          </div>
        </div>

        {/* 4. Total Site & Cross-Platform Reads (Exclusive entry to /telemetry) */}
        <button
          type="button"
          onMouseEnter={() => router.prefetch('/telemetry')}
          onClick={() =>
            navigate('/telemetry', {
              title: '全网遥测',
              subtitle: 'GLOBAL TELEMETRY',
              direction: 'push-in'
            })
          }
          onMouseMove={handleGlassMove}
          data-cursor="action"
          className="mac-glass blade-card group rounded-[22px] p-4 sm:p-5 text-left block w-full cursor-pointer transition-transform duration-300 hover:-translate-y-0.5"
        >
          <span className="blade-edge-sweep" aria-hidden="true" />
          <span className="blade-corner blade-corner-tl" aria-hidden="true" />
          <span className="blade-corner blade-corner-br" aria-hidden="true" />
          <div className="relative z-10">
            <div className="flex items-center justify-between text-[11px] mb-2" style={{ color: 'var(--muted)' }}>
              <span className="inline-flex items-center gap-1.5 font-mono">
                <Eye className="w-3.5 h-3.5" style={{ color: 'var(--accent)' }} />
                全网阅读
              </span>
              <span className="inline-flex items-center gap-1 text-[10px] font-mono opacity-75 tabular-nums">
                <span>
                  <RollingNumber value={totalPosts} duration={700} /> 篇
                </span>
                <ArrowUpRight className="w-3.5 h-3.5 opacity-45 group-hover:opacity-100 group-hover:text-[var(--accent)] transition" />
              </span>
            </div>
            <div className="flex items-end justify-between gap-2">
              <div
                className="font-mono font-bold text-2xl sm:text-3xl tracking-tight tabular-nums"
                style={{ color: 'var(--ink-strong)' }}
              >
                {combinedReads > 0 ? <RollingNumber value={formatCompact(combinedReads)} /> : 'LIVE'}
              </div>
              {sparkline && (
                <svg
                  viewBox={`0 0 ${sparkline.w} ${sparkline.h}`}
                  className="w-16 h-6 overflow-visible shrink-0 mb-0.5 opacity-85 group-hover:opacity-100 transition-opacity"
                  aria-hidden="true"
                >
                  <defs>
                    <linearGradient id="hubSparkGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="var(--accent)" stopOpacity="0.36" />
                      <stop offset="100%" stopColor="var(--accent)" stopOpacity="0.02" />
                    </linearGradient>
                  </defs>
                  <path d={sparkline.areaD} fill="url(#hubSparkGrad)" />
                  <path
                    d={sparkline.lineD}
                    fill="none"
                    stroke="var(--accent)"
                    strokeWidth="1.6"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                  <circle
                    cx={sparkline.lastX}
                    cy={sparkline.lastY}
                    r="2.2"
                    fill="var(--accent)"
                  />
                </svg>
              )}
            </div>
            <div className="mt-1.5 text-[11px] font-mono opacity-75 truncate" style={{ color: 'var(--muted)' }}>
              {cloudflare?.ok ? (
                <>
                  CF 近<RollingNumber value={cloudflare.days} duration={650} />天{' '}
                  <RollingNumber value={formatCompact(cloudflare.pageViews)} duration={740} /> PV ·{' '}
                  <RollingNumber value={formatCompact(cloudflare.visits)} duration={780} /> 访客
                </>
              ) : siteUv > 0 ? (
                <>
                  本站 <RollingNumber value={formatCompact(totalSitePv)} duration={740} /> PV ·{' '}
                  <RollingNumber value={formatCompact(siteUv)} duration={780} /> UV
                </>
              ) : wechat.totalReads > 0 ? (
                <>
                  含公众号累计 <RollingNumber value={formatCompact(wechat.totalReads)} duration={760} /> 阅读
                </>
              ) : (
                '实时访问统计已就绪'
              )}
            </div>
          </div>
        </button>
      </div>

      {/* Expanded 2-Column Showcase: Starred Repositories + Live Activity */}
      {expanded && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
          {/* Left (7 cols): Top Open Source Projects sorted by Stars */}
          <div
            onMouseMove={handleGlassMove}
            className="mac-glass lg:col-span-7 rounded-[26px] p-5 sm:p-6"
          >
            <div className="relative z-10">
              <div
                className="flex items-center justify-between gap-3 pb-3.5 mb-4"
                style={{ borderBottom: '1px solid var(--rule)' }}
              >
                <div className="flex items-center gap-2">
                  <Github className="w-4 h-4" style={{ color: 'var(--accent)' }} />
                  <h3
                    className="font-print font-bold text-sm tracking-[0.14em]"
                    style={{ color: 'var(--ink-strong)' }}
                  >
                    开源星图 · 按 Star 排序
                  </h3>
                </div>
                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    onClick={() =>
                      navigate('/works', {
                        title: '开源作品陈列柜',
                        subtitle: 'WORKS SHOWCASE',
                        direction: 'push-in'
                      })
                    }
                    data-cursor="action"
                    className="inline-flex items-center gap-1 text-[11px] font-print font-semibold tracking-wider px-2.5 py-0.5 rounded-full transition hover:opacity-85"
                    style={{ color: 'var(--accent)', border: '1px solid var(--rule-strong)' }}
                  >
                    <span>进入陈列柜</span>
                    <ArrowUpRight className="w-3 h-3" />
                  </button>
                  <a
                    href={`${github.profileUrl}?tab=repositories&sort=stargazers`}
                    target="_blank"
                    rel="noreferrer"
                    data-cursor="action"
                    className="hidden sm:inline-flex items-center gap-1 text-[11px] font-mono hover:underline"
                    style={{ color: 'var(--muted)' }}
                  >
                    @{github.username}
                    <ArrowUpRight className="w-3 h-3" />
                  </a>
                </div>
              </div>

              {github.topRepos.length === 0 ? (
                <div className="py-10 text-center text-xs font-mono opacity-65" style={{ color: 'var(--muted)' }}>
                  暂无可展示的 GitHub 仓库（可检查 GITHUB_USERNAME 或配置 GITHUB_TOKEN）
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {github.topRepos.slice(0, 6).map((repo, idx) => {
                    const langColor = LANG_COLORS[repo.language] || 'var(--accent)'
                    return (
                      <a
                        key={repo.fullName}
                        href={repo.url}
                        target="_blank"
                        rel="noreferrer"
                        data-cursor="action"
                        className="group relative rounded-2xl p-3.5 transition-all duration-300 hover:-translate-y-0.5 block"
                        style={{
                          border: '1px solid var(--rule)',
                          backgroundColor:
                            mood === 'dusk' ? 'rgba(10, 13, 20, 0.48)' : 'rgba(255, 255, 255, 0.58)',
                          textShadow: mood === 'dusk' ? '0 1px 2px rgba(0, 0, 0, 0.68)' : undefined
                        }}
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <div className="flex items-center gap-1.5">
                              <span
                                className="text-[10px] font-mono tabular-nums"
                                style={{ color: 'var(--tab-ink)', opacity: 0.78 }}
                              >
                                {String(idx + 1).padStart(2, '0')}
                              </span>
                              <span
                                className="font-mono font-semibold text-xs sm:text-[13px] truncate group-hover:text-[var(--accent)] transition-colors"
                                style={{ color: 'var(--ink-strong)' }}
                              >
                                {repo.name}
                              </span>
                            </div>
                          </div>
                          <span
                            className="inline-flex items-center gap-1 text-[11px] font-mono tabular-nums shrink-0 px-2 py-0.5 rounded-full"
                            style={{
                              color: 'var(--accent)',
                              backgroundColor:
                                mood === 'dusk'
                                  ? 'rgba(240, 156, 82, 0.16)'
                                  : 'rgba(184, 59, 38, 0.09)'
                            }}
                          >
                            <Star className="w-2.5 h-2.5 fill-current" />
                            <RollingNumber value={formatCompact(repo.stars)} duration={720} />
                          </span>
                        </div>

                        <p
                          className="mt-2 text-xs leading-relaxed line-clamp-2 min-h-[2.4rem]"
                          style={{ color: 'var(--tab-ink)' }}
                        >
                          {repo.description || '开源安全与工程实践项目'}
                        </p>

                        <div
                          className="mt-2.5 flex items-center justify-between text-[10px] font-mono"
                          style={{ color: 'var(--tab-ink)' }}
                        >
                          <span className="inline-flex items-center gap-1.5">
                            {repo.language && (
                              <>
                                <span
                                  className="w-2 h-2 rounded-full"
                                  style={{ backgroundColor: langColor }}
                                />
                                <span>{repo.language}</span>
                              </>
                            )}
                          </span>
                          <span className="inline-flex items-center gap-2">
                            <span className="inline-flex items-center gap-0.5">
                              <GitFork className="w-2.5 h-2.5" />
                              <RollingNumber value={formatCompact(repo.forks)} duration={720} />
                            </span>
                            {repo.updatedAt && <span>{formatRelativeTime(repo.updatedAt)}</span>}
                          </span>
                        </div>
                      </a>
                    )
                  })}
                </div>
              )}
              <div
                className="mt-4 pt-3.5 flex items-center justify-between gap-3 text-xs leading-relaxed"
                style={{ borderTop: '1px solid var(--rule)', color: 'var(--ink)' }}
              >
                <p>
                  最近开源了{' '}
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
                  ，一款使用 Swift + AppKit 开发的原生 macOS 多分区文件管理器，内置剪贴板历史、文件暂存架和磁盘清理。
                </p>
              </div>
            </div>
          </div>

          {/* Right (5 cols): Recent GitHub Activity + X / WeChat Snapshot */}
          <div
            onMouseMove={handleGlassMove}
            className="mac-glass lg:col-span-5 rounded-[26px] p-5 sm:p-6 flex flex-col justify-between gap-4"
            style={{
              textShadow: mood === 'dusk' ? '0 1px 3px rgba(0, 0, 0, 0.72)' : undefined
            }}
          >
            <div className="relative z-10">
              <div
                className="flex items-center justify-between gap-3 pb-3.5 mb-4"
                style={{ borderBottom: '1px solid var(--rule)' }}
              >
                <div className="flex items-center gap-2">
                  <Activity className="w-4 h-4" style={{ color: 'var(--accent)' }} />
                  <h3
                    className="font-print font-bold text-sm tracking-[0.14em]"
                    style={{ color: 'var(--ink-strong)' }}
                  >
                    近期剑痕 · 动态流
                  </h3>
                </div>
                <span
                  className="text-[10px] font-mono uppercase tracking-[0.16em]"
                  style={{ color: 'var(--tab-ink)' }}
                >
                  LIVE FEED
                </span>
              </div>

              {github.recentActivity.length === 0 ? (
                <div className="py-8 text-center text-xs font-mono" style={{ color: 'var(--tab-ink)' }}>
                  近期暂无公开 GitHub 活动记录
                </div>
              ) : (
                <div
                  className="space-y-2.5 pl-3.5"
                  style={{ borderLeft: '1px solid var(--rule-strong)' }}
                >
                  {github.recentActivity.slice(0, 5).map((act) => (
                    <a
                      key={act.id}
                      href={act.repoUrl}
                      target="_blank"
                      rel="noreferrer"
                      data-cursor="action"
                      className="group block relative rounded-xl px-3 py-2 -ml-1 transition-colors duration-200"
                      style={{
                        backgroundColor:
                          mood === 'dusk' ? 'rgba(10, 13, 20, 0.44)' : 'rgba(255, 255, 255, 0.5)',
                        border: '1px solid var(--rule)'
                      }}
                    >
                      <span
                        className="absolute -left-[15px] top-3.5 w-2 h-2 rounded-full transition-transform duration-300 group-hover:scale-125"
                        style={{
                          backgroundColor: 'var(--accent)',
                          boxShadow: '0 0 8px var(--accent)'
                        }}
                      />
                      <div className="flex items-center justify-between gap-2 text-[11px] font-mono">
                        <span
                          className="font-semibold truncate group-hover:text-[var(--accent)] transition-colors"
                          style={{ color: 'var(--ink-strong)' }}
                        >
                          {act.repo.replace(`${github.username}/`, '')}
                        </span>
                        <span className="shrink-0 font-medium" style={{ color: 'var(--tab-ink)' }}>
                          {formatRelativeTime(act.createdAt)}
                        </span>
                      </div>
                      <p
                        className="text-xs mt-1 line-clamp-1 leading-snug"
                        style={{ color: 'var(--ink)' }}
                      >
                        {act.summary}
                      </p>
                    </a>
                  ))}
                </div>
              )}
            </div>

            {/* Bottom X / WeChat Quick Presence Strip */}
            {(x.source !== 'none' || wechat.name || wechat.desc) && (
              <div
                className="relative z-10 pt-3.5 flex flex-col gap-2"
                style={{ borderTop: '1px solid var(--rule)' }}
              >
                {x.source !== 'none' && (
                  <a
                    href={x.url}
                    target="_blank"
                    rel="noreferrer"
                    data-cursor="action"
                    className="group flex items-center justify-between gap-2 text-xs hover:opacity-90"
                  >
                    <span className="inline-flex items-center gap-2 min-w-0">
                      <span
                        className="px-1.5 py-0.5 rounded text-[10px] font-mono font-bold"
                        style={{
                          border: '1px solid var(--rule-strong)',
                          color: 'var(--ink-strong)'
                        }}
                      >
                        𝕏
                      </span>
                      <span className="truncate font-mono" style={{ color: 'var(--ink)' }}>
                        @{x.handle}
                        {x.recentPost ? ` · ${x.recentPost}` : ''}
                      </span>
                    </span>
                    <ArrowUpRight className="w-3.5 h-3.5 shrink-0 opacity-80 group-hover:text-[var(--accent)]" />
                  </a>
                )}

                {(wechat.name || wechat.desc) && (
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="inline-flex items-center gap-2 min-w-0">
                      <Sparkles className="w-3.5 h-3.5 shrink-0" style={{ color: 'var(--accent)' }} />
                      <span className="truncate" style={{ color: 'var(--ink)' }}>
                        {wechat.name}
                        {wechat.desc ? ` · ${wechat.desc}` : ''}
                      </span>
                    </span>
                    {wechat.qr && (
                      <Magnetic strength={0.2} maxOffset={4}>
                        <button
                          type="button"
                          onClick={() => setQrOpen(true)}
                          data-cursor="action"
                          className="text-[11px] font-print px-2.5 py-0.5 rounded-full shrink-0"
                          style={{
                            border: '1px solid var(--rule-strong)',
                            color: 'var(--accent)'
                          }}
                        >
                          扫码关注
                        </button>
                      </Magnetic>
                    )}
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Centered Liquid-Glass WeChat QR Modal (Portaled to body for true viewport centering) */}
      {mounted && qrOpen && wechat.qr &&
        createPortal(
          <div
            className="fixed inset-0 z-[9999] flex items-center justify-center p-4 bg-black/45 backdrop-blur-md"
            style={{ position: 'fixed', inset: 0 }}
            onClick={() => setQrOpen(false)}
            role="dialog"
            aria-modal="true"
            aria-label={wechat.name || '微信公众号二维码'}
          >
            <div
              onClick={(e) => e.stopPropagation()}
              onMouseMove={handleGlassMove}
              className="mac-glass w-full max-w-xs rounded-[28px] p-6 text-center shadow-2xl"
              data-mood={mood}
            >
              <div className="relative z-10">
                <div className="flex items-center justify-between mb-4">
                  <span className="font-print font-bold text-sm tracking-[0.14em]" style={{ color: 'var(--ink-strong)' }}>
                    {wechat.name || '微信公众号'}
                  </span>
                  <button
                    type="button"
                    onClick={() => setQrOpen(false)}
                    className="p-1.5 rounded-full hover:opacity-70 transition"
                    style={{ color: 'var(--ink-strong)' }}
                    aria-label="关闭二维码"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
                <div className="rounded-2xl overflow-hidden bg-white p-2.5 mx-auto w-52 h-52 flex items-center justify-center shadow-inner">
                  <img
                    src={wechat.qr}
                    alt={wechat.name || '公众号二维码'}
                    className="w-full h-full object-contain"
                  />
                </div>
                {wechat.desc && (
                  <p className="mt-3 text-xs leading-relaxed" style={{ color: 'var(--muted)' }}>
                    {wechat.desc}
                  </p>
                )}
                {wechat.fans && (
                  <div className="mt-2 text-[11px] font-mono" style={{ color: 'var(--accent)' }}>
                    当前关注 · <RollingNumber value={wechat.fans} duration={720} />
                  </div>
                )}
              </div>
            </div>
          </div>,
          document.body
        )}
    </section>
  )
}
