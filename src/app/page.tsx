import BlogExperience from '@/components/BlogExperience'
import { getRadarSignals, getSiteData } from '@/lib/notion'
import { getCreatorStats } from '@/lib/creatorStats'

export const revalidate = 60

export default async function HomePage() {
  const siteData = await getSiteData()
  const [creatorStats, radarData] = await Promise.all([
    getCreatorStats(
      siteData.config.social,
      siteData.posts,
      siteData.config.link
    ),
    getRadarSignals(siteData.radarPageId)
  ])
  return (
    <BlogExperience
      siteData={siteData}
      creatorStats={creatorStats}
      radarSignals={radarData.signals}
    />
  )
}
