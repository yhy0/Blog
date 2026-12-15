import type { MetadataRoute } from 'next'
import { getSiteData } from '@/lib/notion'
import { getSiteBaseUrl } from '@/lib/notionMarkdown'

export const revalidate = 3600

export default async function robots(): Promise<MetadataRoute.Robots> {
  const siteData = await getSiteData()
  const baseUrl = getSiteBaseUrl(siteData)

  return {
    rules: [
      {
        userAgent: [
          '*',
          'GPTBot',
          'OAI-SearchBot',
          'ChatGPT-User',
          'ClaudeBot',
          'Claude-Web',
          'Anthropic-AI',
          'PerplexityBot',
          'Perplexity-User',
          'Google-Extended',
          'Applebot-Extended'
        ],
        allow: '/',
        disallow: ['/api/telemetry']
      }
    ],
    sitemap: `${baseUrl}/sitemap.xml`,
    host: baseUrl
  }
}
