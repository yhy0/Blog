import type { Metadata } from 'next'
import NotionArticleView from '@/components/NotionArticleView'
import { getPostRecordMap, getSiteData } from '@/lib/notion'
import { getSiteBaseUrl } from '@/lib/notionMarkdown'

export const revalidate = 60

export async function generateMetadata({
  params
}: {
  params: { id: string }
}): Promise<Metadata> {
  const siteData = await getSiteData()
  const { post } = await getPostRecordMap(params.id, siteData)
  const slugOrId = encodeURIComponent(post?.slug || params.id)
  const title = post?.title ? `${post.title} · ${siteData.config.title || '剑仙'}` : siteData.config.title || '剑仙'
  const description = post?.summary || siteData.config.description || '修道之初，谁不想当剑仙'

  return {
    title,
    description,
    alternates: {
      canonical: `/post/${slugOrId}`,
      types: {
        'text/markdown': `/post/${slugOrId}.md`
      }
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

  const articleJsonLd = post
    ? {
        '@context': 'https://schema.org',
        '@type': 'BlogPosting',
        headline: post.title,
        description: post.summary || undefined,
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
      />
    </>
  )
}
