import type { MetadataRoute } from 'next'
import { getSiteData } from '@/lib/notion'
import { getSiteBaseUrl } from '@/lib/notionMarkdown'

export const revalidate = 300

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const siteData = await getSiteData()
  const baseUrl = getSiteBaseUrl(siteData)
  const now = new Date()

  const entries: MetadataRoute.Sitemap = [
    {
      url: `${baseUrl}/`,
      lastModified: now,
      changeFrequency: 'daily',
      priority: 1
    },
    {
      url: `${baseUrl}/works`,
      lastModified: now,
      changeFrequency: 'weekly',
      priority: 0.9
    },
    {
      url: `${baseUrl}/radar`,
      lastModified: now,
      changeFrequency: 'daily',
      priority: 0.9
    },
    {
      url: `${baseUrl}/llms.txt`,
      lastModified: now,
      changeFrequency: 'daily',
      priority: 0.8
    },
    {
      url: `${baseUrl}/llms-full.txt`,
      lastModified: now,
      changeFrequency: 'daily',
      priority: 0.8
    }
  ]

  for (const pg of siteData.pages) {
    if (pg.externalUrl) continue
    entries.push({
      url: `${baseUrl}/post/${encodeURIComponent(pg.slug || pg.id)}`,
      lastModified: now,
      changeFrequency: 'monthly',
      priority: 0.7
    })
  }

  for (const post of siteData.posts) {
    const parsedDate = post.date ? new Date(post.date) : now
    entries.push({
      url: `${baseUrl}/post/${encodeURIComponent(post.slug || post.id)}`,
      lastModified: Number.isNaN(parsedDate.getTime()) ? now : parsedDate,
      changeFrequency: 'monthly',
      priority: 0.8
    })
  }

  return entries
}
