import type { Metadata } from 'next'
import RadarFeed from '@/components/RadarFeed'
import { getRadarSignals, getSiteData } from '@/lib/notion'

export const revalidate = 60

const RADAR_TITLE = '观澜雷达 · 信息流 · 剑仙'
const RADAR_DESCRIPTION =
  '由 Grok Bot 自动追踪整理的 X 深度安全文章、热点漏洞事件与前沿学术论文信息流。'

export const metadata: Metadata = {
  title: RADAR_TITLE,
  description: RADAR_DESCRIPTION,
  alternates: {
    canonical: '/radar',
    types: {
      'text/markdown': '/radar.md'
    }
  },
  openGraph: {
    type: 'website',
    locale: 'zh_CN',
    url: '/radar',
    siteName: '剑仙 · fireline.fun',
    title: RADAR_TITLE,
    description: RADAR_DESCRIPTION
  },
  twitter: {
    card: 'summary_large_image',
    title: RADAR_TITLE,
    description: RADAR_DESCRIPTION
  }
}

export default async function RadarPage() {
  const siteData = await getSiteData()
  const radarData = await getRadarSignals(siteData.radarPageId)

  return (
    <RadarFeed
      siteData={siteData}
      signals={radarData.signals}
      source={radarData.source}
      fetchedAt={radarData.fetchedAt}
    />
  )
}
