import { getSiteData } from '@/lib/notion'

export const revalidate = 300

export async function GET() {
  const siteData = await getSiteData()
  const baseUrl = (siteData.config.link || process.env.NEXT_PUBLIC_LINK || process.env.SITE_URL || process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000').replace(/\/$/, '')

  const lines = [
    `# ${siteData.config.title || 'Blog'} (${baseUrl})`,
    '> 修道之初，谁不想当剑仙 — 剑仙的个人技术与随笔空间，实时直连 Notion 数据库。',
    '',
    `## Articles (${siteData.totalCount})`,
    ...siteData.posts.map(
      (p) =>
        `- [${p.title}](${baseUrl}/post/${encodeURIComponent(p.slug || p.id)}) (${p.date} · ${p.category})${p.summary ? `: ${p.summary}` : ''}`
    )
  ]

  return new Response(lines.join('\n'), {
    headers: {
      'Content-Type': 'text/plain; charset=utf-8'
    }
  })
}
