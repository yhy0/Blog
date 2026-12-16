'use client'

import { useEffect, useRef } from 'react'
import type { WorldMood } from './CinemaWorld'

interface LeadArtSculptureProps {
  mood: WorldMood
}

// Museum-grade generative architectural centerpiece for coverless Lead Feature Cards:
// Combines Geometric Construction Grid (几何制图网格) + Golden Ratio Arcs (黄金螺旋)
// + Tyndall Volumetric Light Shafts (丁达尔光束) + Ambient Radial Ring (径向刻度环)
export default function LeadArtSculpture({ mood }: LeadArtSculptureProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    const dpr = Math.min(window.devicePixelRatio || 1, 2)
    let w = 380
    let h = 380

    const resize = () => {
      const rect = canvas.getBoundingClientRect()
      w = Math.max(240, rect.width || 380)
      h = Math.max(240, rect.height || 380)
      canvas.width = Math.floor(w * dpr)
      canvas.height = Math.floor(h * dpr)
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    }
    resize()
    window.addEventListener('resize', resize)

    const isDark = mood === 'dusk'
    const accentRgb =
      mood === 'dusk' ? '240, 156, 82' : mood === 'sumi' ? '37, 99, 235' : '184, 59, 38'
    const secondaryRgb =
      mood === 'dusk' ? '96, 178, 224' : mood === 'sumi' ? '148, 163, 184' : '120, 113, 108'
    const inkRgb = isDark ? '240, 244, 250' : '22, 28, 34'

    let rafId = 0
    let t = 0

    const render = () => {
      t += 0.014
      ctx.clearRect(0, 0, w, h)

      const cx = w * 0.56
      const cy = h * 0.5
      const baseR = Math.min(w, h) * 0.34

      // 1. Diagonal Tyndall Volumetric Light Shaft (135° locked top-left light axis)
      ctx.save()
      ctx.translate(cx, cy)
      ctx.rotate(-Math.PI / 4)
      const shaftGrad = ctx.createLinearGradient(0, -baseR * 1.9, 0, baseR * 1.9)
      shaftGrad.addColorStop(0, `rgba(${accentRgb}, 0)`)
      shaftGrad.addColorStop(0.35, `rgba(${accentRgb}, ${isDark ? 0.09 : 0.06})`)
      shaftGrad.addColorStop(0.5, `rgba(${secondaryRgb}, ${isDark ? 0.12 : 0.07})`)
      shaftGrad.addColorStop(0.65, `rgba(${accentRgb}, ${isDark ? 0.06 : 0.04})`)
      shaftGrad.addColorStop(1, `rgba(${accentRgb}, 0)`)
      ctx.fillStyle = shaftGrad
      ctx.fillRect(-baseR * 0.55 + Math.sin(t * 0.45) * 14, -baseR * 1.9, baseR * 1.1, baseR * 3.8)
      ctx.restore()

      // 2. Soft Optical Caustic Core Glow (焦散光斑)
      const causticX = cx + Math.cos(t * 0.55) * 16
      const causticY = cy + Math.sin(t * 0.48) * 12
      const coreGlow = ctx.createRadialGradient(causticX, causticY, 4, cx, cy, baseR * 1.45)
      coreGlow.addColorStop(0, `rgba(${accentRgb}, ${isDark ? 0.24 : 0.16})`)
      coreGlow.addColorStop(0.48, `rgba(${secondaryRgb}, ${isDark ? 0.08 : 0.05})`)
      coreGlow.addColorStop(1, `rgba(${accentRgb}, 0)`)
      ctx.fillStyle = coreGlow
      ctx.beginPath()
      ctx.arc(cx, cy, baseR * 1.45, 0, Math.PI * 2)
      ctx.fill()

      // 3. Geometric Construction Grid (几何制图网格: concentric golden ratio rings + crosshair)
      ctx.save()
      ctx.strokeStyle = `rgba(${inkRgb}, ${isDark ? 0.11 : 0.09})`
      ctx.lineWidth = 0.8
      ;[0.382, 0.618, 1.0, 1.24].forEach((ratio, idx) => {
        ctx.beginPath()
        if (idx === 2) ctx.setLineDash([2, 5])
        else ctx.setLineDash([])
        ctx.arc(cx, cy, baseR * ratio, 0, Math.PI * 2)
        ctx.stroke()
      })
      ctx.setLineDash([])
      // Crosshair axes
      ctx.beginPath()
      ctx.moveTo(cx - baseR * 1.35, cy)
      ctx.lineTo(cx + baseR * 1.35, cy)
      ctx.moveTo(cx, cy - baseR * 1.35)
      ctx.lineTo(cx, cy + baseR * 1.35)
      ctx.stroke()
      ctx.restore()

      // 4. Golden Spiral Caustic Arc (黄金螺旋轨迹)
      ctx.save()
      ctx.translate(cx, cy)
      ctx.rotate(t * 0.12)
      ctx.beginPath()
      for (let i = 0; i <= 90; i++) {
        const theta = (i / 90) * Math.PI * 2.4
        const r = baseR * 0.14 * Math.exp(0.28 * theta)
        const x = Math.cos(theta) * r
        const y = Math.sin(theta) * r
        if (i === 0) ctx.moveTo(x, y)
        else ctx.lineTo(x, y)
      }
      ctx.strokeStyle = `rgba(${accentRgb}, ${isDark ? 0.42 : 0.34})`
      ctx.lineWidth = 1.25
      ctx.stroke()
      ctx.restore()

      // 5. Ambient Radial Harmonic Ring (径向呼吸刻度环)
      const bars = 48

      ctx.save()
      ctx.translate(cx, cy)
      for (let i = 0; i < bars; i++) {
        const angle = (i / bars) * Math.PI * 2 - Math.PI / 2 + t * 0.08
        const amp =
          0.14 + 0.12 * Math.sin(t * 1.6 + i * 0.45) + 0.06 * Math.cos(t * 2.3 - i * 0.3)
        const innerR = baseR * 0.62
        const outerR = innerR + amp * baseR * 0.42

        const x1 = Math.cos(angle) * innerR
        const y1 = Math.sin(angle) * innerR
        const x2 = Math.cos(angle) * outerR
        const y2 = Math.sin(angle) * outerR

        ctx.beginPath()
        ctx.moveTo(x1, y1)
        ctx.lineTo(x2, y2)
        ctx.strokeStyle =
          i % 4 === 0
            ? `rgba(${accentRgb}, ${0.42 + amp * 0.52})`
            : `rgba(${inkRgb}, ${isDark ? 0.16 + amp * 0.25 : 0.12 + amp * 0.22})`
        ctx.lineWidth = i % 4 === 0 ? 1.6 : 1.0
        ctx.lineCap = 'round'
        ctx.stroke()
      }
      ctx.restore()

      // 6. Central Luminous Focal Point (构图焦点锁定)
      ctx.beginPath()
      ctx.arc(cx, cy, 3.2, 0, Math.PI * 2)
      ctx.fillStyle = `rgba(${accentRgb}, 0.92)`
      ctx.fill()

      rafId = requestAnimationFrame(render)
    }

    rafId = requestAnimationFrame(render)
    return () => {
      cancelAnimationFrame(rafId)
      window.removeEventListener('resize', resize)
    }
  }, [mood])

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none absolute inset-y-0 right-0 w-full md:w-[54%] h-full opacity-95"
    />
  )
}
