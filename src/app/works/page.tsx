import type { Metadata } from 'next'
import WorksShowcase from '@/components/WorksShowcase'
import { getSiteData, getWorksFromNotionPage } from '@/lib/notion'
import { getCreatorStats } from '@/lib/creatorStats'

export const revalidate = 60

export const metadata: Metadata = {
  title: '开源作品陈列柜 · 剑仙',
  description: '收录公开维护的开源安全工具、工程实践与实验性项目，支持 Notion 编排与 GitHub 实时星标同步。',
  alternates: {
    canonical: '/works',
    types: {
      'text/markdown': '/works.md'
    }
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
