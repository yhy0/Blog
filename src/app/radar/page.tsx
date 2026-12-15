import type { Metadata } from 'next'
import RadarFeed from '@/components/RadarFeed'
import { getRadarSignals, getSiteData } from '@/lib/notion'

export const revalidate = 60

export const metadata: Metadata = {
  title: '观澜雷达 · 信息流 · 剑仙',
  description: '由 Grok Bot 自动追踪整理的 X 深度安全文章、热点漏洞事件与前沿学术论文信息流。',
  alternates: {
    canonical: '/radar',
    types: {
      'text/markdown': '/radar.md'
    }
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
