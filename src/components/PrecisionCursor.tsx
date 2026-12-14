'use client'

import { useEffect, useRef, useState } from 'react'

type CursorMode = 'default' | 'read' | 'action' | 'hidden'

export default function PrecisionCursor() {
  const ringRef = useRef<HTMLDivElement>(null)
  const [enabled, setEnabled] = useState(false)
  const [mode, setMode] = useState<CursorMode>('hidden')
  const [label, setLabel] = useState<string>('')

  useEffect(() => {
    // Only enable on desktop fine-pointer devices and when motion is allowed
    const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)').matches
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    if (!finePointer || reduced) return

    setEnabled(true)

    const target = { x: -100, y: -100 }
    const pos = { x: -100, y: -100 }
    let visible = false
    let pressed = false
    let currentMode: CursorMode = 'hidden'
    let currentLabel = ''
    let rafId = 0

    const resolveMode = (el: HTMLElement | null) => {
      if (!el) {
        return { nextMode: 'default' as CursorMode, nextLabel: '' }
      }
      // Yield completely to native cursor inside reading prose & inputs
      if (
        el.closest(
          '.notion-editorial, input, textarea, [contenteditable="true"], [data-cursor="none"]'
        )
      ) {
        return { nextMode: 'hidden' as CursorMode, nextLabel: '' }
      }
      const tagged = el.closest<HTMLElement>('[data-cursor]')
      if (tagged) {
        const attr = tagged.dataset.cursor
        const customLabel = tagged.dataset.cursorLabel || ''
        if (attr === 'read') {
          return { nextMode: 'read' as CursorMode, nextLabel: customLabel || '阅 · READ' }
        }
        if (attr === 'action') {
          return { nextMode: 'action' as CursorMode, nextLabel: customLabel }
        }
      }
      if (el.closest('button, a, [role="button"]')) {
        return { nextMode: 'action' as CursorMode, nextLabel: '' }
      }
      return { nextMode: 'default' as CursorMode, nextLabel: '' }
    }

    const onMove = (e: PointerEvent) => {
      target.x = e.clientX
      target.y = e.clientY
      if (!visible) {
        pos.x = e.clientX
        pos.y = e.clientY
        visible = true
      }
      const { nextMode, nextLabel } = resolveMode(e.target as HTMLElement | null)
      if (nextMode !== currentMode) {
        currentMode = nextMode
        setMode(nextMode)
      }
      if (nextLabel !== currentLabel) {
        currentLabel = nextLabel
        setLabel(nextLabel)
      }
    }

    const onLeave = () => {
      visible = false
      currentMode = 'hidden'
      setMode('hidden')
    }

    const onDown = () => {
      pressed = true
    }

    const onUp = () => {
      pressed = false
    }

    const tick = () => {
      pos.x += (target.x - pos.x) * 0.2
      pos.y += (target.y - pos.y) * 0.2
      const el = ringRef.current
      if (el) {
        const scale = pressed ? 0.86 : 1
        el.style.transform = `translate3d(${pos.x.toFixed(1)}px, ${pos.y.toFixed(1)}px, 0) translate(-50%, -50%) scale(${scale})`
      }
      rafId = requestAnimationFrame(tick)
    }

    window.addEventListener('pointermove', onMove, { passive: true })
    document.addEventListener('pointerleave', onLeave, { passive: true })
    window.addEventListener('pointerdown', onDown, { passive: true })
    window.addEventListener('pointerup', onUp, { passive: true })
    rafId = requestAnimationFrame(tick)

    return () => {
      cancelAnimationFrame(rafId)
      window.removeEventListener('pointermove', onMove)
      document.removeEventListener('pointerleave', onLeave)
      window.removeEventListener('pointerdown', onDown)
      window.removeEventListener('pointerup', onUp)
    }
  }, [])

  if (!enabled) return null

  const isRead = mode === 'read'
  const isAction = mode === 'action'
  const isHidden = mode === 'hidden'

  return (
    <div
      ref={ringRef}
      aria-hidden="true"
      className="fixed left-0 top-0 z-[70] pointer-events-none select-none will-change-transform"
      style={{
        opacity: isHidden ? 0 : 1,
        transition: 'opacity 0.22s ease'
      }}
    >
      {isRead ? (
        <div
          className="px-3 py-1 rounded-full text-[10px] font-mono tracking-[0.16em] whitespace-nowrap backdrop-blur-md shadow-lg flex items-center gap-1.5"
          style={{
            backgroundColor: 'var(--accent)',
            color: '#ffffff',
            boxShadow: '0 8px 24px -6px rgba(0, 0, 0, 0.35)'
          }}
        >
          <span>{label || '阅 · READ'}</span>
          <span>↗</span>
        </div>
      ) : (
        <div
          className="relative flex items-center justify-center rounded-full transition-all duration-200 ease-out"
          style={{
            width: isAction ? '34px' : '22px',
            height: isAction ? '34px' : '22px',
            border: isAction
              ? '1.25px solid var(--accent)'
              : '1px solid var(--rule-strong)',
            backgroundColor: isAction ? 'rgba(240, 156, 82, 0.08)' : 'transparent'
          }}
        >
          {/* Subtle 4-point optical reticle ticks */}
          <span
            className="absolute -top-[3px] left-1/2 -translate-x-1/2 w-[1px] h-[3px]"
            style={{ backgroundColor: isAction ? 'var(--accent)' : 'var(--muted)', opacity: 0.65 }}
          />
          <span
            className="absolute -bottom-[3px] left-1/2 -translate-x-1/2 w-[1px] h-[3px]"
            style={{ backgroundColor: isAction ? 'var(--accent)' : 'var(--muted)', opacity: 0.65 }}
          />
        </div>
      )}
    </div>
  )
}
