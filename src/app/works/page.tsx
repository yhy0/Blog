import type { Metadata } from 'next'
import WorksShowcase from '@/components/WorksShowcase'
import { getSiteData, getWorksFromNotionPage } from '@/lib/notion'
import { getCreatorStats } from '@/lib/creatorStats'

export const revalidate = 60

const WORKS_TITLE = '开源作品陈列柜 · 剑仙'
const WORKS_DESCRIPTION =
  '收录公开维护的开源安全工具、工程实践与实验性项目，支持 Notion 编排与 GitHub 实时星标同步。'

export const metadata: Metadata = {
  title: WORKS_TITLE,
  description: WORKS_DESCRIPTION,
  alternates: {
    canonical: '/works',
    types: {
      'text/markdown': '/works.md'
    }
  },
  openGraph: {
    type: 'website',
    locale: 'zh_CN',
    url: '/works',
    siteName: '剑仙 · fireline.fun',
    title: WORKS_TITLE,
    description: WORKS_DESCRIPTION
  },
  twitter: {
    card: 'summary_large_image',
    title: WORKS_TITLE,
    description: WORKS_DESCRIPTION
  }
}

export default async function WorksPage() {
  const siteData = await getSiteData()
  const [creatorStats, pageWorks] = await Promise.all([
    getCreatorStats(siteData.config.social, siteData.posts, siteData.config.link),
    siteData.works.length === 0 && siteData.worksPageId
      ? getWorksFromNotionPage(siteData.worksPageId)
      : Promise.resolve([])
  ])

  const notionWorks = siteData.works.length > 0 ? siteData.works : pageWorks

  return (
    <WorksShowcase
      siteData={siteData}
      creatorStats={creatorStats}
      notionWorks={notionWorks}
    />
  )
}
