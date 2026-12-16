import BlogExperience from '@/components/BlogExperience'
import { getRadarSignals, getSiteData } from '@/lib/notion'
import { getCreatorStats } from '@/lib/creatorStats'
import { getTelemetrySnapshot } from '@/lib/telemetry'

export const revalidate = 60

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
