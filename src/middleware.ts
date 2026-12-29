import { NextResponse, type NextRequest } from 'next/server'

const SEARCH_ENGINE_BOT_UA_RE =
  /(Googlebot|Google-InspectionTool|Bingbot|Baiduspider|YandexBot|DuckDuckBot|Slurp|Sogou|360Spider|Bytespider|Applebot(?!-Extended))/i

const AI_AGENT_UA_RE =
  /(ClaudeBot|Claude-Web|Anthropic-AI|ChatGPT-User|OAI-SearchBot|GPTBot|PerplexityBot|Perplexity-User|Firecrawl|Jina|Diffbot|curl\/|HTTPie|python-requests|Scrapy)/i

function prefersMarkdown(req: NextRequest): boolean {
  const accept = (req.headers.get('accept') || '').toLowerCase()
  const ua = req.headers.get('user-agent') || ''

  // Search engine crawlers must always receive HTML, never Markdown
  if (SEARCH_ENGINE_BOT_UA_RE.test(ua)) {
    return false
  }

  // 1) Explicit Markdown content negotiation (Cloudflare Markdown for Agents / Claude / Cursor / etc.)
  if (accept.includes('text/markdown') || accept.includes('text/x-markdown')) {
    return true
  }

  // 2) Explicit plain-text request without HTML
  if (accept.includes('text/plain') && !accept.includes('text/html')) {
    return true
  }

  // 3) Known AI readers / CLI agents that didn't explicitly ask for HTML
  if (AI_AGENT_UA_RE.test(ua) && !accept.includes('text/html')) {
    return true
  }

  return false
}

export function middleware(req: NextRequest) {
  if (req.method !== 'GET' && req.method !== 'HEAD') {
    return NextResponse.next()
  }

  const { pathname } = req.nextUrl

  // A) Explicit `.md` mirror URLs -> rewrite to `/api/md/...`
  if (pathname === '/index.md' || pathname === '/home.md') {
    const url = req.nextUrl.clone()
    url.pathname = '/api/md/index'
    return NextResponse.rewrite(url)
  }

  if (pathname === '/works.md') {
    const url = req.nextUrl.clone()
    url.pathname = '/api/md/works'
    return NextResponse.rewrite(url)
  }

  if (pathname === '/radar.md') {
    const url = req.nextUrl.clone()
    url.pathname = '/api/md/radar'
    return NextResponse.rewrite(url)
  }

  if (pathname.startsWith('/post/') && pathname.endsWith('.md')) {
    const slug = pathname.slice('/post/'.length, -'.md'.length)
    if (slug) {
      const url = req.nextUrl.clone()
      url.pathname = `/api/md/post/${slug}`
      return NextResponse.rewrite(url)
    }
  }

  // B) Transparent HTTP Content Negotiation for AI Agents & Markdown clients
  const isNegotiable =
    pathname === '/' ||
    pathname === '/works' ||
    pathname === '/radar' ||
    pathname.startsWith('/post/')

  if (!isNegotiable) {
    return NextResponse.next()
  }

  if (prefersMarkdown(req)) {
    const url = req.nextUrl.clone()
    if (pathname === '/') {
      url.pathname = '/api/md/index'
    } else if (pathname === '/works') {
      url.pathname = '/api/md/works'
    } else if (pathname === '/radar') {
      url.pathname = '/api/md/radar'
    } else if (pathname.startsWith('/post/')) {
      url.pathname = `/api/md${pathname}`
    }
    return NextResponse.rewrite(url)
  }

  // Ensure CDN caches separate HTML vs Markdown responses cleanly by Accept header
  const res = NextResponse.next()
  res.headers.set('Vary', 'Accept')
  return res
}

export const config = {
  matcher: [
    '/',
    '/index.md',
    '/home.md',
    '/works',
    '/works.md',
    '/radar',
    '/radar.md',
    '/post/:path*'
  ]
}
