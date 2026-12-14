import { getSiteData } from '@/lib/notion'

export const revalidate = 300

function escapeXml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;')
}

export async function GET() {
  const siteData = await getSiteData()
  const siteUrl = (siteData.config.link || process.env.NEXT_PUBLIC_LINK || process.env.SITE_URL || process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000').replace(/\/$/, '')

  const items = siteData.posts
    .slice(0, 30)
    .map((post) => {
      const link = post.externalUrl || `${siteUrl}/post/${encodeURIComponent(post.slug || post.id)}`
      const pubDate = new Date(post.timestamp || Date.now()).toUTCString()
      return `    <item>
      <title>${escapeXml(post.title)}</title>
      <link>${escapeXml(link)}</link>
      <guid isPermaLink="true">${escapeXml(link)}</guid>
      <pubDate>${pubDate}</pubDate>
      <category>${escapeXml(post.category)}</category>
      <description>${escapeXml(post.summary || post.title)}</description>
    </item>`
    })
    .join('\n')

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
  <channel>
    <title>剑仙 · 修道之初，谁不想当剑仙</title>
    <link>${escapeXml(siteUrl)}</link>
    <description>${escapeXml(siteData.config.description || siteData.config.bio || siteData.config.title)}</description>
    <language>zh-CN</language>
    <atom:link href="${escapeXml(siteUrl)}/rss.xml" rel="self" type="application/rss+xml" />
${items}
  </channel>
</rss>`

  return new Response(xml, {
    headers: {
      'Content-Type': 'application/xml; charset=utf-8',
      'Cache-Control': 'public, s-maxage=300, stale-while-revalidate=600'
    }
  })
}
