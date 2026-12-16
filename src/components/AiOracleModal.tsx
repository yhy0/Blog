'use client'

import { useEffect, useMemo, useState, type MouseEvent } from 'react'
import { ArrowUpRight, BrainCircuit, Send, Sparkles, X } from 'lucide-react'
import type { BlogPost, SiteData } from '@/lib/notion'
import { soundscape } from '@/lib/soundscape'

interface AiOracleModalProps {
  open: boolean
  onClose: () => void
  siteData: SiteData
  onOpenPost: (slugOrId: string, title: string, e?: MouseEvent<HTMLElement>) => void
}

interface OracleAnswer {
  query: string
  summary: string
  matched: BlogPost[]
}

const QUICK_PROMPTS = [
  '总结这个博客的核心技术方向与知识结构',
  '推荐最近最值得精读的 3 篇文章',
  '检索安全研究、漏洞或开源工具相关文章',
  '列出博客里出现最多的技术标签'
]

function formatCitationTrail(posts: BlogPost[]): string {
  if (posts.length === 0) return ''
  return posts.map((_, idx) => `[${idx + 1}]`).join('')
}

function synthesizeAnswer(query: string, siteData: SiteData): OracleAnswer {
  const q = query.trim()
  const lower = q.toLowerCase()
  const posts = siteData.posts

  if (posts.length === 0) {
    return {
      query: q,
      summary: '当前尚未从 Notion 拉取到公开文章，请确认 Notion 数据库访问配置后重试。',
      matched: []
    }
  }

  // Extract keywords (CJK bigrams + alphanumeric words)
  const latinTokens = lower.match(/[a-z0-9_-]{2,}/g) || []
  const cjkChars = q.replace(/[^\u4e00-\u9fff]/g, '')
  const cjkBigrams: string[] = []
  for (let i = 0; i < cjkChars.length - 1; i++) {
    cjkBigrams.push(cjkChars.slice(i, i + 2))
  }
  const tokens = Array.from(new Set([...latinTokens, ...cjkBigrams]))

  // Intent: overview / summary / tech stack
  if (/总结|方向|结构|介绍|概览|主题/.test(q)) {
    const topCats = siteData.categories
      .slice(0, 4)
      .map((c) => `「${c.name}」(${c.count} 篇)`)
      .join('、')
    const latest = posts.slice(0, 4)
    return {
      query: q,
      summary: `剑仙知识库目前共实时索引 ${siteData.totalCount} 篇 Notion 公开文章，核心内容分布在 ${topCats || '多个技术专栏'}。整体脉络聚焦实战安全研究、工程架构与 AI 时代独立开发，最新代表篇目可对照参考 ${formatCitationTrail(latest)}：`,
      matched: latest
    }
  }

  // Intent: recommend top 3
  if (/推荐|值得|精读|最新/.test(q)) {
    const picked = posts.slice(0, 3)
    const titles = picked.map((p, i) => `《${p.title}》[${i + 1}]`).join('、')
    return {
      query: q,
      summary: `结合时效性与主题代表性，为你精选了 ${picked.length} 篇入口文章：${titles}。悬停编号可高亮锚定来源，点击直接展卷阅读：`,
      matched: picked
    }
  }

  // Intent: tags
  if (/标签|tag/.test(q)) {
    const tagMap = new Map<string, number>()
    posts.forEach((p) => p.tags.forEach((t) => tagMap.set(t, (tagMap.get(t) || 0) + 1)))
    const topTags = Array.from(tagMap.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 8)
      .map(([name, cnt]) => `#${name}(${cnt})`)
      .join(' · ')
    const sample = posts.slice(0, 4)
    return {
      query: q,
      summary: topTags
        ? `全站高频知识标签依次为：${topTags}。可按引用锚点 ${formatCitationTrail(sample)} 深入对应文章：`
        : `当前文章暂未设置高频标签，已为你列出最新文章 ${formatCitationTrail(sample)}：`,
      matched: sample
    }
  }

  // General semantic keyword scoring across title, category, tags, summary
  const scored = posts
    .map((post) => {
      const hay = `${post.title} ${post.category} ${post.tags.join(' ')} ${post.summary}`.toLowerCase()
      let score = 0
      if (hay.includes(lower)) score += 10
      for (const tk of tokens) {
        if (post.title.toLowerCase().includes(tk)) score += 4
        else if (post.category.toLowerCase().includes(tk)) score += 3
        else if (post.tags.some((t) => t.toLowerCase().includes(tk))) score += 3
        else if (post.summary.toLowerCase().includes(tk)) score += 1.5
      }
      return { post, score }
    })
    .filter((item) => item.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, 5)
    .map((item) => item.post)

  if (scored.length === 0) {
    const fallback = posts.slice(0, 3)
    return {
      query: q,
      summary: `在已索引的 ${siteData.totalCount} 篇 Notion 文章中未找到与「${q}」强匹配的内容，为你列出近期更新作为参考 ${formatCitationTrail(fallback)}：`,
      matched: fallback
    }
  }

  return {
    query: q,
    summary: `已从全站 ${siteData.totalCount} 篇实时 Notion 文档中为你定位到 ${scored.length} 篇高相关文章（覆盖 ${Array.from(new Set(scored.map((p) => p.category))).join('、')}）${formatCitationTrail(scored)}：`,
    matched: scored
  }
}

export default function AiOracleModal({
  open,
  onClose,
  siteData,
  onOpenPost
}: AiOracleModalProps) {
  const [input, setInput] = useState('')
  const [answer, setAnswer] = useState<OracleAnswer | null>(null)
  const [streamedLen, setStreamedLen] = useState(0)
  const [activeCiteIdx, setActiveCiteIdx] = useState<number | null>(null)

  const maxCatCount = useMemo(
    () => Math.max(1, ...siteData.categories.map((c) => c.count)),
    [siteData.categories]
  )

  // Streaming Layout Stability: smooth chunked text reveal without vertical layout jump
  useEffect(() => {
    if (!answer) {
      setStreamedLen(0)
      return
    }
    const total = answer.summary.length
    setStreamedLen(0)
    let cur = 0
    const timer = window.setInterval(() => {
      cur = Math.min(total, cur + 3)
      setStreamedLen(cur)
      if (cur >= total) {
        window.clearInterval(timer)
      }
    }, 16)
    return () => window.clearInterval(timer)
  }, [answer])

  if (!open) return null

  const ask = (text: string) => {
    const trimmed = text.trim()
    if (!trimmed) return
    soundscape.playShutterClick(0.45)
    setInput(trimmed)
    setActiveCiteIdx(null)
    setAnswer(synthesizeAnswer(trimmed, siteData))
  }

  const visibleSummary = answer ? answer.summary.slice(0, streamedLen) : ''
  const isStreaming = Boolean(answer && streamedLen < answer.summary.length)

  // Parse inline [1], [2]... citation tokens into interactive Citation Anchoring pills
  const renderAnchoredSummary = (text: string, matched: BlogPost[]) => {
    const parts = text.split(/(\[\d+\])/g)
    return parts.map((part, i) => {
      const m = part.match(/^\[(\d+)\]$/)
      if (!m) return <span key={i}>{part}</span>
      const idx = Number(m[1]) - 1
      const target = matched[idx]
      if (!target) return <span key={i}>{part}</span>
      const isActive = activeCiteIdx === idx
      return (
        <button
          key={i}
          type="button"
          onMouseEnter={() => {
            setActiveCiteIdx(idx)
            soundscape.playTick(0.25)
          }}
          onMouseLeave={() => setActiveCiteIdx(null)}
          onClick={(e) => {
            soundscape.playShutterClick(0.5)
            onClose()
            onOpenPost(target.slug || target.id, target.title, e)
          }}
          title={`跳转至来源 [${idx + 1}]：${target.title}`}
          className="inline-flex items-center justify-center align-baseline mx-0.5 px-1.5 py-0 rounded-md font-mono text-[11px] font-semibold transition-all"
          style={{
            backgroundColor: isActive ? 'var(--accent)' : 'rgba(128,128,128,0.14)',
            color: isActive ? '#ffffff' : 'var(--accent)',
            border: '1px solid var(--rule-strong)'
          }}
        >
          {idx + 1}
        </button>
      )
    })
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center px-4 py-8 bg-black/30 backdrop-blur-md"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="mac-glass spring-modal-enter w-full max-w-2xl rounded-[28px] p-6 sm:p-7 max-h-[84vh] flex flex-col"
      >
        {/* Header */}
        <div
          className="relative z-10 flex items-center justify-between gap-4 pb-4"
          style={{ borderBottom: '1px solid var(--rule)' }}
        >
          <div className="flex items-center gap-2.5">
            <BrainCircuit className="w-5 h-5" style={{ color: 'var(--accent)' }} />
            <div>
              <div className="font-print font-bold text-base tracking-[0.12em]">
                AI 观澜 · 博客知识引擎
              </div>
              <div className="text-[11px] font-mono opacity-65">
                LIVE NOTION INDEX · {siteData.totalCount} DOCS · /llms.txt READY
              </div>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-full hover:opacity-70 transition"
            aria-label="关闭 AI 观澜"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
        <div
          className="relative z-10 flex-1 overflow-y-auto py-4 space-y-5"
          style={{ overflowAnchor: 'none' }}
        >
          {/* Knowledge Category Radar Bars */}
          {siteData.categories.length > 0 && (
            <div className="space-y-2 stagger-1">
              <div className="text-[11px] font-mono uppercase tracking-wider opacity-65">
                知识图谱维度分布
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {siteData.categories.slice(0, 6).map((cat) => (
                  <div key={cat.name} className="space-y-1">
                    <div className="flex justify-between text-xs">
                      <span className="font-print">{cat.name}</span>
                      <span className="font-mono tabular-nums opacity-70">{cat.count}</span>
                    </div>
                    <div
                      className="h-1.5 rounded-full overflow-hidden"
                      style={{ backgroundColor: 'var(--rule)' }}
                    >
                      <div
                        className="h-full rounded-full transition-all duration-700"
                        style={{
                          width: `${Math.round((cat.count / maxCatCount) * 100)}%`,
                          backgroundColor: 'var(--accent)'
                        }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Quick AI Starter Prompts */}
          <div className="flex flex-wrap gap-2 stagger-2">
            {QUICK_PROMPTS.map((qp) => (
              <button
                key={qp}
                onClick={() => ask(qp)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs transition hover:opacity-80"
                style={{
                  border: '1px solid var(--rule-strong)',
                  backgroundColor: 'rgba(128,128,128,0.06)'
                }}
              >
                <Sparkles className="w-3 h-3" style={{ color: 'var(--accent)' }} />
                {qp}
              </button>
            ))}
          </div>

          {/* Synthesized Answer + Citation Anchoring + Streaming Stability */}
          {answer && (
            <div
              className="rounded-2xl p-4 space-y-3 stagger-1"
              style={{
                border: '1px solid var(--rule)',
                backgroundColor: 'rgba(128,128,128,0.05)'
              }}
            >
              <p className="text-sm leading-relaxed font-hand min-h-[3.75rem]">
                {renderAnchoredSummary(visibleSummary, answer.matched)}
                {isStreaming && (
                  <span
                    className="inline-block w-1.5 h-3.5 ml-1 align-middle animate-pulse rounded-xs"
                    style={{ backgroundColor: 'var(--accent)' }}
                  />
                )}
              </p>
              <div className="divide-y divide-current/10">
                {answer.matched.map((post, idx) => {
                  const cited = activeCiteIdx === idx
                  return (
                    <button
                      key={post.id}
                      onMouseEnter={() => setActiveCiteIdx(idx)}
                      onMouseLeave={() => setActiveCiteIdx(null)}
                      onClick={(e) => {
                        soundscape.playShutterClick(0.5)
                        onClose()
                        onOpenPost(post.slug || post.id, post.title, e)
                      }}
                      className="w-full text-left py-2.5 px-2.5 rounded-xl flex items-center justify-between gap-3 transition-all"
                      style={{
                        backgroundColor: cited ? 'rgba(184, 59, 38, 0.1)' : undefined,
                        boxShadow: cited ? 'inset 2px 0 0 var(--accent)' : undefined
                      }}
                    >
                      <div className="flex items-start gap-2.5 min-w-0">
                        <span
                          className="mt-0.5 inline-flex items-center justify-center w-5 h-5 rounded-md font-mono text-[10px] font-semibold shrink-0 transition-colors"
                          style={{
                            backgroundColor: cited ? 'var(--accent)' : 'rgba(128,128,128,0.14)',
                            color: cited ? '#ffffff' : 'var(--accent)'
                          }}
                        >
                          {idx + 1}
                        </span>
                        <div className="min-w-0">
                          <div className="font-print font-semibold text-sm truncate">
                            {post.title}
                          </div>
                          <div className="text-[11px] font-mono tabular-nums opacity-65 mt-0.5">
                            {post.category} · {post.date}
                          </div>
                        </div>
                      </div>
                      <ArrowUpRight className="w-3.5 h-3.5 opacity-60 shrink-0" />
                    </button>
                  )
                })}
              </div>
            </div>
          )}
        </div>

        {/* Input Form */}
        <form
          onSubmit={(e) => {
            e.preventDefault()
            ask(input)
          }}
          className="relative z-10 pt-3 flex items-center gap-2"
          style={{ borderTop: '1px solid var(--rule)' }}
        >
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="向剑仙提问：例如「漏洞挖掘」「Jie」「AI」「安全架构」..."
            className="flex-1 bg-transparent text-sm px-3.5 py-2 rounded-full focus:outline-none"
            style={{ border: '1px solid var(--rule-strong)' }}
          />
          <button
            type="submit"
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-xs font-print font-semibold tracking-wider transition hover:opacity-85"
            style={{
              backgroundColor: 'var(--ink)',
              color: 'var(--paper)'
            }}
          >
            <Send className="w-3.5 h-3.5" />
            检索
          </button>
        </form>
      </div>
    </div>
  )
}
