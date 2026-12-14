'use client'

import { useEffect, useRef, type MutableRefObject } from 'react'
import type { WorldMood } from './CinemaWorld'

interface KineticMatrixProps {
  mood: WorldMood
  progressRef: MutableRefObject<number>
}

interface NodePoint {
  bx: number
  by: number
  x: number
  y: number
  vx: number
  vy: number
  energy: number
  col: number
  row: number
}

interface DustMote {
  x: number
  y: number
  vx: number
  vy: number
  r: number
  phase: number
  speed: number
}

interface TrailPoint {
  x: number
  y: number
  age: number
  speed: number
}

const PALETTE: Record<
  WorldMood,
  {
    dot: string
    hot: string
    line: string
    orbit: string
    bladeCore: string
    bladeGlow: string
    mote: string
    baseAlpha: number
  }
> = {
  dusk: {
    dot: '240, 232, 218',
    hot: '240, 156, 82',
    line: '240, 156, 82',
    orbit: '247, 197, 139',
    bladeCore: '255, 248, 236',
    bladeGlow: '240, 156, 82',
    mote: '247, 210, 162',
    baseAlpha: 0.22
  },
  sumi: {
    dot: '22, 26, 32',
    hot: '37, 99, 235',
    line: '37, 99, 235',
    orbit: '59, 130, 246',
    bladeCore: '255, 255, 255',
    bladeGlow: '37, 99, 235',
    mote: '96, 165, 250',
    baseAlpha: 0.14
  },
  celadon: {
    dot: '26, 36, 34',
    hot: '184, 59, 38',
    line: '184, 59, 38',
    orbit: '184, 59, 38',
    bladeCore: '255, 245, 238',
    bladeGlow: '184, 59, 38',
    mote: '184, 59, 38',
    baseAlpha: 0.15
  }
}

export default function KineticMatrix({ mood, progressRef }: KineticMatrixProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const moodRef = useRef<WorldMood>(mood)
  moodRef.current = mood

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return

    const ctx = canvas.getContext('2d')
    if (!ctx) return

    let width = window.innerWidth
    let height = window.innerHeight
    let dpr = Math.min(window.devicePixelRatio || 1, 2)
    let nodes: NodePoint[] = []
    let motes: DustMote[] = []
    const trail: TrailPoint[] = []
    let cols = 15
    let rows = 9

    const buildScene = () => {
      width = window.innerWidth
      height = window.innerHeight
      dpr = Math.min(window.devicePixelRatio || 1, 2)
      canvas.width = Math.floor(width * dpr)
      canvas.height = Math.floor(height * dpr)
      canvas.style.width = `${width}px`
      canvas.style.height = `${height}px`
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)

      cols = width < 640 ? 9 : width < 1024 ? 13 : 17
      rows = width < 640 ? 7 : 9

      const padX = width * 0.08
      const padY = height * 0.14
      const spanX = width - padX * 2
      const spanY = height - padY * 2

      nodes = []
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          const bx = padX + (cols > 1 ? (c / (cols - 1)) * spanX : spanX / 2)
          const by = padY + (rows > 1 ? (r / (rows - 1)) * spanY : spanY / 2)
          nodes.push({
            bx,
            by,
            x: bx,
            y: by,
            vx: 0,
            vy: 0,
            energy: 0,
            col: c,
            row: r
          })
        }
      }

      // Floating Tyndall light-dust motes (poetic light & shadow depth)
      const moteCount = width < 640 ? 18 : 34
      motes = Array.from({ length: moteCount }, () => ({
        x: Math.random() * width,
        y: Math.random() * height,
        vx: (Math.random() - 0.5) * 8,
        vy: -4 - Math.random() * 10,
        r: 0.9 + Math.random() * 1.8,
        phase: Math.random() * Math.PI * 2,
        speed: 0.8 + Math.random() * 1.2
      }))
    }

    buildScene()

    const pointer = { x: -9999, y: -9999, vx: 0, vy: 0, active: false }
    let pulse = { x: width * 0.5, y: height * 0.5, radius: 9999, strength: 0 }

    const onPointerMove = (e: PointerEvent) => {
      const dx = pointer.active ? e.clientX - pointer.x : 0
      const dy = pointer.active ? e.clientY - pointer.y : 0
      const spd = Math.hypot(dx, dy)
      pointer.vx = dx
      pointer.vy = dy
      pointer.x = e.clientX
      pointer.y = e.clientY
      pointer.active = true

      // Record luminous sword-qi silk ribbon only when moving smoothly in hero stage
      if (spd > 1.8 && (progressRef.current || 0) < 0.28) {
        trail.push({
          x: e.clientX,
          y: e.clientY,
          age: 0,
          speed: Math.min(spd, 48)
        })
        if (trail.length > 26) {
          trail.shift()
        }
      }
    }

    const onPointerLeave = () => {
      pointer.active = false
    }

    const onPointerDown = (e: PointerEvent) => {
      const target = e.target as HTMLElement | null
      if (target && target.closest('button, a, input, textarea')) return
      pulse = { x: e.clientX, y: e.clientY, radius: 0, strength: 1 }
    }

    window.addEventListener('resize', buildScene)
    window.addEventListener('pointermove', onPointerMove, { passive: true })
    window.addEventListener('pointerleave', onPointerLeave, { passive: true })
    window.addEventListener('pointerdown', onPointerDown, { passive: true })

    let rafId = 0
    let t = 0
    let prevNow = performance.now()

    const tick = (now: number) => {
      const dt = Math.min((now - prevNow) / 1000, 0.04)
      prevNow = now

      const scrollP = progressRef.current || 0
      // Fade cleanly away before the article feed begins so reading is 100% undisturbed
      const stageAlpha = Math.max(0, 1 - Math.max(0, scrollP - 0.04) / 0.24)

      if (stageAlpha <= 0.005) {
        if (trail.length > 0) trail.length = 0
        ctx.clearRect(0, 0, width, height)
        rafId = requestAnimationFrame(tick)
        return
      }

      t += dt
      ctx.clearRect(0, 0, width, height)

      const pal = PALETTE[moodRef.current]
      const isDark = moodRef.current === 'dusk'
      const k = 12.5
      const damping = 0.84

      if (pulse.strength > 0.01) {
        pulse.radius += dt * 780
        pulse.strength *= Math.pow(0.24, dt)
      }

      const influenceRadius = Math.min(width, height) * 0.24
      const influenceSq = influenceRadius * influenceRadius

      // 1. Subtle diagonal Tyndall light-shaft aura (soft, painterly, never loud)
      ctx.save()
      const shaftX =
        moodRef.current === 'dusk'
          ? width * 0.72
          : moodRef.current === 'celadon'
            ? width * 0.28
            : width * 0.5
      const shaftGrad = ctx.createRadialGradient(
        shaftX + Math.sin(t * 0.25) * 28,
        height * 0.36 + Math.cos(t * 0.2) * 18,
        12,
        shaftX,
        height * 0.48,
        Math.min(width, height) * 0.46
      )
      shaftGrad.addColorStop(0, `rgba(${pal.orbit}, ${(isDark ? 0.09 : 0.055) * stageAlpha})`)
      shaftGrad.addColorStop(0.55, `rgba(${pal.orbit}, ${(isDark ? 0.025 : 0.015) * stageAlpha})`)
      shaftGrad.addColorStop(1, 'rgba(0,0,0,0)')
      ctx.fillStyle = shaftGrad
      ctx.fillRect(0, 0, width, height)
      ctx.restore()

      // 2. Update spring physics on each architectural lattice node
      for (let i = 0; i < nodes.length; i++) {
        const n = nodes[i]
        const dxCenter = n.bx - width * 0.5
        const dyCenter = n.by - height * 0.5
        const distCenter = Math.hypot(dxCenter, dyCenter)
        const wave = Math.sin(distCenter * 0.012 - t * 1.35) * 3.0

        let tx = n.bx + Math.cos(t * 0.45 + n.row * 0.4) * 1.6
        let ty = n.by + wave

        let localEnergy = 0

        if (pointer.active) {
          const dx = n.x - pointer.x
          const dy = n.y - pointer.y
          const dSq = dx * dx + dy * dy
          if (dSq < influenceSq && dSq > 0.01) {
            const d = Math.sqrt(dSq)
            const f = 1 - d / influenceRadius
            const smooth = f * f * (3 - 2 * f)
            tx += (dx / d) * smooth * 20 + pointer.vx * smooth * 0.16
            ty += (dy / d) * smooth * 20 + pointer.vy * smooth * 0.16
            localEnergy = Math.max(localEnergy, smooth)
          }
        }

        if (pulse.strength > 0.01) {
          const pdx = n.bx - pulse.x
          const pdy = n.by - pulse.y
          const pd = Math.hypot(pdx, pdy)
          const ringDist = Math.abs(pd - pulse.radius)
          if (ringDist < 95 && pd > 1) {
            const rf = (1 - ringDist / 95) * pulse.strength
            n.vx += (pdx / pd) * rf * 15
            n.vy += (pdy / pd) * rf * 15
            localEnergy = Math.max(localEnergy, rf * 1.25)
          }
        }

        const ax = (tx - n.x) * k
        const ay = (ty - n.y) * k
        n.vx = (n.vx + ax * dt) * damping
        n.vy = (n.vy + ay * dt) * damping
        n.x += n.vx * dt * 60 * 0.18
        n.y += n.vy * dt * 60 * 0.18
        n.energy += (localEnergy - n.energy) * Math.min(1, dt * 9)
      }

      pointer.vx *= 0.85
      pointer.vy *= 0.85

      // 3. Architectural orbital rings + sharp sword-azimuth needle (Anime.js precision × Sword grace)
      const cx = shaftX
      const cy = height * 0.48
      const baseR = Math.min(width, height) * 0.26

      ctx.save()
      ctx.globalAlpha = stageAlpha * (isDark ? 0.24 : 0.15)
      ctx.strokeStyle = `rgba(${pal.orbit}, 0.65)`
      ctx.lineWidth = 1
      ctx.setLineDash([2, 8])
      ctx.beginPath()
      ctx.arc(cx, cy, baseR, 0, Math.PI * 2)
      ctx.stroke()

      // Inner delicate concentric ring
      ctx.setLineDash([1, 12])
      ctx.beginPath()
      ctx.arc(cx, cy, baseR * 0.68, 0, Math.PI * 2)
      ctx.stroke()

      // Rotating luminous arc + orbital probe dot
      ctx.setLineDash([])
      const arcAngle = t * 0.32 + scrollP * 4.2
      ctx.beginPath()
      ctx.arc(cx, cy, baseR, arcAngle, arcAngle + 0.92)
      ctx.strokeStyle = `rgba(${pal.hot}, 0.92)`
      ctx.lineWidth = 1.4
      ctx.stroke()

      const px = cx + Math.cos(arcAngle + 0.92) * baseR
      const py = cy + Math.sin(arcAngle + 0.92) * baseR
      ctx.fillStyle = `rgba(${pal.hot}, 1)`
      ctx.beginPath()
      ctx.arc(px, py, 2.5, 0, Math.PI * 2)
      ctx.fill()

      // Subtle counter-orbiting sharp tangent hairline (sword-edge elegance)
      const revAngle = -t * 0.22 + Math.PI * 0.75
      ctx.beginPath()
      ctx.arc(cx, cy, baseR * 0.68, revAngle, revAngle + 0.55)
      ctx.strokeStyle = `rgba(${pal.orbit}, 0.72)`
      ctx.lineWidth = 1
      ctx.stroke()
      ctx.restore()

      // 4. Hairline vector connections only for energized nodes
      ctx.lineWidth = 0.85
      for (let i = 0; i < nodes.length; i++) {
        const a = nodes[i]
        if (a.energy < 0.08) continue

        if (a.col < cols - 1) {
          const b = nodes[i + 1]
          const e = Math.min(a.energy, b.energy)
          if (e > 0.06) {
            ctx.strokeStyle = `rgba(${pal.line}, ${(e * 0.42 * stageAlpha).toFixed(3)})`
            ctx.beginPath()
            ctx.moveTo(a.x, a.y)
            ctx.lineTo(b.x, b.y)
            ctx.stroke()
          }
        }
        if (a.row < rows - 1) {
          const b = nodes[i + cols]
          const e = Math.min(a.energy, b.energy)
          if (e > 0.06) {
            ctx.strokeStyle = `rgba(${pal.line}, ${(e * 0.42 * stageAlpha).toFixed(3)})`
            ctx.beginPath()
            ctx.moveTo(a.x, a.y)
            ctx.lineTo(b.x, b.y)
            ctx.stroke()
          }
        }
      }

      // 5. Lattice micro-nodes (sharp crosshairs when energized, calm fine dots otherwise)
      for (let i = 0; i < nodes.length; i++) {
        const n = nodes[i]
        const alpha = (pal.baseAlpha + n.energy * 0.74) * stageAlpha
        if (alpha < 0.01) continue

        if (n.energy > 0.22) {
          const s = 2.4 + n.energy * 3.6
          ctx.strokeStyle = `rgba(${pal.hot}, ${alpha.toFixed(3)})`
          ctx.lineWidth = 1
          ctx.beginPath()
          ctx.moveTo(n.x - s, n.y)
          ctx.lineTo(n.x + s, n.y)
          ctx.moveTo(n.x, n.y - s)
          ctx.lineTo(n.x, n.y + s)
          ctx.stroke()
        } else {
          const r = 1.0 + n.energy * 1.4
          ctx.fillStyle = `rgba(${pal.dot}, ${alpha.toFixed(3)})`
          ctx.beginPath()
          ctx.arc(n.x, n.y, r, 0, Math.PI * 2)
          ctx.fill()
        }
      }

      // 6. Floating luminous dust motes drifting gently upward (romantic light-art atmosphere)
      for (let i = 0; i < motes.length; i++) {
        const m = motes[i]
        m.x += (m.vx + Math.sin(t * m.speed + m.phase) * 6) * dt
        m.y += m.vy * dt
        if (m.y < -10) {
          m.y = height + 10
          m.x = Math.random() * width
        }
        if (m.x < -10) m.x = width + 10
        if (m.x > width + 10) m.x = -10

        const twinkle = 0.35 + 0.65 * (0.5 + 0.5 * Math.sin(t * 1.6 * m.speed + m.phase))
        const a = twinkle * (isDark ? 0.42 : 0.24) * stageAlpha
        ctx.fillStyle = `rgba(${pal.mote}, ${a.toFixed(3)})`
        ctx.beginPath()
        ctx.arc(m.x, m.y, m.r, 0, Math.PI * 2)
        ctx.fill()
      }

      // 7. Razor-fine Luminous Sword-Qi Pointer Ribbon (流光剑痕 — sharp, tapered, poetic)
      for (let i = trail.length - 1; i >= 0; i--) {
        trail[i].age += dt
        if (trail[i].age > 0.36) {
          trail.splice(i, 1)
        }
      }

      if (trail.length > 2) {
        ctx.save()
        ctx.lineCap = 'round'
        ctx.lineJoin = 'round'
        for (let i = 1; i < trail.length; i++) {
          const p0 = trail[i - 1]
          const p1 = trail[i]
          const life = Math.max(0, 1 - p1.age / 0.36)
          const ratio = i / trail.length
          const energy = life * ratio * stageAlpha
          if (energy < 0.02) continue

          const speedBoost = Math.min(1.6, 0.55 + p1.speed * 0.04)

          // Soft outer light-blade aura
          ctx.strokeStyle = `rgba(${pal.bladeGlow}, ${(energy * (isDark ? 0.42 : 0.28)).toFixed(3)})`
          ctx.lineWidth = (1.5 + ratio * 3.8) * speedBoost * life
          ctx.beginPath()
          ctx.moveTo(p0.x, p0.y)
          ctx.lineTo(p1.x, p1.y)
          ctx.stroke()

          // Razor-sharp incandescent core edge
          ctx.strokeStyle = `rgba(${pal.bladeCore}, ${(energy * (isDark ? 0.88 : 0.65)).toFixed(3)})`
          ctx.lineWidth = Math.max(0.6, (0.5 + ratio * 1.35) * life)
          ctx.beginPath()
          ctx.moveTo(p0.x, p0.y)
          ctx.lineTo(p1.x, p1.y)
          ctx.stroke()
        }
        ctx.restore()
      }

      rafId = requestAnimationFrame(tick)
    }

    rafId = requestAnimationFrame(tick)

    return () => {
      cancelAnimationFrame(rafId)
      window.removeEventListener('resize', buildScene)
      window.removeEventListener('pointermove', onPointerMove)
      window.removeEventListener('pointerleave', onPointerLeave)
      window.removeEventListener('pointerdown', onPointerDown)
    }
  }, [progressRef])

  return (
    <canvas
      ref={canvasRef}
      className="fixed inset-0 z-[2] pointer-events-none select-none"
      aria-hidden="true"
    />
  )
}
