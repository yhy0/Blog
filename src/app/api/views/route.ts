import { NextRequest, NextResponse } from 'next/server'

export const dynamic = 'force-dynamic'

interface ViewsPayload {
  sitePv: number
  siteUv: number
  pagePv: number
  provider: 'upstash' | 'vercount' | 'fallback'
}

async function upstashPipeline(commands: (string | number)[][]): Promise<any[] | null> {
  const url = process.env.UPSTASH_REDIS_REST_URL
  const token = process.env.UPSTASH_REDIS_REST_TOKEN
  if (!url || !token) return null

  try {
    const res = await fetch(`${url.replace(/\/+$/, '')}/pipeline`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(commands),
      cache: 'no-store'
    })
    if (!res.ok) return null
    const data = await res.json()
    return Array.isArray(data) ? data.map((item) => item?.result) : null
  } catch {
    return null
  }
}

async function fetchVercount(targetUrl: string): Promise<ViewsPayload | null> {
  try {
    const res = await fetch('https://events.vercount.one/api/v2/log', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'User-Agent': 'fireline-blog-analytics'
      },
      body: JSON.stringify({ url: targetUrl }),
      cache: 'no-store'
    })
    if (!res.ok) return null
    const json = await res.json()
    const payload = json?.data || json
    const sitePv = Number(payload?.site_pv || 0)
    const siteUv = Number(payload?.site_uv || 0)
    const pagePv = Number(payload?.page_pv || 0)
    if (sitePv > 0 || pagePv > 0) {
      return { sitePv, siteUv, pagePv, provider: 'vercount' }
    }
    return null
  } catch {
    return null
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json().catch(() => ({}))
    const rawPath = typeof body?.path === 'string' ? body.path : '/'
    const cleanPath = rawPath.split('?')[0].slice(0, 160) || '/'
    const siteUrl = (process.env.NEXT_PUBLIC_LINK || process.env.SITE_URL || process.env.NEXT_PUBLIC_SITE_URL || 'https://fireline.fun').replace(/\/+$/, '')
    const fullUrl = `${siteUrl}${cleanPath.startsWith('/') ? cleanPath : `/${cleanPath}`}`

    // 1. Primary: Self-owned Upstash Redis (free tier on Vercel, 100% accurate & persistent)
    if (process.env.UPSTASH_REDIS_REST_URL && process.env.UPSTASH_REDIS_REST_TOKEN) {
      const ip =
        req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ||
        req.headers.get('x-real-ip') ||
        'anon'
      const ua = (req.headers.get('user-agent') || '').slice(0, 64)
      const visitorKey = `${ip}:${ua}`

      const results = await upstashPipeline([
        ['INCR', 'blog:site:pv'],
        ['PFADD', 'blog:site:uv', visitorKey],
        ['PFCOUNT', 'blog:site:uv'],
        ['INCR', `blog:page:pv:${cleanPath}`]
      ])

      if (results) {
        return NextResponse.json<ViewsPayload>({
          sitePv: Number(results[0] || 0),
          siteUv: Number(results[2] || 0),
          pagePv: Number(results[3] || 0),
          provider: 'upstash'
        })
      }
    }

    // 2. Zero-config fallback: Vercount (Busuanzi alternative built for Vercel)
    const vc = await fetchVercount(fullUrl)
    if (vc) {
      return NextResponse.json<ViewsPayload>(vc)
    }

    return NextResponse.json<ViewsPayload>({
      sitePv: 0,
      siteUv: 0,
      pagePv: 0,
      provider: 'fallback'
    })
  } catch {
    return NextResponse.json<ViewsPayload>({
      sitePv: 0,
      siteUv: 0,
      pagePv: 0,
      provider: 'fallback'
    })
  }
}
