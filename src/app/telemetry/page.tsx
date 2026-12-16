import type { Metadata } from 'next'
import TelemetryDashboard from '@/components/TelemetryDashboard'
import { getSiteData } from '@/lib/notion'
import { getCreatorStats } from '@/lib/creatorStats'
import { getTelemetrySnapshot } from '@/lib/telemetry'

export const dynamic = 'force-dynamic'

export async function generateMetadata(): Promise<Metadata> {
  const siteData = await getSiteData()
  const siteTitle = siteData.config.title || '剑仙'
  return {
    title: `全网遥测 · ${siteTitle}`,
    description: `${siteTitle} 的全球实时访问态势、热门地区、操作系统与浏览器分布`
  }
}

export default async function TelemetryPage() {
  const siteData = await getSiteData()
  const [telemetry, creatorStats] = await Promise.all([
    getTelemetrySnapshot(siteData.config.link),
    getCreatorStats(siteData.config.social, siteData.posts, siteData.config.link)
  ])

  return (
    <TelemetryDashboard
      siteData={siteData}
      initialTelemetry={telemetry}
      creatorStats={creatorStats}
    />
  )
}
