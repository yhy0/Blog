import BlogExperience from '@/components/BlogExperience'
import { getSiteData } from '@/lib/notion'
import { getCreatorStats } from '@/lib/creatorStats'

export const revalidate = 60

export default async function HomePage() {
  const siteData = await getSiteData()
  const creatorStats = await getCreatorStats(
    siteData.config.social,
    siteData.posts,
    siteData.config.link
  )
  return <BlogExperience siteData={siteData} creatorStats={creatorStats} />
}
