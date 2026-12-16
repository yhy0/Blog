'use client'

import { useMemo } from 'react'
import { BrainCircuit, Check, Code2, Copy, FileText, Sparkles } from 'lucide-react'
import { getTextContent } from 'notion-utils'
import type { ExtendedRecordMap } from 'notion-types'
import type { BlogPost } from '@/lib/notion'
import type { WorldMood } from './CinemaWorld'
import RollingNumber from './RollingNumber'

interface ArticleAiCompanionProps {
  post: BlogPost | null
  recordMap: ExtendedRecordMap | null
  mood: WorldMood
  readPercent: number
  copiedMd: boolean
  onCopyMarkdown: () => void
  onOpenAi: () => void
  compact?: boolean
}

interface ArticleIntelligence {
  charCount: number
  readMinutes: number
  codeBlocks: number
  headings: string[]
  keyPoints: string[]
}

function analyzeRecordMap(
  post: BlogPost | null,
  recordMap: ExtendedRecordMap | null
): ArticleIntelligence {
  let charCount = 0
  let codeBlocks = 0
  const headings: string[] = []
  const paragraphs: string[] = []

  if (recordMap?.block) {
    const blockMap = recordMap.block as Record<string, any>
    const entries = Object.values(blockMap)
    const rootEntry = entries.find((e) => {
      const v = e?.value?.value || e?.value
      return v?.type === 'page'
    })
    const rootBlock = rootEntry?.value?.value || rootEntry?.value
    const visited = new Set<string>()

    const walk = (id: string) => {
      if (!id || visited.has(id)) return
      visited.add(id)
      const b = blockMap[id]?.value?.value || blockMap[id]?.value
      if (!b) return
      const text = getTextContent(b.properties?.title || []).trim()
      if (text) {
        charCount += text.length
        if (b.type === 'header' || b.type === 'sub_header') {
          if (headings.length < 5) headings.push(text)
        } else if (b.type === 'text' && text.length >= 24 && paragraphs.length < 4) {
          paragraphs.push(text)
        }
      }
      if (b.type === 'code') codeBlocks++
      if (Array.isArray(b.content)) {
        b.content.forEach(walk)
      }
    }

    if (Array.isArray(rootBlock?.content)) {
      rootBlock.content.forEach(walk)
    }
  }

  const keyPoints: string[] = []
  if (post?.summary) {
    keyPoints.push(post.summary)
  }
  if (headings.length > 0) {
    keyPoints.push(`核心脉络：${headings.slice(0, 3).join(' → ')}`)
  } else if (paragraphs[0]) {
    keyPoints.push(paragraphs[0].slice(0, 88) + (paragraphs[0].length > 88 ? '…' : ''))
  }
  if (post?.tags && post.tags.length > 0) {
    keyPoints.push(`技术焦点：${post.tags.slice(0, 4).map((t) => `#${t}`).join(' · ')}`)
  }

  return {
    charCount,
    readMinutes: Math.max(1, Math.round(charCount / 420)),
    codeBlocks,
    headings,
    keyPoints: keyPoints.slice(0, 3)
  }
}

export default function ArticleAiCompanion({
  post,
  recordMap,
  mood,
  readPercent,
  copiedMd,
  onCopyMarkdown,
  onOpenAi,
  compact = false
}: ArticleAiCompanionProps) {
  const intel = useMemo(() => analyzeRecordMap(post, recordMap), [post, recordMap])

  if (!post) return null

  const roundedPct = Math.round(readPercent)

  return (
    <div
      className={`mac-glass rounded-[24px] ${compact ? 'p-4 sm:p-5 mb-6' : 'p-5 mb-5'}`}
      style={{
        border: '1px solid var(--rule-strong)'
      }}
    >
      <div className="relative z-10">
        {/* Top Bar */}
        <div
          className="flex items-center justify-between gap-2 pb-3 mb-3"
          style={{ borderBottom: '1px solid var(--rule)' }}
        >
          <div className="flex items-center gap-2">
            <Sparkles className="w-3.5 h-3.5" style={{ color: 'var(--accent)' }} />
            <span
              className="text-xs font-print font-bold tracking-[0.14em]"
              style={{ color: 'var(--ink-strong)' }}
            >
              AI 章节伴读
            </span>
          </div>
          <span
            className="text-[10px] font-mono tabular-nums px-2 py-0.5 rounded-full"
            style={{
              backgroundColor:
                mood === 'dusk' ? 'rgba(240,156,82,0.14)' : 'rgba(184,59,38,0.1)',
              color: 'var(--accent)'
            }}
          >
            {roundedPct}% READ
          </span>
        </div>

        {/* Telemetry Metrics Strip */}
        <div className="grid grid-cols-3 gap-2 mb-3.5 text-center">
          <div
            className="rounded-xl py-1.5 px-1"
            style={{ backgroundColor: 'var(--surface-l1)', border: '1px solid var(--rule)' }}
          >
            <div className="text-xs font-mono font-semibold tabular-nums" style={{ color: 'var(--ink-strong)' }}>
              <RollingNumber value={`${intel.readMinutes}m`} duration={720} />
            </div>
            <div className="text-[10px] opacity-60">预计精读</div>
          </div>
          <div
            className="rounded-xl py-1.5 px-1"
            style={{ backgroundColor: 'var(--surface-l1)', border: '1px solid var(--rule)' }}
          >
            <div className="text-xs font-mono font-semibold tabular-nums" style={{ color: 'var(--ink-strong)' }}>
              {intel.charCount > 0 ? <RollingNumber value={intel.charCount > 1000 ? `${(intel.charCount / 1000).toFixed(1)}k` : intel.charCount} duration={760} /> : '—'}
            </div>
            <div className="text-[10px] opacity-60">全文字数</div>
          </div>
          <div
            className="rounded-xl py-1.5 px-1"
            style={{ backgroundColor: 'var(--surface-l1)', border: '1px solid var(--rule)' }}
          >
            <div className="text-xs font-mono font-semibold tabular-nums inline-flex items-center gap-0.5" style={{ color: 'var(--ink-strong)' }}>
              <Code2 className="w-3 h-3 opacity-70" />
              <RollingNumber value={intel.codeBlocks} duration={720} />
            </div>
            <div className="text-[10px] opacity-60">代码块</div>
          </div>
        </div>

        {/* Key Points */}
        {intel.keyPoints.length > 0 && (
          <ul className="space-y-2 mb-4">
            {intel.keyPoints.map((pt, i) => (
              <li
                key={i}
                className="text-xs leading-relaxed flex items-start gap-2"
                style={{ color: 'var(--ink)' }}
              >
                <span
                  className="mt-1.5 w-1.5 h-1.5 rounded-full shrink-0"
                  style={{ backgroundColor: 'var(--accent)' }}
                />
                <span className="line-clamp-3 opacity-90">{pt}</span>
              </li>
            ))}
          </ul>
        )}

        {/* Quick AI Actions */}
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onOpenAi}
            data-cursor="action"
            className="flex-1 inline-flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl text-[11px] font-print font-semibold tracking-wider transition hover:opacity-85"
            style={{
              backgroundColor: 'var(--ink)',
              color: 'var(--paper)'
            }}
          >
            <BrainCircuit className="w-3.5 h-3.5" />
            向 AI 追问
          </button>
          <button
            type="button"
            onClick={onCopyMarkdown}
            data-cursor="action"
            title="复制全文 Markdown 喂给任意 AI"
            className="inline-flex items-center justify-center gap-1 py-2 px-2.5 rounded-xl text-[11px] font-mono transition hover:border-[var(--accent)]"
            style={{
              border: '1px solid var(--rule-strong)',
              color: copiedMd ? '#22c55e' : 'var(--ink)'
            }}
          >
            {copiedMd ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
            <span>{copiedMd ? '已复制' : 'MD'}</span>
          </button>
          <a
            href={`/post/${encodeURIComponent(post.slug || post.id)}.md`}
            target="_blank"
            rel="noreferrer"
            title="打开纯文本 Markdown"
            className="inline-flex items-center justify-center p-2 rounded-xl transition hover:border-[var(--accent)]"
            style={{
              border: '1px solid var(--rule-strong)',
              color: 'var(--muted)'
            }}
          >
            <FileText className="w-3.5 h-3.5" />
          </a>
        </div>
      </div>
    </div>
  )
}
