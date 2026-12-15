import { getRadarSignals, getSiteData, getWorksFromNotionPage } from '@/lib/notion'
import { renderLlmsTxt } from '@/lib/notionMarkdown'

export const revalidate = 300

export async function GET() {
  const siteData = await getSiteData()
  const [radarData, pageWorks] = await Promise.all([
    getRadarSignals(siteData.radarPageId),
    siteData.works.length === 0 && siteData.worksPageId
      ? getWorksFromNotionPage(siteData.worksPageId)
      : Promise.resolve([])
  ])

  const notionWorks = siteData.works.length > 0 ? siteData.works : pageWorks
  const body = renderLlmsTxt(siteData, notionWorks, radarData.signals)

  return new Response(body, {
    headers: {
      'Content-Type': 'text/plain; charset=utf-8',
      'Cache-Control': 'public, s-maxage=300, stale-while-revalidate=600'
    }
  })
}
