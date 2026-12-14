'use client'

import { useMemo, useState, type MouseEvent } from 'react'
import { ArrowUpRight, BrainCircuit, Send, Sparkles, X } from 'lucide-react'
import type { BlogPost, SiteData } from '@/lib/notion'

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
      summary: `剑仙知识库目前共实时索引 ${siteData.totalCount} 篇 Notion 公开文章，核心内容分布在 ${topCats || '多个技术专栏'}。整体脉络聚焦实战安全研究、工程架构与 AI 时代独立开发，以下为最新代表篇目：`,
      matched: latest
    }
  }

  // Intent: recommend top 3
  if (/推荐|值得|精读|最新/.test(q)) {
    const picked = posts.slice(0, 3)
    return {
      query: q,
      summary: `结合时效性与主题代表性，为你精选了 ${picked.length} 篇入口文章，点击即可直接展卷阅读：`,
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
    return {
      query: q,
      summary: topTags
        ? `全站高频知识标签依次为：${topTags}。你可以直接点击下方相关文章深入阅读：`
        : '当前文章暂未设置高频标签，已为你列出最新文章：',
      matched: posts.slice(0, 4)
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
    return {
      query: q,
      summary: `在已索引的 ${siteData.totalCount} 篇 Notion 文章中未找到与「${q}」强匹配的内容，为你列出近期更新作为参考：`,
      matched: posts.slice(0, 3)
    }
  }

  return {
    query: q,
    summary: `已从全站 ${siteData.totalCount} 篇实时 Notion 文档中为你定位到 ${scored.length} 篇高相关文章（覆盖 ${Array.from(new Set(scored.map((p) => p.category))).join('、')}）：`,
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

  const maxCatCount = useMemo(
    () => Math.max(1, ...siteData.categories.map((c) => c.count)),
    [siteData.categories]
  )

  if (!open) return null

  const ask = (text: string) => {
    const trimmed = text.trim()
    if (!trimmed) return
    setInput(trimmed)
    setAnswer(synthesizeAnswer(trimmed, siteData))
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center px-4 py-8 bg-black/30 backdrop-blur-md"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="mac-glass w-full max-w-2xl rounded-[28px] p-6 sm:p-7 max-h-[84vh] flex flex-col"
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
        <div className="relative z-10 flex-1 overflow-y-auto py-4 space-y-5">
          {/* Knowledge Category Radar Bars */}
          {siteData.categories.length > 0 && (
            <div className="space-y-2">
              <div className="text-[11px] font-mono uppercase tracking-wider opacity-65">
                知识图谱维度分布
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {siteData.categories.slice(0, 6).map((cat) => (
                  <div key={cat.name} className="space-y-1">
                    <div className="flex justify-between text-xs">
                      <span className="font-print">{cat.name}</span>
                      <span className="font-mono opacity-70">{cat.count}</span>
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
          <div className="flex flex-wrap gap-2">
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

          {/* Synthesized Answer + Cited Real Notion Articles */}
          {answer && (
            <div
              className="rounded-2xl p-4 space-y-3"
              style={{
                border: '1px solid var(--rule)',
                backgroundColor: 'rgba(128,128,128,0.05)'
              }}
            >
              <p className="text-sm leading-relaxed font-hand">{answer.summary}</p>
              <div className="divide-y divide-current/10">
                {answer.matched.map((post) => (
                  <button
                    key={post.id}
                    onClick={(e) => {
                      onClose()
                      onOpenPost(post.slug || post.id, post.title, e)
                    }}
                    className="w-full text-left py-2.5 px-2 rounded-lg hover:bg-current/5 flex items-center justify-between gap-3 transition"
                  >
                    <div className="min-w-0">
                      <div className="font-print font-semibold text-sm truncate">
                        {post.title}
                      </div>
                      <div className="text-[11px] opacity-65 mt-0.5">
                        {post.category} · {post.date}
                      </div>
                    </div>
                    <ArrowUpRight className="w-3.5 h-3.5 opacity-60 shrink-0" />
                  </button>
                ))}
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
