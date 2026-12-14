import NotionArticleView from '@/components/NotionArticleView'
import { getPostRecordMap, getSiteData } from '@/lib/notion'

export const revalidate = 60

export default async function PostPage({
  params
}: {
  params: { id: string }
}) {
  const siteData = await getSiteData()
  const { recordMap, post, error } = await getPostRecordMap(params.id, siteData)
  return (
    <NotionArticleView
      recordMap={recordMap}
      post={post}
      error={error}
      siteData={siteData}
    />
  )
}
