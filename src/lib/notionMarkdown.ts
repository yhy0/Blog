import { getDateValue, getTextContent, idToUuid } from 'notion-utils'
import type { ExtendedRecordMap } from 'notion-types'
import type { BlogPost, RadarSignal, SiteData, WorkItem } from './notion'
import type { CreatorStats } from './creatorStats'

function unwrapValue<T = any>(entry: any): T | undefined {
  if (!entry) return undefined
  if (entry.value && typeof entry.value === 'object' && 'value' in entry.value && entry.value.value) {
    return entry.value.value as T
  }
  return entry.value as T
}

function findBlockById(blockMap: Record<string, any>, id: string | undefined): any {
  if (!blockMap || !id) return undefined
  const clean = id.replace(/-/g, '')
  let uuid = id
  try {
    uuid = idToUuid(clean)
  } catch {
    // ignore
  }
  return unwrapValue(blockMap[id] || blockMap[uuid] || blockMap[clean])
}

export function normalizeCanonicalSiteUrl(raw?: string): string {
  const fallback = 'https://www.fireline.fun'
  const trimmed = (raw || '').trim()
  if (!trimmed) return fallback
  try {
    const parsed = new URL(trimmed.includes('://') ? trimmed : `https://${trimmed}`)
    if (parsed.hostname.toLowerCase() === 'fireline.fun') {
      parsed.protocol = 'https:'
      parsed.hostname = 'www.fireline.fun'
      parsed.port = ''
    }
    const path = parsed.pathname === '/' ? '' : parsed.pathname.replace(/\/+$/, '')
    return `${parsed.origin}${path}`
  } catch {
    return trimmed.replace(/\/+$/, '')
  }
}

export function getSiteBaseUrl(siteData?: SiteData): string {
  const raw =
    siteData?.config?.link ||
    process.env.NEXT_PUBLIC_LINK ||
    process.env.SITE_URL ||
    process.env.NEXT_PUBLIC_SITE_URL ||
    'https://www.fireline.fun'
  return normalizeCanonicalSiteUrl(raw)
}

export interface SsrArticleBlock {
  type: 'h2' | 'h3' | 'p' | 'li' | 'code' | 'quote'
  text: string
}

export function extractPlainTextFromMarkdown(markdown: string, maxLength = 145): string {
  if (!markdown) return ''
  let text = markdown
    // Remove YAML frontmatter
    .replace(/^---[\s\S]*?---\s*/, '')
    // Remove fenced code blocks
    .replace(/```[\s\S]*?```/g, ' ')
    // Remove images
    .replace(/!\[[^\]]*\]\([^)]*\)/g, ' ')
    // Replace links with anchor text
    .replace(/\[([^\]]+)\]\([^)]*\)/g, '$1')
    // Remove inline code backticks
    .replace(/`([^`]+)`/g, '$1')
    // Remove markdown headings / blockquote / list markers
    .replace(/^\s{0,3}(?:#{1,6}|>|[-*+]|\d+\.)\s+/gm, '')
    // Remove emphasis/strikethrough markers
    .replace(/[*_~]+/g, '')
    // Remove HTML tags
    .replace(/<[^>]+>/g, ' ')
    // Collapse whitespace
    .replace(/\s+/g, ' ')
    .trim()

  if (text.length <= maxLength) return text
  const sliced = text.slice(0, maxLength)
  const lastPunct = Math.max(
    sliced.lastIndexOf('。'),
    sliced.lastIndexOf('！'),
    sliced.lastIndexOf('？'),
    sliced.lastIndexOf('；'),
    sliced.lastIndexOf('. '),
    sliced.lastIndexOf('，')
  )
  if (lastPunct >= Math.floor(maxLength * 0.65)) {
    return sliced.slice(0, lastPunct + 1).trim()
  }
  return `${sliced.trimEnd()}…`
}

export function extractSsrArticleBlocks(
  recordMap: ExtendedRecordMap | null,
  rootPageId?: string
): SsrArticleBlock[] {
  const md = recordMapToMarkdown(recordMap, rootPageId)
  if (!md) return []

  const blocks: SsrArticleBlock[] = []
  const lines = md.split(/\r?\n/)
  let inCode = false
  let codeLines: string[] = []
  let paraLines: string[] = []

  const flushPara = () => {
    if (paraLines.length === 0) return
    const text = paraLines
      .join(' ')
      .replace(/!\[[^\]]*\]\([^)]*\)/g, '')
      .replace(/\[([^\]]+)\]\([^)]*\)/g, '$1')
      .replace(/\*\*([^*]+)\*\*/g, '$1')
      .replace(/__([^_]+)__/g, '$1')
      .replace(/`([^`]+)`/g, '$1')
      .replace(/\s+/g, ' ')
      .trim()
    if (text) blocks.push({ type: 'p', text })
    paraLines = []
  }

  for (const rawLine of lines) {
    const line = rawLine.trimEnd()
    if (line.trim().startsWith('```')) {
      flushPara()
      if (inCode) {
        const codeText = codeLines.join('\n').trim()
        if (codeText) blocks.push({ type: 'code', text: codeText })
        codeLines = []
        inCode = false
      } else {
        inCode = true
      }
      continue
    }

    if (inCode) {
      codeLines.push(rawLine)
      continue
    }

    const trimmed = line.trim()
    if (!trimmed) {
      flushPara()
      continue
    }

    if (trimmed === '---' || trimmed === '***') {
      flushPara()
      continue
    }

    const h2Match = trimmed.match(/^#{1,2}\s+(.+)$/)
    if (h2Match) {
      flushPara()
      blocks.push({ type: 'h2', text: h2Match[1].replace(/[*_`]/g, '').trim() })
      continue
    }

    const h3Match = trimmed.match(/^#{3,6}\s+(.+)$/)
    if (h3Match) {
      flushPara()
      blocks.push({ type: 'h3', text: h3Match[1].replace(/[*_`]/g, '').trim() })
      continue
    }

    const quoteMatch = trimmed.match(/^>\s*(.+)$/)
    if (quoteMatch) {
      flushPara()
      const qText = quoteMatch[1]
        .replace(/\[([^\]]+)\]\([^)]*\)/g, '$1')
        .replace(/[*_`]/g, '')
        .trim()
      if (qText) blocks.push({ type: 'quote', text: qText })
      continue
    }

    const liMatch = trimmed.match(/^(?:[-*+]|\d+\.)\s+(.+)$/)
    if (liMatch) {
      flushPara()
      const liText = liMatch[1]
        .replace(/!\[[^\]]*\]\([^)]*\)/g, '')
        .replace(/\[([^\]]+)\]\([^)]*\)/g, '$1')
        .replace(/\*\*([^*]+)\*\*/g, '$1')
        .replace(/`([^`]+)`/g, '$1')
        .trim()
      if (liText) blocks.push({ type: 'li', text: liText })
      continue
    }

    paraLines.push(trimmed)
  }

  flushPara()
  if (inCode && codeLines.length > 0) {
    const codeText = codeLines.join('\n').trim()
    if (codeText) blocks.push({ type: 'code', text: codeText })
  }

  return blocks
}

function yamlEscape(val: string): string {
  const s = String(val || '').replace(/\r?\n/g, ' ').trim()
  if (!s) return '""'
  if (/[:#[\]{},&*?|<>=!%@`'"\\]/.test(s) || /^\s|\s$/.test(s)) {
    return `"${s.replace(/\\/g, '\\\\').replace(/"/g, '\\"')}"`
  }
  return s
}

function mapBlockImageUrl(url: string | undefined, blockId: string): string {
  if (!url) return ''
  if (url.startsWith('/images')) return `https://www.notion.so${url}`
  if (url.startsWith('https://www.notion.so/image/')) return url
  if (url.startsWith('http://') || url.startsWith('https://')) {
    const isNotionAws =
      url.includes('s3.us-west-2.amazonaws.com') ||
      url.includes('prod-files-secure') ||
      url.includes('notion.so')
    if (isNotionAws) {
      return `https://www.notion.so/image/${encodeURIComponent(url.split('?')[0])}?table=block&id=${blockId}&cache=v2`
    }
    return url
  }
  return ''
}

/**
 * Converts Notion Decoration[] rich text into clean inline Markdown.
 */
export function richTextToMarkdown(decorations: any): string {
  if (!Array.isArray(decorations)) return ''
  const parts: string[] = []

  for (const item of decorations) {
    if (!Array.isArray(item) || item.length === 0) continue
    let text = String(item[0] ?? '')
    const formats: any[] = Array.isArray(item[1]) ? item[1] : []

    let linkUrl = ''
    let isCode = false
    let isBold = false
    let isItalic = false
    let isStrike = false
    let inlineEq = ''
    let inlineDate = ''

    for (const fmt of formats) {
      if (!Array.isArray(fmt) || fmt.length === 0) continue
      const code = fmt[0]
      if (code === 'a' && fmt[1]) linkUrl = String(fmt[1])
      else if (code === 'c') isCode = true
      else if (code === 'b') isBold = true
      else if (code === 'i') isItalic = true
      else if (code === 's') isStrike = true
      else if (code === 'e' && fmt[1]) inlineEq = String(fmt[1])
      else if (code === 'd' && fmt[1]?.start_date) inlineDate = String(fmt[1].start_date)
    }

    if (inlineEq) {
      parts.push(`$${inlineEq}$`)
      continue
    }
    if (inlineDate) {
      parts.push(inlineDate)
      continue
    }
    if (text === '‣' && !linkUrl) continue

    if (isCode) {
      text = `\`${text.replace(/`/g, '\\`')}\``
    } else {
      if (isBold) text = `**${text}**`
      if (isItalic) text = `*${text}*`
      if (isStrike) text = `~~${text}~~`
    }

    if (linkUrl) {
      text = `[${text || linkUrl}](${linkUrl})`
    }

    parts.push(text)
  }

  return parts.join('')
}

/**
 * Converts a Notion ExtendedRecordMap page into clean, readable Markdown.
 */
export function recordMapToMarkdown(
  recordMap: ExtendedRecordMap | null,
  rootBlockId?: string
): string {
  if (!recordMap || !recordMap.block) return ''
  const blockMap = recordMap.block as Record<string, any>
  const collectionMap = (recordMap.collection || {}) as Record<string, any>

  let root = rootBlockId ? findBlockById(blockMap, rootBlockId) : undefined
  if (!root) {
    for (const entry of Object.values(blockMap)) {
      const b = unwrapValue<any>(entry)
      if (b?.type === 'page') {
        root = b
        break
      }
    }
  }
  if (!root || !Array.isArray(root.content)) return ''

  const visited = new Set<string>()

  const renderChildren = (childIds: string[], depth: number): string => {
    const out: string[] = []
    let numCounter = 0

    for (const cid of childIds) {
      if (visited.has(cid)) continue
      visited.add(cid)

      const b = findBlockById(blockMap, cid)
      if (!b) continue

      const type = String(b.type || '')
      if (type !== 'numbered_list') numCounter = 0

      const indent = '  '.repeat(depth)
      const rich = richTextToMarkdown(b.properties?.title).trim()
      const plain = getTextContent(b.properties?.title || []).trim()
      const nestedIds: string[] = Array.isArray(b.content) ? b.content : []

      switch (type) {
        case 'header':
          if (rich) out.push(`# ${rich}`)
          break
        case 'sub_header':
          if (rich) out.push(`## ${rich}`)
          break
        case 'sub_sub_header':
          if (rich) out.push(`### ${rich}`)
          break
        case 'text':
        case 'paragraph':
          if (rich) out.push(`${indent}${rich}`)
          if (nestedIds.length > 0) {
            const sub = renderChildren(nestedIds, depth + 1)
            if (sub) out.push(sub)
          }
          break
        case 'bulleted_list': {
          if (rich) out.push(`${indent}- ${rich}`)
          if (nestedIds.length > 0) {
            const sub = renderChildren(nestedIds, depth + 1)
            if (sub) out.push(sub)
          }
          break
        }
        case 'numbered_list': {
          numCounter += 1
          if (rich) out.push(`${indent}${numCounter}. ${rich}`)
          if (nestedIds.length > 0) {
            const sub = renderChildren(nestedIds, depth + 1)
            if (sub) out.push(sub)
          }
          break
        }
        case 'to_do': {
          const checked = String(b.properties?.checked?.[0]?.[0] || '').toLowerCase() === 'yes'
          out.push(`${indent}- [${checked ? 'x' : ' '}] ${rich}`)
          if (nestedIds.length > 0) {
            const sub = renderChildren(nestedIds, depth + 1)
            if (sub) out.push(sub)
          }
          break
        }
        case 'quote': {
          const quoteLines = (rich || plain).split('\n').map((l) => `${indent}> ${l}`)
          if (quoteLines.length > 0) out.push(quoteLines.join('\n'))
          if (nestedIds.length > 0) {
            const sub = renderChildren(nestedIds, depth)
            if (sub) {
              out.push(
                sub
                  .split('\n')
                  .map((l) => `${indent}> ${l}`)
                  .join('\n')
              )
            }
          }
          break
        }
        case 'callout': {
          const icon = b.format?.page_icon && !String(b.format.page_icon).startsWith('http')
            ? `${b.format.page_icon} `
            : ''
          const bodyParts: string[] = []
          if (rich) bodyParts.push(`${icon}${rich}`)
          if (nestedIds.length > 0) {
            const sub = renderChildren(nestedIds, 0)
            if (sub) bodyParts.push(sub)
          }
          if (bodyParts.length > 0) {
            out.push(
              bodyParts
                .join('\n\n')
                .split('\n')
                .map((l) => `${indent}> ${l}`)
                .join('\n')
            )
          }
          break
        }
        case 'code': {
          const rawLang = getTextContent(b.properties?.language || []).trim().toLowerCase()
          const lang = rawLang === 'plain text' ? '' : rawLang.replace(/\s+/g, '-')
          const caption = richTextToMarkdown(b.properties?.caption).trim()
          const codeBody = getTextContent(b.properties?.title || [])
          out.push(`\`\`\`${lang}\n${codeBody}\n\`\`\``)
          if (caption) out.push(`*${caption}*`)
          break
        }
        case 'equation': {
          const expr = getTextContent(b.properties?.title || []).trim()
          if (expr) out.push(`$$\n${expr}\n$$`)
          break
        }
        case 'divider':
          out.push('---')
          break
        case 'image': {
          const rawSrc =
            b.format?.display_source ||
            getTextContent(b.properties?.source || []).trim()
          const imgUrl = mapBlockImageUrl(rawSrc, cid)
          const caption = getTextContent(b.properties?.caption || []).trim() || 'image'
          if (imgUrl) out.push(`![${caption}](${imgUrl})`)
          break
        }
        case 'bookmark':
        case 'embed':
        case 'video':
        case 'file':
        case 'pdf': {
          const link =
            getTextContent(b.properties?.link || []).trim() ||
            getTextContent(b.properties?.source || []).trim() ||
            b.format?.display_source ||
            ''
          const label =
            getTextContent(b.properties?.title || []).trim() ||
            getTextContent(b.properties?.caption || []).trim() ||
            link
          if (link) out.push(`[${label}](${link})`)
          break
        }
        case 'toggle': {
          if (rich) out.push(`${indent}**${rich}**`)
          if (nestedIds.length > 0) {
            const sub = renderChildren(nestedIds, depth + 1)
            if (sub) out.push(sub)
          }
          break
        }
        case 'table': {
          if (nestedIds.length > 0) {
            const colOrder: string[] = b.format?.table_block_column_order || []
            const rows: string[][] = []
            for (const rowId of nestedIds) {
              const rb = findBlockById(blockMap, rowId)
              if (!rb?.properties) continue
              const keys = colOrder.length > 0 ? colOrder : Object.keys(rb.properties)
              rows.push(
                keys.map((k) =>
                  richTextToMarkdown(rb.properties[k] || [])
                    .replace(/\|/g, '\\|')
                    .replace(/\r?\n/g, ' ')
                    .trim()
                )
              )
            }
            if (rows.length > 0) {
              const header = rows[0]
              const sep = header.map(() => '---')
              const lines = [
                `| ${header.join(' | ')} |`,
                `| ${sep.join(' | ')} |`,
                ...rows.slice(1).map((r) => `| ${r.join(' | ')} |`)
              ]
              out.push(lines.join('\n'))
            }
          }
          break
        }
        case 'column_list':
        case 'column':
        case 'synced_block':
        case 'transclusion_container': {
          if (nestedIds.length > 0) {
            const sub = renderChildren(nestedIds, depth)
            if (sub) out.push(sub)
          }
          break
        }
        case 'collection_view':
        case 'collection_view_page': {
          const colId = b.collection_id || b.format?.collection_pointer?.id
          if (colId) {
            const col = unwrapValue<any>(collectionMap[colId])
            const schema: Record<string, { name: string; type: string }> = col?.schema || {}
            const normCol = String(colId).replace(/-/g, '')
            const dbLines: string[] = []
            for (const entry of Object.values(blockMap)) {
              const row = unwrapValue<any>(entry)
              if (row?.type === 'page' && row?.parent_id && String(row.parent_id).replace(/-/g, '') === normCol) {
                const rowTitle = getTextContent(row.properties?.title || []).trim()
                if (!rowTitle) continue
                const extras: string[] = []
                for (const [k, rawV] of Object.entries(row.properties || {})) {
                  const s = schema[k]
                  if (!s || s.type === 'title') continue
                  const val =
                    s.type === 'date'
                      ? getDateValue(rawV as any)?.start_date || ''
                      : getTextContent(rawV as any).trim()
                  if (val) extras.push(`${s.name}: ${val}`)
                }
                dbLines.push(`- **${rowTitle}**${extras.length ? ` (${extras.join(' | ')})` : ''}`)
              }
            }
            if (dbLines.length > 0) out.push(dbLines.join('\n'))
          }
          break
        }
        case 'page': {
          if (plain && cid !== root.id) {
            out.push(`- ${plain}`)
          }
          break
        }
        default: {
          if (rich) out.push(`${indent}${rich}`)
          if (nestedIds.length > 0) {
            const sub = renderChildren(nestedIds, depth)
            if (sub) out.push(sub)
          }
        }
      }
    }

    return out.filter(Boolean).join('\n\n')
  }

  return renderChildren(root.content, 0).trim()
}

export function renderPostMarkdown(
  post: BlogPost,
  recordMap: ExtendedRecordMap | null,
  baseUrl: string
): string {
  const slugOrId = encodeURIComponent(post.slug || post.id)
  const htmlUrl = `${baseUrl}/post/${slugOrId}`
  const mdUrl = `${baseUrl}/post/${slugOrId}.md`
  const body = recordMapToMarkdown(recordMap, post.id)

  const fm: string[] = [
    '---',
    `title: ${yamlEscape(post.title)}`,
    `url: ${htmlUrl}`,
    `markdown_url: ${mdUrl}`,
    `type: ${yamlEscape(post.type || 'Post')}`,
    post.date ? `date: ${post.date}` : '',
    post.category ? `category: ${yamlEscape(post.category)}` : '',
    post.tags.length > 0 ? `tags: [${post.tags.map(yamlEscape).join(', ')}]` : '',
    post.summary ? `summary: ${yamlEscape(post.summary)}` : '',
    post.originPlatform ? `origin: ${yamlEscape(post.originPlatform)}` : '',
    post.externalUrl || post.wechatUrl ? `source_url: ${post.externalUrl || post.wechatUrl}` : '',
    '---'
  ].filter(Boolean)

  const sections: string[] = [fm.join('\n'), `# ${post.title}`]

  if (post.summary) {
    sections.push(`> ${post.summary}`)
  }

  if (body) {
    sections.push(body)
  } else if (post.externalUrl || post.wechatUrl) {
    sections.push(`原文发布于外部平台：[${post.externalUrl || post.wechatUrl}](${post.externalUrl || post.wechatUrl})`)
  } else {
    sections.push('_（该页面暂无正文内容）_')
  }

  return `${sections.join('\n\n')}\n`
}

export function renderWorksMarkdown(
  siteData: SiteData,
  creatorStats: CreatorStats,
  notionWorks: WorkItem[]
): string {
  const baseUrl = getSiteBaseUrl(siteData)
  const lines: string[] = [
    '---',
    `title: ${yamlEscape(`开源作品陈列柜 · ${siteData.config.title || '剑仙'}`)}`,
    `url: ${baseUrl}/works`,
    `markdown_url: ${baseUrl}/works.md`,
    `updated_at: ${siteData.fetchedAt}`,
    '---',
    '',
    `# 开源作品陈列柜 · ${siteData.config.title || '剑仙'}`,
    '',
    `> 收录公开维护的开源安全工具、AI Agent 与工程实践项目。GitHub 累计 ${creatorStats.github.totalStars} Stars · ${creatorStats.github.publicRepos} 个公开仓库 · ${creatorStats.github.totalForks} Forks。`,
    ''
  ]

  if (notionWorks.length > 0) {
    lines.push(`## 精选与编排作品 (${notionWorks.length})`, '')
    for (const w of notionWorks) {
      lines.push(`### ${w.title}${w.featured ? ' ★' : ''}`)
      const meta: string[] = []
      if (w.category) meta.push(`分类: ${w.category}`)
      if (w.status) meta.push(`状态: ${w.status}`)
      if (w.tags.length > 0) meta.push(`标签: ${w.tags.join(', ')}`)
      if (meta.length > 0) lines.push(`- ${meta.join(' | ')}`)
      if (w.summary) lines.push(`- 简介: ${w.summary}`)
      if (w.githubUrl) lines.push(`- GitHub: ${w.githubUrl}`)
      if (w.demoUrl) lines.push(`- 站点 / 演示: ${w.demoUrl}`)
      else if (/github\.com\/yhy0\/FinderX(?:\.git)?\/?$/i.test(w.githubUrl))
        lines.push('- 站点 / 演示: [Finder X 官网](https://finderx.fireline.fun/)')
      if (w.hasDetailPage) lines.push(`- 详情 Markdown: ${baseUrl}/post/${encodeURIComponent(w.slug || w.id)}.md`)
      lines.push('')
    }
  }

  if (creatorStats.github.topRepos.length > 0) {
    lines.push(`## GitHub 热门公开仓库 (${creatorStats.github.topRepos.length})`, '')
    for (const r of creatorStats.github.topRepos) {
      lines.push(
        `- **[${r.name}](${r.url})** (★ ${r.stars}${r.language ? ` · ${r.language}` : ''})${r.description ? ` — ${r.description}` : ''}`
      )
    }
    lines.push('')
  }

  return `${lines.join('\n').trim()}\n`
}

export function renderRadarMarkdown(
  siteData: SiteData,
  signals: RadarSignal[]
): string {
  const baseUrl = getSiteBaseUrl(siteData)
  const lines: string[] = [
    '---',
    `title: ${yamlEscape(`观澜雷达 · 信息流 · ${siteData.config.title || '剑仙'}`)}`,
    `url: ${baseUrl}/radar`,
    `markdown_url: ${baseUrl}/radar.md`,
    `count: ${signals.length}`,
    `updated_at: ${new Date().toISOString()}`,
    '---',
    '',
    `# 观澜雷达 · 安全与 AI 信息流`,
    '',
    '> 每日累积的安全与 AI 前沿情报：精选论文、X 深度帖与热点漏洞事件，按时间倒序排列。',
    ''
  ]

  if (signals.length === 0) {
    lines.push('_当前暂无已发布的信息流条目。_')
    return `${lines.join('\n')}\n`
  }

  const byDate = new Map<string, RadarSignal[]>()
  for (const s of signals) {
    const key = s.date || '近期'
    const arr = byDate.get(key) || []
    arr.push(s)
    byDate.set(key, arr)
  }

  for (const [date, items] of Array.from(byDate.entries())) {
    lines.push(`## ${date} (${items.length})`, '')
    for (const sig of items) {
      lines.push(`### ${sig.title}`)
      const meta = [
        `类型: ${sig.categoryLabel}`,
        `重要度: ${sig.priorityLabel}`,
        sig.source ? `来源: ${sig.source}` : '',
        sig.tags.length > 0 ? `标签: ${sig.tags.join(', ')}` : ''
      ].filter(Boolean)
      lines.push(`- ${meta.join(' | ')}`)
      if (sig.url) lines.push(`- 原文链接: ${sig.url}`)
      if (sig.summary) {
        lines.push('')
        lines.push(sig.summary)
      }
      if (sig.comment) {
        lines.push('')
        lines.push(`> **Grok 简评**：${sig.comment}`)
      }
      lines.push('')
    }
  }

  return `${lines.join('\n').trim()}\n`
}

export function renderHomeMarkdown(
  siteData: SiteData,
  creatorStats: CreatorStats,
  radarSignals: RadarSignal[]
): string {
  const baseUrl = getSiteBaseUrl(siteData)
  const cfg = siteData.config
  const lines: string[] = [
    '---',
    `title: ${yamlEscape(cfg.title || '剑仙')}`,
    `url: ${baseUrl}`,
    `markdown_url: ${baseUrl}/index.md`,
    `llms_txt: ${baseUrl}/llms.txt`,
    `llms_full_txt: ${baseUrl}/llms-full.txt`,
    `updated_at: ${siteData.fetchedAt}`,
    '---',
    '',
    `# ${cfg.title || '剑仙'}`,
    '',
    `> ${cfg.bio || cfg.description || '修道之初，谁不想当剑仙 — 安全研究、AI Agent 与开源工程实践博客。'}`,
    '',
    '## 站点导航 (Markdown 原文入口)',
    `- 站点导览 (llms.txt): ${baseUrl}/llms.txt`,
    `- 全站聚合全文 (llms-full.txt): ${baseUrl}/llms-full.txt`,
    `- 开源作品陈列柜: ${baseUrl}/works.md`,
    `- 观澜雷达 · 信息流: ${baseUrl}/radar.md`,
    ...siteData.pages
      .filter((pg) => !pg.externalUrl)
      .map((pg) => `- ${pg.title}: ${baseUrl}/post/${encodeURIComponent(pg.slug || pg.id)}.md`),
    ...siteData.pages
      .filter((pg) => Boolean(pg.externalUrl))
      .map((pg) => `- ${pg.title} (外链): ${pg.externalUrl}`),
    '',
    '## 创作者档案与数据',
    cfg.github ? `- GitHub: ${cfg.github} (${creatorStats.github.totalStars} Stars · ${creatorStats.github.publicRepos} 公开仓库)` : '',
    cfg.social.xUrl ? `- X (Twitter): ${cfg.social.xUrl}` : '',
    cfg.social.wechatName ? `- 微信公众号: ${cfg.social.wechatName}${cfg.social.wechatDesc ? ` — ${cfg.social.wechatDesc}` : ''}` : '',
    '',
    `## 全部文章 (${siteData.posts.length})`,
    ...siteData.posts.map((p) => {
      const mdLink = `${baseUrl}/post/${encodeURIComponent(p.slug || p.id)}.md`
      const tags = p.tags.length > 0 ? ` [${p.tags.join(', ')}]` : ''
      return `- [${p.title}](${mdLink}) (${p.date} · ${p.category})${tags}${p.summary ? ` — ${p.summary}` : ''}`
    }),
    ''
  ].filter((l) => l !== undefined)

  if (radarSignals.length > 0) {
    lines.push(`## 最新信息流 (${Math.min(radarSignals.length, 8)} / ${radarSignals.length})`)
    for (const sig of radarSignals.slice(0, 8)) {
      lines.push(
        `- **[${sig.categoryLabel}] ${sig.title}** (${sig.date}${sig.source ? ` · ${sig.source}` : ''})${sig.url ? ` — [原文](${sig.url})` : ''}`
      )
    }
    lines.push('')
  }

  return `${lines.filter((line, idx, arr) => !(line === '' && arr[idx - 1] === '')).join('\n').trim()}\n`
}

export function renderLlmsTxt(
  siteData: SiteData,
  notionWorks: WorkItem[],
  signals: RadarSignal[]
): string {
  const baseUrl = getSiteBaseUrl(siteData)
  const cfg = siteData.config
  const lines: string[] = [
    `# ${cfg.title || '剑仙'}`,
    '',
    `> ${cfg.bio || cfg.description || '修道之初，谁不想当剑仙 — 剑仙的安全研究、AI Agent 与开源工程博客，支持原生态 Markdown 内容协商（Accept: text/markdown 或任意页面加 .md 后缀）。'}`,
    '',
    '## AI / Agent 专用入口',
    `- [全站 Markdown 首页](${baseUrl}/index.md): 站点简介、创作者档案、文章与最新动态索引`,
    `- [全站聚合全文 llms-full.txt](${baseUrl}/llms-full.txt): 单文件包含关于页、全部开源作品、最新信息流与文章目录`,
    `- [开源作品陈列柜 (Markdown)](${baseUrl}/works.md): 收录 ${notionWorks.length} 个精选开源项目及 GitHub 实时数据`,
    `- [观澜雷达 · 信息流 (Markdown)](${baseUrl}/radar.md): 实时同步的 ${signals.length} 条安全论文、X 深度文章与热点事件`,
    `- [RSS 订阅源](${baseUrl}/rss.xml): 全站文章 XML Feed`,
    ''
  ]

  const internalPages = siteData.pages.filter((p) => !p.externalUrl)
  if (internalPages.length > 0) {
    lines.push('## 独立页面与个人介绍')
    for (const pg of internalPages) {
      lines.push(`- [${pg.title}](${baseUrl}/post/${encodeURIComponent(pg.slug || pg.id)}.md)`)
    }
    lines.push('')
  }

  if (notionWorks.length > 0) {
    lines.push(`## 开源作品 (${notionWorks.length})`)
    for (const w of notionWorks) {
      const link = w.githubUrl || w.demoUrl || `${baseUrl}/works.md`
      const finderSite =
        /github\.com\/yhy0\/FinderX(?:\.git)?\/?$/i.test(w.githubUrl) && !w.demoUrl
          ? ' [Finder X 官网](https://finderx.fireline.fun/)'
          : ''
      lines.push(`- [${w.title}](${link}) (${w.category})${w.summary ? `: ${w.summary}` : ''}${finderSite}`)
    }
    lines.push('')
  }

  lines.push(`## 博客文章 (${siteData.posts.length})`)
  for (const p of siteData.posts) {
    const slugOrId = encodeURIComponent(p.slug || p.id)
    lines.push(
      `- [${p.title}](${baseUrl}/post/${slugOrId}.md) (${p.date} · ${p.category})${p.summary ? `: ${p.summary}` : ''}`
    )
  }

  return `${lines.join('\n').trim()}\n`
}

export function renderLlmsFullTxt(
  siteData: SiteData,
  creatorStats: CreatorStats,
  notionWorks: WorkItem[],
  signals: RadarSignal[],
  aboutMarkdown?: string
): string {
  const baseUrl = getSiteBaseUrl(siteData)
  const sections: string[] = [
    renderHomeMarkdown(siteData, creatorStats, signals).trim()
  ]

  if (aboutMarkdown) {
    sections.push(`---\n\n## 关于作者（全文）\n\n${aboutMarkdown.trim()}`)
  }

  sections.push(`---\n\n${renderWorksMarkdown(siteData, creatorStats, notionWorks).replace(/^---[\s\S]*?---\s*/, '').trim()}`)
  sections.push(`---\n\n${renderRadarMarkdown(siteData, signals.slice(0, 30)).replace(/^---[\s\S]*?---\s*/, '').trim()}`)
  sections.push(
    `---\n\n## 获取单篇文章完整 Markdown\n\n任意文章页均可通过在 URL 后追加 \`.md\` 或携带 HTTP Header \`Accept: text/markdown\` 直接获取完整 Markdown 原文，例如：\n` +
      siteData.posts
        .slice(0, 5)
        .map((p) => `- ${baseUrl}/post/${encodeURIComponent(p.slug || p.id)}.md`)
        .join('\n')
  )

  return `${sections.join('\n\n')}\n`
}
