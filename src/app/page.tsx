import type { Metadata } from 'next'
import BlogExperience from '@/components/BlogExperience'
import { getRadarSignals, getSiteData } from '@/lib/notion'
import { getCreatorStats } from '@/lib/creatorStats'
import { getTelemetrySnapshot } from '@/lib/telemetry'

export const revalidate = 60

const HOME_TITLE = '剑仙 · 修道之初，谁不想当剑仙'
const HOME_DESCRIPTION =
  '剑仙（fireline.fun）的个人技术与随笔空间，聚焦网络安全研究、红队攻防、AI Agent 实践与开源工程。'

export const metadata: Metadata = {
  title: HOME_TITLE,
  description: HOME_DESCRIPTION,
  alternates: {
    canonical: '/',
    types: {
      'text/markdown': '/index.md',
      'application/rss+xml': '/rss.xml'
    }
  },
  openGraph: {
    type: 'website',
    locale: 'zh_CN',
    url: '/',
    siteName: '剑仙 · fireline.fun',
    title: HOME_TITLE,
    description: HOME_DESCRIPTION
  },
  twitter: {
    card: 'summary_large_image',
    title: HOME_TITLE,
    description: HOME_DESCRIPTION
  }
}

export default async function HomePage() {
  const siteData = await getSiteData()
  const [creatorStats, radarData, telemetry] = await Promise.all([
    getCreatorStats(
      siteData.config.social,
      siteData.posts,
      siteData.config.link
    ),
    getRadarSignals(siteData.radarPageId),
    getTelemetrySnapshot(siteData.config.link)
  ])
  return (
    <BlogExperience
      siteData={siteData}
      creatorStats={creatorStats}
      radarSignals={radarData.signals}
      dailyTrend={telemetry.dailyTrend}
    />
  )
}
