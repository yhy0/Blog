'use client'

import {
  createContext,
  Suspense,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode
} from 'react'
import { usePathname, useRouter, useSearchParams } from 'next/navigation'
import OpticalLensLoader, { type TransitionDirection } from './OpticalLensLoader'
import { soundscape } from '@/lib/soundscape'

export interface NavigateOptions {
  title?: string
  subtitle?: string
  direction?: TransitionDirection
}

interface RouteTransitionContextValue {
  navigate: (href: string, opts?: NavigateOptions) => void
  isTransitioning: boolean
}

const RouteTransitionContext = createContext<RouteTransitionContextValue>({
  navigate: () => {},
  isTransitioning: false
})

export function useRouteTransition() {
  return useContext(RouteTransitionContext)
}

interface TransitionState {
  active: boolean
  phase: 'entering' | 'holding' | 'exiting'
  title?: string
  subtitle?: string
  direction: TransitionDirection
}

const MIN_OPTICAL_BEAT_MS = 380
const PUSH_DELAY_MS = 130
const EXIT_DURATION_MS = 420
const SAFETY_TIMEOUT_MS = 9000

function RouteKeyObserver({ onRouteChange }: { onRouteChange: (key: string) => void }) {
  const pathname = usePathname()
  const searchParams = useSearchParams()
  const key = `${pathname || ''}?${searchParams?.toString() || ''}`

  useEffect(() => {
    onRouteChange(key)
  }, [key, onRouteChange])

  return null
}

export default function RouteTransitionProvider({ children }: { children: ReactNode }) {
  const router = useRouter()
  const [state, setState] = useState<TransitionState>({
    active: false,
    phase: 'entering',
    direction: 'push-in'
  })

  const activeRef = useRef(false)
  const startedAtRef = useRef(0)
  const originKeyRef = useRef('')
  const currentKeyRef = useRef('')
  const pushTimerRef = useRef<number | null>(null)
  const finishTimerRef = useRef<number | null>(null)
  const unmountTimerRef = useRef<number | null>(null)
  const safetyTimerRef = useRef<number | null>(null)

  const clearTimers = useCallback(() => {
    if (pushTimerRef.current) window.clearTimeout(pushTimerRef.current)
    if (finishTimerRef.current) window.clearTimeout(finishTimerRef.current)
    if (unmountTimerRef.current) window.clearTimeout(unmountTimerRef.current)
    if (safetyTimerRef.current) window.clearTimeout(safetyTimerRef.current)
    pushTimerRef.current = null
    finishTimerRef.current = null
    unmountTimerRef.current = null
    safetyTimerRef.current = null
  }, [])

  const triggerExit = useCallback(() => {
    if (!activeRef.current) return
    const elapsed = performance.now() - startedAtRef.current
    const waitMore = Math.max(0, MIN_OPTICAL_BEAT_MS - elapsed)

    if (finishTimerRef.current) window.clearTimeout(finishTimerRef.current)
    finishTimerRef.current = window.setTimeout(() => {
      setState((prev) => (prev.active ? { ...prev, phase: 'exiting' } : prev))
      if (unmountTimerRef.current) window.clearTimeout(unmountTimerRef.current)
      unmountTimerRef.current = window.setTimeout(() => {
        activeRef.current = false
        setState((prev) => ({ ...prev, active: false }))
      }, EXIT_DURATION_MS)
    }, waitMore)
  }, [])

  const handleRouteChange = useCallback(
    (nextKey: string) => {
      currentKeyRef.current = nextKey
      if (activeRef.current && nextKey !== originKeyRef.current) {
        triggerExit()
      }
    },
    [triggerExit]
  )

  const navigate = useCallback(
    (href: string, opts?: NavigateOptions) => {
      if (!href) return

      // Normalize target key to avoid redundant veil when clicking current route
      try {
        const targetUrl = new URL(href, window.location.origin)
        const targetKey = `${targetUrl.pathname}?${targetUrl.searchParams.toString()}`
        const currKey = `${window.location.pathname}?${window.location.search.replace(/^\?/, '')}`
        if (targetKey === currKey) return
      } catch {
        // Fallback to normal push
      }

      clearTimers()
      activeRef.current = true
      startedAtRef.current = performance.now()
      originKeyRef.current =
        currentKeyRef.current ||
        `${window.location.pathname}?${window.location.search.replace(/^\?/, '')}`

      const direction: TransitionDirection =
        opts?.direction || (href === '/' || href.startsWith('/?') ? 'pull-out' : 'push-in')

      if (direction === 'push-in') {
        soundscape.playSwordDraw(0.42)
      } else {
        soundscape.playChime(0.22)
      }

      setState({
        active: true,
        phase: 'entering',
        title: opts?.title,
        subtitle: opts?.subtitle,
        direction
      })

      router.prefetch(href)

      pushTimerRef.current = window.setTimeout(() => {
        setState((prev) => (prev.active ? { ...prev, phase: 'holding' } : prev))
        const doc = document as Document & {
          startViewTransition?: (cb: () => void) => { finished: Promise<void> }
        }
        const prefersReduced =
          typeof window !== 'undefined' &&
          window.matchMedia?.('(prefers-reduced-motion: reduce)').matches

        if (typeof doc.startViewTransition === 'function' && !prefersReduced) {
          document.documentElement.dataset.routeTransition = direction
          const vt = doc.startViewTransition(() => {
            router.push(href)
          })
          vt.finished.finally(() => {
            delete document.documentElement.dataset.routeTransition
          })
        } else {
          router.push(href)
        }
      }, PUSH_DELAY_MS)

      // Safety fallback in case navigation is aborted or identical
      safetyTimerRef.current = window.setTimeout(() => {
        triggerExit()
      }, SAFETY_TIMEOUT_MS)
    },
    [clearTimers, router, triggerExit]
  )

  // Intercept same-origin internal anchor clicks (e.g. links inside Notion article bodies)
  useEffect(() => {
    const onDocumentClick = (e: MouseEvent) => {
      if (e.defaultPrevented || e.button !== 0) return
      if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return

      const target = e.target as HTMLElement | null
      const anchor = target?.closest('a[href]') as HTMLAnchorElement | null
      if (!anchor) return
      if (anchor.target && anchor.target !== '_self') return
      if (anchor.hasAttribute('download')) return

      const rawHref = anchor.getAttribute('href') || ''
      if (!rawHref || rawHref.startsWith('#') || rawHref.startsWith('mailto:') || rawHref.startsWith('tel:')) {
        return
      }
      if (rawHref.startsWith('/rss.xml') || rawHref.startsWith('/llms.txt')) return

      try {
        const url = new URL(anchor.href, window.location.origin)
        if (url.origin !== window.location.origin) return
        const dest = `${url.pathname}${url.search}${url.hash}`
        if (url.pathname === window.location.pathname && url.search === window.location.search) {
          return
        }
        e.preventDefault()
        const linkText = anchor.textContent?.trim()
        navigate(dest, {
          title: linkText && linkText.length <= 42 ? linkText : undefined,
          direction: url.pathname === '/' ? 'pull-out' : 'shift'
        })
      } catch {
        // Ignore malformed URLs
      }
    }

    document.addEventListener('click', onDocumentClick, true)
    return () => {
      document.removeEventListener('click', onDocumentClick, true)
      clearTimers()
    }
  }, [clearTimers, navigate])

  return (
    <RouteTransitionContext.Provider value={{ navigate, isTransitioning: state.active }}>
      <Suspense fallback={null}>
        <RouteKeyObserver onRouteChange={handleRouteChange} />
      </Suspense>
      {children}
      {state.active && (
        <OpticalLensLoader
          title={state.title}
          subtitle={state.subtitle}
          direction={state.direction}
          phase={state.phase}
        />
      )}
    </RouteTransitionContext.Provider>
  )
}
