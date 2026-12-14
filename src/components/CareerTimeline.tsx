'use client'

import { useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import { Briefcase, Calendar, Sparkles } from 'lucide-react'
import { getTextContent } from 'notion-utils'
import type { ExtendedRecordMap } from 'notion-types'
import type { WorldMood } from './CinemaWorld'

export interface TimelineEntry {
  id: string
  time: string
  company: string
  role: string
  details: string[]
}

export interface ExtractedTimeline {
  tableBlockId: string
  cleanTableId: string
  entries: TimelineEntry[]
}

/**
 * Automatically detects a Notion Simple Table in recordMap whose header row
 * represents a career/work experience timeline (e.g. 时间 | 公司 | 职位 | 经历).
 */
export function extractCareerTimeline(
  recordMap: ExtendedRecordMap | null
): ExtractedTimeline | null {
  if (!recordMap?.block) return null
  const blockMap = recordMap.block as Record<string, any>

  for (const [bid, entry] of Object.entries(blockMap)) {
    const b = entry?.value?.value || entry?.value
    if (!b || b.type !== 'table' || !Array.isArray(b.content) || b.content.length < 2) {
      continue
    }

    const colOrder: string[] = b.format?.table_block_column_order || []
    const getRowCells = (rowId: string): string[] => {
      const re = blockMap[rowId]
      const rb = re?.value?.value || re?.value
      if (!rb?.properties) return []
      const keys = colOrder.length > 0 ? colOrder : Object.keys(rb.properties)
      return keys.map((k) => getTextContent(rb.properties[k] || []).trim())
    }

    const headers = getRowCells(b.content[0])
    if (headers.length < 2) continue

    const timeIdx = headers.findIndex((h) => /时间|日期|年份|period|date|time|year/i.test(h))
    const companyIdx = headers.findIndex((h) =>
      /公司|组织|团队|单位|机构|company|org|team/i.test(h)
    )
    const roleIdx = headers.findIndex((h) =>
      /职位|岗位|角色|方向|头衔|role|title|position/i.test(h)
    )
    const detailIdx = headers.findIndex((h) =>
      /经历|内容|职责|成果|描述|亮点|简介|detail|desc|work|summary/i.test(h)
    )

    if (timeIdx === -1 || (companyIdx === -1 && roleIdx === -1 && detailIdx === -1)) {
      continue
    }

    const entries: TimelineEntry[] = []
    for (let i = 1; i < b.content.length; i++) {
      const rowId = b.content[i]
      const cells = getRowCells(rowId)
      const time = cells[timeIdx] || ''
      const company = companyIdx >= 0 ? cells[companyIdx] || '' : ''
      const role = roleIdx >= 0 ? cells[roleIdx] || '' : ''
      const rawDetail =
        detailIdx >= 0
          ? cells[detailIdx] || ''
          : cells
              .filter((_, idx) => idx !== timeIdx && idx !== companyIdx && idx !== roleIdx)
              .filter(Boolean)
              .join('\n')

      if (!time && !company && !role && !rawDetail) continue

      const details = rawDetail
        .split(/\n+/)
        .map((line) => line.replace(/^[-•·*]\s*/, '').trim())
        .filter(Boolean)

      entries.push({
        id: rowId,
        time,
        company,
        role,
        details
      })
    }

    if (entries.length > 0) {
      const rawId = String(b.id || bid)
      return {
        tableBlockId: rawId,
        cleanTableId: rawId.replace(/-/g, ''),
        entries
      }
    }
  }

  return null
}

interface CareerTimelineProps {
  timeline: ExtractedTimeline
  mood: WorldMood
}

function TimelineVisual({ entries, mood }: { entries: TimelineEntry[]; mood: WorldMood }) {
  const isDusk = mood === 'dusk'

  return (
    <div className="my-7 not-prose">
      <div
        className="relative pl-6 sm:pl-8 space-y-5"
        style={{
          borderLeft: '1.5px solid var(--rule-strong)'
        }}
      >
        {entries.map((item, idx) => {
          const isCurrent = idx === 0 && /至今|present|now|current/i.test(item.time)
          return (
            <div
              key={item.id}
              className="group relative rounded-[22px] p-5 sm:p-6 transition-all duration-300 hover:-translate-y-0.5"
              style={{
                border: '1px solid var(--rule)',
                backgroundColor: isDusk
                  ? 'rgba(255, 255, 255, 0.03)'
                  : 'rgba(255, 255, 255, 0.48)',
                backdropFilter: 'blur(12px)',
                WebkitBackdropFilter: 'blur(12px)'
              }}
            >
              {/* Luminous Timeline Node */}
              <span
                className="absolute -left-[31px] sm:-left-[39px] top-6 w-3 h-3 rounded-full transition-transform duration-300 group-hover:scale-125"
                style={{
                  backgroundColor: isCurrent ? 'var(--accent)' : 'var(--ink-strong)',
                  boxShadow: isCurrent
                    ? '0 0 0 4px rgba(184, 59, 38, 0.16), 0 0 12px var(--accent)'
                    : '0 0 0 3px var(--rule)'
                }}
              />

              {/* Top Meta Row: Time + Current Indicator */}
              <div className="flex flex-wrap items-center justify-between gap-2 mb-2.5">
                <span
                  className="inline-flex items-center gap-1.5 text-[11px] font-mono tracking-wider px-2.5 py-0.5 rounded-full"
                  style={{
                    color: 'var(--accent)',
                    backgroundColor: isDusk
                      ? 'rgba(240, 156, 82, 0.12)'
                      : 'rgba(184, 59, 38, 0.08)'
                  }}
                >
                  <Calendar className="w-3 h-3" />
                  {item.time || `阶段 ${String(idx + 1).padStart(2, '0')}`}
                </span>

                {isCurrent && (
                  <span
                    className="inline-flex items-center gap-1 text-[10px] font-mono uppercase tracking-[0.14em] px-2 py-0.5 rounded-full"
                    style={{
                      border: '1px solid var(--rule-strong)',
                      color: 'var(--muted)'
                    }}
                  >
                    <Sparkles className="w-2.5 h-2.5" style={{ color: 'var(--accent)' }} />
                    CURRENT
                  </span>
                )}
              </div>

              {/* Company & Role */}
              <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
                {item.company && (
                  <h3
                    className="font-print font-bold text-base sm:text-lg tracking-[0.04em]"
                    style={{ color: 'var(--ink-strong)' }}
                  >
                    {item.company}
                  </h3>
                )}
                {item.role && (
                  <span
                    className="inline-flex items-center gap-1 text-xs font-mono"
                    style={{ color: 'var(--muted)' }}
                  >
                    <Briefcase className="w-3 h-3 opacity-75" />
                    {item.role}
                  </span>
                )}
              </div>

              {/* Highlights / Description */}
              {item.details.length > 0 && (
                <div className="mt-3 space-y-1.5">
                  {item.details.length === 1 ? (
                    <p
                      className="text-sm leading-relaxed"
                      style={{ color: 'var(--ink)' }}
                    >
                      {item.details[0]}
                    </p>
                  ) : (
                    <ul className="space-y-1.5 text-sm leading-relaxed" style={{ color: 'var(--ink)' }}>
                      {item.details.map((line, i) => (
                        <li key={i} className="flex items-start gap-2">
                          <span
                            className="mt-2 w-1.5 h-1.5 rounded-full shrink-0 opacity-75"
                            style={{ backgroundColor: 'var(--accent)' }}
                          />
                          <span>{line}</span>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              )}
            </div>
          )
        })}
      </div>
    </div>
  )
}

/**
 * In-place replaces the matched Notion Simple Table inside NotionRenderer
 * with the vertical luminous timeline via a portal right before the hidden table.
 */
export default function CareerTimeline({ timeline, mood }: CareerTimelineProps) {
  const [hostEl, setHostEl] = useState<HTMLElement | null>(null)
  const [fallbackInline, setFallbackInline] = useState(false)

  useEffect(() => {
    const selector = `.notion-block-${timeline.cleanTableId}`
    let createdHost: HTMLDivElement | null = null

    const attach = (): boolean => {
      const target = document.querySelector(selector) as HTMLElement | null
      if (!target || !target.parentElement) return false
      target.style.display = 'none'

      const existing = target.previousElementSibling as HTMLElement | null
      if (existing && existing.dataset.careerTimelineHost === timeline.cleanTableId) {
        setHostEl(existing)
        return true
      }

      createdHost = document.createElement('div')
      createdHost.dataset.careerTimelineHost = timeline.cleanTableId
      target.parentElement.insertBefore(createdHost, target)
      setHostEl(createdHost)
      return true
    }

    if (attach()) {
      return () => {
        createdHost?.remove()
      }
    }

    const observer = new MutationObserver(() => {
      if (attach()) {
        observer.disconnect()
      }
    })
    observer.observe(document.body, { childList: true, subtree: true })

    const fallbackTimer = window.setTimeout(() => {
      if (!attach()) {
        setFallbackInline(true)
      }
    }, 1400)

    return () => {
      observer.disconnect()
      window.clearTimeout(fallbackTimer)
      createdHost?.remove()
    }
  }, [timeline.cleanTableId])

  if (hostEl) {
    return createPortal(<TimelineVisual entries={timeline.entries} mood={mood} />, hostEl)
  }

  if (fallbackInline) {
    return <TimelineVisual entries={timeline.entries} mood={mood} />
  }

  return null
}
