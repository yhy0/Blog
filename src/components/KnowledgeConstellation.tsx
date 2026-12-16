'use client'

import { useEffect, useMemo, useRef, useState } from 'react'
import { BrainCircuit, Compass, RotateCcw, Sparkles } from 'lucide-react'
import type { BlogPost, SiteData } from '@/lib/notion'
import type { WorldMood } from './CinemaWorld'
import RollingNumber from './RollingNumber'

interface KnowledgeConstellationProps {
  siteData: SiteData
  mood: WorldMood
  selectedCategory: string
  onSelectCategory: (cat: string) => void
  onSelectTag: (tag: string) => void
  onOpenPost: (post: BlogPost) => void
  onOpenAi: () => void
}

type NodeKind = 'core' | 'category' | 'tag' | 'post'

interface GraphNode {
  id: string
  label: string
  kind: NodeKind
  count?: number
  post?: BlogPost
  x: number
  y: number
  vx: number
  vy: number
  baseX: number
  baseY: number
  radius: number
  phase: number
}

interface GraphEdge {
  source: number
  target: number
  weight: number
}

export default function KnowledgeConstellation({
  siteData,
  mood,
  selectedCategory,
  onSelectCategory,
  onSelectTag,
  onOpenPost,
  onOpenAi
}: KnowledgeConstellationProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const containerRef = useRef<HTMLDivElement>(null)
  const [hoveredNode, setHoveredNode] = useState<GraphNode | null>(null)
  const [collapsed, setCollapsed] = useState(false)
  const [resetTick, setResetTick] = useState(0)

  const hoveredIdRef = useRef<string | null>(null)
  const dragIdxRef = useRef<number | null>(null)
  const pointerRef = useRef<{ x: number; y: number; down: boolean }>({ x: -999, y: -999, down: false })

  // Build deterministic constellation topology from real Notion categories, tags, and top posts
  const topology = useMemo(() => {
    const nodes: Omit<GraphNode, 'x' | 'y' | 'vx' | 'vy' | 'baseX' | 'baseY'>[] = []
    const edges: GraphEdge[] = []

    // 0: Central core node
    nodes.push({
      id: 'core',
      label: '剑仙知识库',
      kind: 'core',
      count: siteData.totalCount,
      radius: 11,
      phase: 0
    })

    const topCats = siteData.categories.slice(0, 6)
    const catIndexMap = new Map<string, number>()
    topCats.forEach((cat, idx) => {
      const nIdx = nodes.length
      catIndexMap.set(cat.name, nIdx)
      nodes.push({
        id: `cat:${cat.name}`,
        label: cat.name,
        kind: 'category',
        count: cat.count,
        radius: Math.min(9.5, 6 + Math.sqrt(cat.count) * 1.15),
        phase: idx * 1.1
      })
      edges.push({ source: 0, target: nIdx, weight: 1 })
    })

    const topTags = siteData.tags.slice(0, 8)
    const tagIndexMap = new Map<string, number>()
    topTags.forEach((tag, idx) => {
      const nIdx = nodes.length
      tagIndexMap.set(tag.name, nIdx)
      nodes.push({
        id: `tag:${tag.name}`,
        label: `#${tag.name}`,
        kind: 'tag',
        count: tag.count,
        radius: Math.min(7.5, 4.5 + Math.sqrt(tag.count) * 0.8),
        phase: idx * 0.85 + 2.1
      })
      // Connect tag to most common category among posts having this tag
      const catCounts = new Map<string, number>()
      siteData.posts.forEach((p) => {
        if (p.tags.includes(tag.name) && catIndexMap.has(p.category)) {
          catCounts.set(p.category, (catCounts.get(p.category) || 0) + 1)
        }
      })
      const bestCat = Array.from(catCounts.entries()).sort((a, b) => b[1] - a[1])[0]?.[0]
      if (bestCat && catIndexMap.has(bestCat)) {
        edges.push({ source: catIndexMap.get(bestCat)!, target: nIdx, weight: 0.72 })
      } else {
        edges.push({ source: 0, target: nIdx, weight: 0.45 })
      }
    })

    const samplePosts = siteData.posts.slice(0, 8)
    samplePosts.forEach((post, idx) => {
      const nIdx = nodes.length
      nodes.push({
        id: `post:${post.id}`,
        label: post.title.length > 16 ? `${post.title.slice(0, 15)}…` : post.title,
        kind: 'post',
        post,
        radius: 4.5,
        phase: idx * 0.95 + 4.0
      })
      const catIdx = catIndexMap.get(post.category)
      if (catIdx !== undefined) {
        edges.push({ source: catIdx, target: nIdx, weight: 0.55 })
      } else {
        edges.push({ source: 0, target: nIdx, weight: 0.4 })
      }
      // Also link to first matching top tag
      const firstTag = post.tags.find((t) => tagIndexMap.has(t))
      if (firstTag) {
        edges.push({ source: tagIndexMap.get(firstTag)!, target: nIdx, weight: 0.35 })
      }
    })

    return { nodes, edges }
  }, [siteData.categories, siteData.tags, siteData.posts, siteData.totalCount])

  useEffect(() => {
    if (collapsed) return
    const canvas = canvasRef.current
    const container = containerRef.current
    if (!canvas || !container) return

    const ctx = canvas.getContext('2d')
    if (!ctx) return

    let width = container.clientWidth || 800
    let height = 310
    const dpr = Math.min(window.devicePixelRatio || 1, 2)

    const resize = () => {
      width = container.clientWidth || 800
      height = width < 640 ? 270 : 320
      canvas.width = Math.floor(width * dpr)
      canvas.height = Math.floor(height * dpr)
      canvas.style.width = `${width}px`
      canvas.style.height = `${height}px`
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    }
    resize()

    // Position nodes in 3 concentric orbital rings
    const cx = width * 0.5
    const cy = height * 0.5
    const rx1 = Math.min(width * 0.23, 175)
    const ry1 = height * 0.27
    const rx2 = Math.min(width * 0.37, 305)
    const ry2 = height * 0.38
    const rx3 = Math.min(width * 0.44, 385)
    const ry3 = height * 0.41

    const catNodes = topology.nodes.filter((n) => n.kind === 'category')
    const tagNodes = topology.nodes.filter((n) => n.kind === 'tag')
    const postNodes = topology.nodes.filter((n) => n.kind === 'post')

    let catCursor = 0
    let tagCursor = 0
    let postCursor = 0

    const simNodes: GraphNode[] = topology.nodes.map((n) => {
      let bx = cx
      let by = cy
      if (n.kind === 'category') {
        const angle = (catCursor / Math.max(catNodes.length, 1)) * Math.PI * 2 - Math.PI / 2
        bx = cx + Math.cos(angle) * rx1
        by = cy + Math.sin(angle) * ry1
        catCursor++
      } else if (n.kind === 'tag') {
        const angle = (tagCursor / Math.max(tagNodes.length, 1)) * Math.PI * 2 + 0.32
        bx = cx + Math.cos(angle) * rx2
        by = cy + Math.sin(angle) * ry2
        tagCursor++
      } else if (n.kind === 'post') {
        const angle = (postCursor / Math.max(postNodes.length, 1)) * Math.PI * 2 + 0.72
        bx = cx + Math.cos(angle) * rx3
        by = cy + Math.sin(angle) * ry3
        postCursor++
      }
      return {
        ...n,
        x: bx,
        y: by,
        baseX: bx,
        baseY: by,
        vx: 0,
        vy: 0
      }
    })

    // Palette per mood
    const isDark = mood === 'dusk'
    const accent = mood === 'dusk' ? '#f09c52' : mood === 'sumi' ? '#2563eb' : '#b83b26'
    const accentRgb = mood === 'dusk' ? '240, 156, 82' : mood === 'sumi' ? '37, 99, 235' : '184, 59, 38'
    const inkRgb = isDark ? '233, 236, 242' : '24, 32, 30'

    const getLocalPos = (e: PointerEvent) => {
      const rect = canvas.getBoundingClientRect()
      return { x: e.clientX - rect.left, y: e.clientY - rect.top }
    }

    const findNodeAt = (x: number, y: number): number => {
      for (let i = simNodes.length - 1; i >= 0; i--) {
        const n = simNodes[i]
        const dx = n.x - x
        const dy = n.y - y
        const hitR = Math.max(n.radius + 10, 16)
        if (dx * dx + dy * dy <= hitR * hitR) return i
      }
      return -1
    }

    let movedWhileDown = false
    const onPointerMove = (e: PointerEvent) => {
      const pos = getLocalPos(e)
      pointerRef.current.x = pos.x
      pointerRef.current.y = pos.y
      if (dragIdxRef.current !== null) {
        movedWhileDown = true
        const n = simNodes[dragIdxRef.current]
        n.x = Math.max(24, Math.min(width - 24, pos.x))
        n.y = Math.max(24, Math.min(height - 24, pos.y))
        n.vx = 0
        n.vy = 0
        return
      }
      const hit = findNodeAt(pos.x, pos.y)
      const nextNode = hit >= 0 ? simNodes[hit] : null
      const nextId = nextNode?.id || null
      if (nextId !== hoveredIdRef.current) {
        hoveredIdRef.current = nextId
        setHoveredNode(nextNode ? { ...nextNode } : null)
        canvas.style.cursor = nextNode ? 'pointer' : 'grab'
      }
    }

    const onPointerDown = (e: PointerEvent) => {
      const pos = getLocalPos(e)
      pointerRef.current.down = true
      movedWhileDown = false
      const hit = findNodeAt(pos.x, pos.y)
      if (hit >= 0) {
        dragIdxRef.current = hit
        canvas.style.cursor = 'grabbing'
      }
    }

    const onPointerUp = () => {
      const dragged = dragIdxRef.current
      dragIdxRef.current = null
      pointerRef.current.down = false
      canvas.style.cursor = hoveredIdRef.current ? 'pointer' : 'grab'
      if (dragged !== null && !movedWhileDown) {
        const node = simNodes[dragged]
        if (node.kind === 'category') {
          onSelectCategory(node.label)
        } else if (node.kind === 'tag') {
          onSelectTag(node.label.replace(/^#/, ''))
        } else if (node.kind === 'post' && node.post) {
          onOpenPost(node.post)
        } else if (node.kind === 'core') {
          onOpenAi()
        }
      }
    }

    const onPointerLeave = () => {
      dragIdxRef.current = null
      pointerRef.current.down = false
      hoveredIdRef.current = null
      setHoveredNode(null)
    }

    canvas.addEventListener('pointermove', onPointerMove)
    canvas.addEventListener('pointerdown', onPointerDown)
    window.addEventListener('pointerup', onPointerUp)
    canvas.addEventListener('pointerleave', onPointerLeave)
    window.addEventListener('resize', resize)

    let rafId = 0
    let t = 0

    const tick = () => {
      t += 0.016
      ctx.clearRect(0, 0, width, height)

      // Subtle concentric radar guide rings
      ctx.save()
      ctx.strokeStyle = `rgba(${inkRgb}, ${isDark ? 0.06 : 0.07})`
      ctx.lineWidth = 1
      ctx.setLineDash([3, 6])
      ;[
        [rx1, ry1],
        [rx2, ry2],
        [rx3, ry3]
      ].forEach(([rx, ry]) => {
        ctx.beginPath()
        ctx.ellipse(width * 0.5, height * 0.5, rx, ry, 0, 0, Math.PI * 2)
        ctx.stroke()
      })
      ctx.restore()

      // Spring-force physics with gentle orbital breathing
      for (let i = 0; i < simNodes.length; i++) {
        if (dragIdxRef.current === i) continue
        const n = simNodes[i]
        const orbitX = n.kind === 'core' ? 0 : Math.cos(t * 0.55 + n.phase) * 7
        const orbitY = n.kind === 'core' ? 0 : Math.sin(t * 0.48 + n.phase) * 5
        const tx = n.baseX + orbitX
        const ty = n.baseY + orbitY
        n.vx = (n.vx + (tx - n.x) * 0.045) * 0.84
        n.vy = (n.vy + (ty - n.y) * 0.045) * 0.84
        n.x += n.vx
        n.y += n.vy
      }

      // Edge spring coupling when dragging
      if (dragIdxRef.current !== null) {
        const dIdx = dragIdxRef.current
        for (const e of topology.edges) {
          if (e.source === dIdx || e.target === dIdx) {
            const other = simNodes[e.source === dIdx ? e.target : e.source]
            const dragged = simNodes[dIdx]
            other.vx += (dragged.x - other.x) * 0.008
            other.vy += (dragged.y - other.y) * 0.008
          }
        }
      }

      // Determine active highlight set
      const activeId = hoveredIdRef.current
      const connectedIndices = new Set<number>()
      if (activeId) {
        const aIdx = simNodes.findIndex((n) => n.id === activeId)
        if (aIdx >= 0) {
          connectedIndices.add(aIdx)
          topology.edges.forEach((e) => {
            if (e.source === aIdx) connectedIndices.add(e.target)
            if (e.target === aIdx) connectedIndices.add(e.source)
          })
        }
      }

      // Draw edges
      for (const e of topology.edges) {
        const a = simNodes[e.source]
        const b = simNodes[e.target]
        const highlighted =
          activeId !== null && connectedIndices.has(e.source) && connectedIndices.has(e.target)
        const dimmed = activeId !== null && !highlighted

        ctx.beginPath()
        ctx.moveTo(a.x, a.y)
        ctx.lineTo(b.x, b.y)
        ctx.strokeStyle = highlighted
          ? `rgba(${accentRgb}, 0.78)`
          : `rgba(${inkRgb}, ${dimmed ? 0.04 : isDark ? 0.16 : 0.14})`
        ctx.lineWidth = highlighted ? 1.5 : 0.9
        ctx.stroke()

        // Traveling signal pulse along highlighted edges
        if (highlighted) {
          const p = (t * 0.7 + e.source * 0.17) % 1
          const px = a.x + (b.x - a.x) * p
          const py = a.y + (b.y - a.y) * p
          ctx.beginPath()
          ctx.arc(px, py, 2.2, 0, Math.PI * 2)
          ctx.fillStyle = accent
          ctx.fill()
        }
      }

      // Draw nodes + crisp labels
      for (let i = 0; i < simNodes.length; i++) {
        const n = simNodes[i]
        const isHovered = activeId === n.id
        const isConnected = connectedIndices.has(i)
        const isSelectedCat = n.kind === 'category' && n.label === selectedCategory
        const dimmed = activeId !== null && !isConnected

        // Outer glow halo
        if (n.kind === 'core' || n.kind === 'category' || isHovered || isSelectedCat) {
          const haloR = n.radius * (isHovered ? 3.2 : 2.3)
          const grad = ctx.createRadialGradient(n.x, n.y, n.radius * 0.3, n.x, n.y, haloR)
          grad.addColorStop(
            0,
            `rgba(${accentRgb}, ${isHovered || isSelectedCat ? 0.45 : n.kind === 'core' ? 0.34 : 0.18})`
          )
          grad.addColorStop(1, `rgba(${accentRgb}, 0)`)
          ctx.beginPath()
          ctx.arc(n.x, n.y, haloR, 0, Math.PI * 2)
          ctx.fillStyle = grad
          ctx.fill()
        }

        // Node circle
        ctx.beginPath()
        ctx.arc(n.x, n.y, n.radius * (isHovered ? 1.25 : 1), 0, Math.PI * 2)
        if (n.kind === 'core' || isHovered || isSelectedCat) {
          ctx.fillStyle = accent
        } else if (n.kind === 'category') {
          ctx.fillStyle = `rgba(${accentRgb}, ${dimmed ? 0.25 : 0.85})`
        } else if (n.kind === 'tag') {
          ctx.fillStyle = `rgba(${inkRgb}, ${dimmed ? 0.18 : 0.72})`
        } else {
          ctx.fillStyle = `rgba(${inkRgb}, ${dimmed ? 0.14 : 0.48})`
        }
        ctx.fill()

        // Label
        const showLabel =
          n.kind === 'core' || n.kind === 'category' || isHovered || isConnected || n.kind === 'tag'
        if (showLabel) {
          ctx.font =
            n.kind === 'core' || n.kind === 'category'
              ? '600 11.5px "Songti SC", "Noto Serif CJK SC", serif'
              : '500 10.5px ui-monospace, SFMono-Regular, Menlo, monospace'
          ctx.textAlign = 'center'
          ctx.fillStyle = isHovered || isSelectedCat
            ? accent
            : `rgba(${inkRgb}, ${dimmed ? 0.22 : n.kind === 'post' ? 0.85 : 0.82})`
          ctx.fillText(n.label, n.x, n.y + n.radius + 14)
        }
      }

      rafId = requestAnimationFrame(tick)
    }

    rafId = requestAnimationFrame(tick)

    return () => {
      cancelAnimationFrame(rafId)
      canvas.removeEventListener('pointermove', onPointerMove)
      canvas.removeEventListener('pointerdown', onPointerDown)
      window.removeEventListener('pointerup', onPointerUp)
      canvas.removeEventListener('pointerleave', onPointerLeave)
      window.removeEventListener('resize', resize)
    }
  }, [
    collapsed,
    mood,
    topology,
    selectedCategory,
    resetTick,
    onSelectCategory,
    onSelectTag,
    onOpenPost,
    onOpenAi
  ])

  if (siteData.posts.length === 0) return null

  return (
    <section className="max-w-6xl mx-auto px-4 sm:px-8 mb-10">
      <div className="mac-glass rounded-[28px] overflow-hidden">
        {/* Header Bar */}
        <div
          className="relative z-10 px-5 sm:px-7 py-4 flex flex-wrap items-center justify-between gap-3"
          style={{ borderBottom: collapsed ? 'none' : '1px solid var(--rule)' }}
        >
          <div className="flex items-center gap-3">
            <span
              className="w-8 h-8 rounded-xl flex items-center justify-center"
              style={{
                backgroundColor:
                  mood === 'dusk' ? 'rgba(240,156,82,0.14)' : 'rgba(184,59,38,0.1)',
                border: '1px solid var(--rule-strong)'
              }}
            >
              <Compass className="w-4 h-4" style={{ color: 'var(--accent)' }} />
            </span>
            <div>
              <div className="flex items-center gap-2">
                <span
                  className="font-print font-bold text-sm sm:text-base tracking-[0.1em]"
                  style={{ color: 'var(--ink-strong)' }}
                >
                  AI 知识星图 · 语义拓扑
                </span>
                <span
                  className="hidden sm:inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-mono"
                  style={{
                    color: 'var(--accent)',
                    border: '1px solid var(--rule-strong)'
                  }}
                >
                  <RollingNumber value={topology.nodes.length} duration={720} /> NODES · <RollingNumber value={topology.edges.length} duration={720} /> LINKS
                </span>
              </div>
              <p className="text-[11px] font-mono opacity-65 mt-0.5">
                拖拽节点感受物理联动 · 点击专栏或标签直接筛选下方文稿流
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onOpenAi}
              data-cursor="action"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-[11px] font-print font-semibold tracking-wider transition hover:opacity-85"
              style={{
                backgroundColor: 'var(--ink)',
                color: 'var(--paper)'
              }}
            >
              <BrainCircuit className="w-3.5 h-3.5" />
              AI 观澜问答
            </button>
            {!collapsed && (
              <button
                type="button"
                onClick={() => setResetTick((n) => n + 1)}
                title="重置星图轨道"
                className="p-1.5 rounded-full transition hover:opacity-80"
                style={{ border: '1px solid var(--rule-strong)', color: 'var(--muted)' }}
              >
                <RotateCcw className="w-3.5 h-3.5" />
              </button>
            )}
            <button
              type="button"
              onClick={() => setCollapsed((c) => !c)}
              className="px-3 py-1.5 rounded-full text-[11px] font-mono transition hover:opacity-80"
              style={{ border: '1px solid var(--rule-strong)', color: 'var(--muted)' }}
            >
              {collapsed ? '展开星图' : '收起'}
            </button>
          </div>
        </div>

        {/* Interactive Physics Canvas */}
        {!collapsed && (
          <div ref={containerRef} className="relative z-10 w-full select-none">
            <canvas ref={canvasRef} className="block w-full touch-none" />

            {/* Live Node Telemetry HUD */}
            <div className="pointer-events-none absolute left-4 bottom-3 right-4 flex items-center justify-between gap-3">
              <div
                className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-[11px] font-mono backdrop-blur-md"
                style={{
                  backgroundColor: 'var(--surface-l1)',
                  border: '1px solid var(--rule-strong)',
                  color: 'var(--ink)'
                }}
              >
                <Sparkles className="w-3 h-3 shrink-0" style={{ color: 'var(--accent)' }} />
                {hoveredNode ? (
                  <span className="truncate max-w-[260px] sm:max-w-md">
                    {hoveredNode.kind === 'core'
                      ? `核心索引 · 共 ${hoveredNode.count} 篇实时文稿（点击唤起 AI 观澜）`
                      : hoveredNode.kind === 'category'
                        ? `专栏「${hoveredNode.label}」· ${hoveredNode.count} 篇（点击筛选）`
                        : hoveredNode.kind === 'tag'
                          ? `标签 ${hoveredNode.label} · ${hoveredNode.count} 篇（点击探索）`
                          : `文稿《${hoveredNode.post?.title}》（点击展卷）`}
                  </span>
                ) : (
                  <span className="opacity-70">悬停或拖拽任意星轨节点查看语义连接</span>
                )}
              </div>

              <div className="hidden md:flex items-center gap-3 text-[10px] font-mono opacity-65">
                <span className="inline-flex items-center gap-1.5">
                  <span
                    className="w-2 h-2 rounded-full"
                    style={{ backgroundColor: 'var(--accent)' }}
                  />
                  核心/专栏
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-2 h-2 rounded-full bg-current opacity-70" />
                  高频标签
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-1.5 h-1.5 rounded-full bg-current opacity-45" />
                  代表文稿
                </span>
              </div>
            </div>
          </div>
        )}
      </div>
    </section>
  )
}
