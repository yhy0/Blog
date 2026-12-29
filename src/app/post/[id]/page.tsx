import type { Metadata } from 'next'
import NotionArticleView from '@/components/NotionArticleView'
import { getPostRecordMap, getSiteData, type BlogPost, type SiteData } from '@/lib/notion'
import {
  extractPlainTextFromMarkdown,
  extractSsrArticleBlocks,
  getSiteBaseUrl,
  recordMapToMarkdown
} from '@/lib/notionMarkdown'
import type { ExtendedRecordMap } from 'notion-types'

export const revalidate = 60

const FALLBACK_SITE_DESCRIPTIONS = new Set([
  '修道之初，谁不想当剑仙',
  '个人技术与随笔空间 — Notion 驱动博客',
  '剑仙（fireline.fun）的个人技术与随笔空间，聚焦网络安全研究、红队攻防、AI Agent 实践与开源工程。'
])

function resolvePostDescription(
  post: BlogPost | null,
  recordMap: ExtendedRecordMap | null,
  siteData: SiteData
): string {
  const rawSummary = (post?.summary || '').trim()
  const rawTitle = (post?.title || '').trim()
  const siteDesc = (siteData.config.description || '').trim()
  const norm = (s: string) => s.replace(/\s+/g, ' ').trim().toLowerCase()

  const summaryIsGeneric =
    !rawSummary ||
    (rawTitle && norm(rawSummary) === norm(rawTitle)) ||
    (siteDesc && norm(rawSummary) === norm(siteDesc)) ||
    FALLBACK_SITE_DESCRIPTIONS.has(rawSummary)

  if (!summaryIsGeneric) {
    return rawSummary
  }

  if (recordMap) {
    const md = recordMapToMarkdown(recordMap, post?.id)
    const excerpt = extractPlainTextFromMarkdown(md, 145)
    if (excerpt && excerpt !== rawTitle) {
      return excerpt
    }
  }

  return (
    rawSummary ||
    siteDesc ||
    '剑仙（fireline.fun）的个人技术与随笔空间，聚焦网络安全研究、红队攻防、AI Agent 实践与开源工程。'
  )
}

export async function generateMetadata({
  params
}: {
  params: { id: string }
}): Promise<Metadata> {
  const siteData = await getSiteData()
  const { recordMap, post } = await getPostRecordMap(params.id, siteData)
  const baseUrl = getSiteBaseUrl(siteData)
  const slugOrId = encodeURIComponent(post?.slug || params.id)
  const title = post?.title
    ? `${post.title} · ${siteData.config.title || '剑仙'}`
    : siteData.config.title || '剑仙'
  const description = resolvePostDescription(post, recordMap, siteData)
  const canonicalPath = `/post/${slugOrId}`
  const canonicalUrl = `${baseUrl}${canonicalPath}`
  const ogImages = post?.cover ? [{ url: post.cover, alt: post.title }] : undefined

  return {
    title,
    description,
    alternates: {
      canonical: canonicalPath,
      types: {
        'text/markdown': `/post/${slugOrId}.md`
      }
    },
    openGraph: {
      type: 'article',
      locale: 'zh_CN',
      url: canonicalUrl,
      siteName: '剑仙 · fireline.fun',
      title,
      description,
      publishedTime: post?.date || undefined,
      tags: post?.tags && post.tags.length > 0 ? post.tags : undefined,
      images: ogImages
    },
    twitter: {
      card: 'summary_large_image',
      title,
      description,
      images: post?.cover ? [post.cover] : undefined
    }
  }
}

export default async function PostPage({
  params
}: {
  params: { id: string }
}) {
  const siteData = await getSiteData()
  const { recordMap, post, error } = await getPostRecordMap(params.id, siteData)
  const baseUrl = getSiteBaseUrl(siteData)
  const slugOrId = encodeURIComponent(post?.slug || params.id)
  const description = resolvePostDescription(post, recordMap, siteData)
  const ssrBlocks = recordMap ? extractSsrArticleBlocks(recordMap, post?.id) : []

  const articleJsonLd = post
    ? {
        '@context': 'https://schema.org',
        '@type': 'BlogPosting',
        headline: post.title,
        description: description || undefined,
        image: post.cover || undefined,
        datePublished: post.date || undefined,
        url: `${baseUrl}/post/${slugOrId}`,
        author: {
          '@type': 'Person',
          name: siteData.config.title || '剑仙',
          url: baseUrl
        },
        keywords: post.tags.length > 0 ? post.tags.join(', ') : undefined,
        inLanguage: 'zh-CN'
      }
    : null

  return (
    <>
      {articleJsonLd && (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(articleJsonLd) }}
        />
      )}
      <NotionArticleView
        recordMap={recordMap}
        post={post}
        error={error}
        siteData={siteData}
        ssrBlocks={ssrBlocks}
      />
    </>
  )
}
