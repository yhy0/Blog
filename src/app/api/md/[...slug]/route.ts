import { NextRequest, NextResponse } from 'next/server'
import {
  getPostRecordMap,
  getRadarSignals,
  getSiteData,
  getWorksFromNotionPage
} from '@/lib/notion'
import { getCreatorStats } from '@/lib/creatorStats'
import {
  getSiteBaseUrl,
  renderHomeMarkdown,
  renderPostMarkdown,
  renderRadarMarkdown,
  renderWorksMarkdown
} from '@/lib/notionMarkdown'

export const dynamic = 'force-dynamic'

function markdownResponse(body: string, canonicalUrl: string, status = 200): NextResponse {
  return new NextResponse(body, {
    status,
    headers: {
      'Content-Type': 'text/markdown; charset=utf-8',
      'Cache-Control': 'public, s-maxage=120, stale-while-revalidate=300',
      Vary: 'Accept',
      Link: `<${canonicalUrl}>; rel="canonical"`,
      'X-Content-Format': 'markdown',
      'X-Robots-Tag': 'noindex, follow'
    }
  })
}

export async function GET(
  _req: NextRequest,
  context: { params: { slug: string[] } }
) {
  const segments = (context.params.slug || []).map((s) => decodeURIComponent(s))
  const head = (segments[0] || 'index').replace(/\.md$/i, '').toLowerCase()

  const siteData = await getSiteData()
  const baseUrl = getSiteBaseUrl(siteData)

  if (head === 'index' || head === 'home') {
    const [creatorStats, radarData] = await Promise.all([
      getCreatorStats(siteData.config.social, siteData.posts, siteData.config.link),
      getRadarSignals(siteData.radarPageId)
    ])
    const md = renderHomeMarkdown(siteData, creatorStats, radarData.signals)
    return markdownResponse(md, `${baseUrl}/`)
  }

  if (head === 'works') {
    const [creatorStats, pageWorks] = await Promise.all([
      getCreatorStats(siteData.config.social, siteData.posts, siteData.config.link),
      siteData.works.length === 0 && siteData.worksPageId
        ? getWorksFromNotionPage(siteData.worksPageId)
        : Promise.resolve([])
    ])
    const notionWorks = siteData.works.length > 0 ? siteData.works : pageWorks
    const md = renderWorksMarkdown(siteData, creatorStats, notionWorks)
    return markdownResponse(md, `${baseUrl}/works`)
  }

  if (head === 'radar') {
    const radarData = await getRadarSignals(siteData.radarPageId)
    const md = renderRadarMarkdown(siteData, radarData.signals)
    return markdownResponse(md, `${baseUrl}/radar`)
  }

  if (head === 'post' && segments.length >= 2) {
    const rawId = segments.slice(1).join('/').replace(/\.md$/i, '')
    const { recordMap, post, error } = await getPostRecordMap(rawId, siteData)
    if (!post && error) {
      return markdownResponse(`# 404 Not Found\n\n未找到对应的文章或页面：\`${rawId}\`\n`, `${baseUrl}/post/${encodeURIComponent(rawId)}`, 404)
    }
    const targetPost = post || {
      id: rawId.replace(/-/g, ''),
      slug: rawId,
      title: rawId,
      summary: '',
      category: '文章',
      tags: [],
      date: '',
      timestamp: Date.now(),
      cover: '',
      type: 'Post',
      status: 'Published'
    }
    const md = renderPostMarkdown(targetPost, recordMap, baseUrl)
    const canonical = `${baseUrl}/post/${encodeURIComponent(targetPost.slug || targetPost.id)}`
    return markdownResponse(md, canonical)
  }

  // Allow direct slug shorthand like /about.md -> resolves matching page/post
  const fallbackId = segments.join('/').replace(/\.md$/i, '')
  const { recordMap, post, error } = await getPostRecordMap(fallbackId, siteData)
  if (post && !error) {
    const md = renderPostMarkdown(post, recordMap, baseUrl)
    return markdownResponse(md, `${baseUrl}/post/${encodeURIComponent(post.slug || post.id)}`)
  }

  return markdownResponse(
    `# 404 Not Found\n\n未找到对应 Markdown 资源。可从 [${baseUrl}/llms.txt](${baseUrl}/llms.txt) 查看全站索引。\n`,
    `${baseUrl}/`,
    404
  )
}
