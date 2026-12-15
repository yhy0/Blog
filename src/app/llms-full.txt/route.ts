import {
  getPostRecordMap,
  getRadarSignals,
  getSiteData,
  getWorksFromNotionPage
} from '@/lib/notion'
import { getCreatorStats } from '@/lib/creatorStats'
import { recordMapToMarkdown, renderLlmsFullTxt } from '@/lib/notionMarkdown'

export const revalidate = 300

export async function GET() {
  const siteData = await getSiteData()
  const aboutPage = siteData.pages.find(
    (p) => !p.externalUrl && /^(about|关于)$/i.test((p.slug || p.title).trim())
  )

  const [creatorStats, radarData, pageWorks, aboutData] = await Promise.all([
    getCreatorStats(siteData.config.social, siteData.posts, siteData.config.link),
    getRadarSignals(siteData.radarPageId),
    siteData.works.length === 0 && siteData.worksPageId
      ? getWorksFromNotionPage(siteData.worksPageId)
      : Promise.resolve([]),
    aboutPage ? getPostRecordMap(aboutPage.id, siteData) : Promise.resolve(null)
  ])

  const notionWorks = siteData.works.length > 0 ? siteData.works : pageWorks
  const aboutMarkdown = aboutData?.recordMap
    ? recordMapToMarkdown(aboutData.recordMap, aboutPage?.id)
    : undefined

  const body = renderLlmsFullTxt(
    siteData,
    creatorStats,
    notionWorks,
    radarData.signals,
    aboutMarkdown
  )

  return new Response(body, {
    headers: {
      'Content-Type': 'text/plain; charset=utf-8',
      'Cache-Control': 'public, s-maxage=300, stale-while-revalidate=600'
    }
  })
}
