import { NotionAPI } from 'notion-client'
import { getDateValue, getTextContent, idToUuid } from 'notion-utils'
import type { ExtendedRecordMap } from 'notion-types'

export interface BlogPost {
  id: string
  slug: string
  title: string
  summary: string
  category: string
  tags: string[]
  date: string
  timestamp: number
  cover: string
  type: string
  status: string
  wechatUrl?: string
  wechatReads?: number
  originPlatform?: string
  externalUrl?: string
}

export interface NavPage {
  id: string
  slug: string
  title: string
  type: string
  externalUrl?: string
}

export interface WorkItem {
  id: string
  slug: string
  title: string
  summary: string
  category: string
  tags: string[]
  cover: string
  githubUrl: string
  demoUrl: string
  status: string
  featured: boolean
  order: number
  date: string
  hasDetailPage: boolean
  source: 'notion-db' | 'notion-page'
}

export type RadarCategory = 'x' | 'incident' | 'paper' | 'other'
export type RadarPriority = 'high' | 'medium' | 'normal'

export interface RadarSignal {
  id: string
  title: string
  category: RadarCategory
  categoryLabel: string
  summary: string
  comment: string
  url: string
  source: string
  tags: string[]
  priority: RadarPriority
  priorityLabel: string
  date: string
  timestamp: number
}

export interface CommentConfig {
  twikooEnvId: string
  twikooCdnUrl: string
  giscusRepo: string
  giscusRepoId: string
  giscusCategory: string
  giscusCategoryId: string
  giscusMapping: string
  giscusLang: string
  giscusHost: string
  walineServerUrl: string
  utterancesRepo: string
  artalkServer: string
  artalkJs: string
  artalkCss: string
  cusdisAppId: string
  cusdisHost: string
  gitalkRepo: string
  gitalkOwner: string
  gitalkAdmin: string
  gitalkClientId: string
  gitalkClientSecret: string
  valineAppId: string
  valineAppKey: string
  valineServerUrls: string
  valinePlaceholder: string
  loadedNotionConfigKeys?: string[]
}

export interface SocialConfig {
  githubUsername: string
  xHandle: string
  xUrl: string
  xFollowers: string
  xFollowing: string
  xRecentPost: string
  wechatName: string
  wechatFans: string
  wechatDesc: string
  wechatQr: string
  wechatTotalReads: number
  sitePvBase: number
}

export interface AnalyticsConfig {
  baiduId: string
  googleId: string
  clarityId: string
  umamiId: string
  umamiHost: string
  cfBeaconToken: string
}

export interface SiteConfig {
  title: string
  bio: string
  description: string
  keywords: string
  greetingWords: string[]
  link: string
  since: string
  github: string
  avatar: string
  favicon: string
  customMenu: boolean
  social: SocialConfig
  analytics: AnalyticsConfig
  comments: CommentConfig
}

export interface SiteData {
  posts: BlogPost[]
  pages: NavPage[]
  works: WorkItem[]
  worksPageId?: string
  radarPageId?: string
  categories: { name: string; count: number }[]
  tags: { name: string; count: number }[]
  config: SiteConfig
  totalCount: number
  fetchedAt: string
  sourceId: string
  error?: string
}

const DEFAULT_SITE_CONFIG: SiteConfig = {
  title: '剑仙',
  bio: '',
  description: '',
  keywords: '',
  greetingWords: [],
  link: process.env.NEXT_PUBLIC_LINK || process.env.SITE_URL || process.env.NEXT_PUBLIC_SITE_URL || '',
  since: String(new Date().getFullYear()),
  github: '',
  avatar: '',
  favicon: '',
  customMenu: true,
  social: {
    githubUsername: process.env.GITHUB_USERNAME || '',
    xHandle: process.env.X_USERNAME || '',
    xUrl: process.env.X_USERNAME ? `https://x.com/${process.env.X_USERNAME.replace(/^@/, '')}` : '',
    xFollowers: process.env.X_FOLLOWERS || '',
    xFollowing: process.env.X_FOLLOWING || '',
    xRecentPost: '',
    wechatName: process.env.WECHAT_NAME || '',
    wechatFans: process.env.WECHAT_FANS || '',
    wechatDesc: process.env.WECHAT_DESC || '',
    wechatQr: process.env.WECHAT_QR || '',
    wechatTotalReads: Number(process.env.WECHAT_TOTAL_READS || 0) || 0,
    sitePvBase: Number(process.env.SITE_PV_BASE || 0) || 0
  },
  analytics: {
    baiduId: process.env.ANALYTICS_BAIDU_ID || process.env.NEXT_PUBLIC_ANALYTICS_BAIDU_ID || '',
    googleId: process.env.ANALYTICS_GOOGLE_ID || process.env.NEXT_PUBLIC_ANALYTICS_GOOGLE_ID || '',
    clarityId: process.env.CLARITY_ID || process.env.NEXT_PUBLIC_CLARITY_ID || '',
    umamiId: process.env.UMAMI_ID || process.env.NEXT_PUBLIC_UMAMI_ID || '',
    umamiHost: process.env.UMAMI_HOST || process.env.NEXT_PUBLIC_UMAMI_HOST || '',
    cfBeaconToken: process.env.CF_BEACON_TOKEN || process.env.NEXT_PUBLIC_CF_BEACON_TOKEN || process.env.ANALYTICS_CF_TOKEN || ''
  },
  comments: {
    twikooEnvId: process.env.NEXT_PUBLIC_COMMENT_ENV_ID || '',
    twikooCdnUrl: process.env.NEXT_PUBLIC_COMMENT_TWIKOO_CDN_URL || '',
    giscusRepo: process.env.NEXT_PUBLIC_COMMENT_GISCUS_REPO || '',
    giscusRepoId: process.env.NEXT_PUBLIC_COMMENT_GISCUS_REPO_ID || '',
    giscusCategory: process.env.NEXT_PUBLIC_COMMENT_GISCUS_CATEGORY || '',
    giscusCategoryId: process.env.NEXT_PUBLIC_COMMENT_GISCUS_CATEGORY_ID || '',
    giscusMapping: process.env.NEXT_PUBLIC_COMMENT_GISCUS_MAPPING || 'pathname',
    giscusLang: process.env.NEXT_PUBLIC_COMMENT_GISCUS_LANG || 'zh-CN',
    giscusHost: process.env.COMMENT_GISCUS_HOST || process.env.NEXT_PUBLIC_COMMENT_GISCUS_HOST || '',
    walineServerUrl: process.env.NEXT_PUBLIC_WALINE_SERVER_URL || '',
    utterancesRepo: process.env.NEXT_PUBLIC_COMMENT_UTTERRANCES_REPO || '',
    artalkServer: process.env.NEXT_PUBLIC_COMMENT_ARTALK_SERVER || '',
    artalkJs: process.env.NEXT_PUBLIC_COMMENT_ARTALK_JS || '',
    artalkCss: process.env.NEXT_PUBLIC_COMMENT_ARTALK_CSS || '',
    cusdisAppId: process.env.NEXT_PUBLIC_COMMENT_CUSDIS_APP_ID || '',
    cusdisHost: process.env.NEXT_PUBLIC_COMMENT_CUSDIS_HOST || '',
    gitalkRepo: process.env.NEXT_PUBLIC_COMMENT_GITALK_REPO || '',
    gitalkOwner: process.env.NEXT_PUBLIC_COMMENT_GITALK_OWNER || '',
    gitalkAdmin: process.env.NEXT_PUBLIC_COMMENT_GITALK_ADMIN || '',
    gitalkClientId: process.env.NEXT_PUBLIC_COMMENT_GITALK_CLIENT_ID || '',
    gitalkClientSecret: process.env.NEXT_PUBLIC_COMMENT_GITALK_CLIENT_SECRET || '',
    valineAppId: process.env.NEXT_PUBLIC_VALINE_ID || '',
    valineAppKey: process.env.NEXT_PUBLIC_VALINE_KEY || '',
    valineServerUrls: process.env.NEXT_PUBLIC_VALINE_SERVER_URLS || '',
    valinePlaceholder: process.env.NEXT_PUBLIC_COMMENT_VALINE_PLACEHOLDER || '抢个沙发吧~'
  }
}

let cachedClient: NotionAPI | null = null

const SITE_CACHE_TTL_MS = 60 * 1000
const POST_CACHE_TTL_MS = 60 * 1000

let siteDataCache: { data: SiteData; expiresAt: number } | null = null
let siteDataInFlight: Promise<SiteData> | null = null

const postRecordCache = new Map<
  string,
  { result: { recordMap: ExtendedRecordMap | null; post: BlogPost | null; error?: string }; expiresAt: number }
>()
const postRecordInFlight = new Map<
  string,
  Promise<{ recordMap: ExtendedRecordMap | null; post: BlogPost | null; error?: string }>
>()

function createNotionClient(options?: { anonymous?: boolean; apiBaseUrl?: string }): NotionAPI {
  const baseUrl = (
    options?.apiBaseUrl ||
    process.env.API_BASE_URL ||
    process.env.NOTION_API_BASE_URL ||
    'https://www.notion.so/api/v3'
  ).trim()

  return new NotionAPI({
    apiBaseUrl: baseUrl,
    activeUser: options?.anonymous ? undefined : process.env.NOTION_ACTIVE_USER || undefined,
    authToken: options?.anonymous ? undefined : process.env.NOTION_TOKEN_V2 || undefined,
    userTimeZone: 'Asia/Shanghai',
    ofetchOptions: {
      retry: 1,
      headers: {
        'user-agent':
          'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36',
        accept: 'application/json, text/plain, */*',
        'accept-language': 'zh-CN,zh;q=0.9,en;q=0.8'
      }
    }
  })
}

export function getNotionClient(): NotionAPI {
  if (!cachedClient) {
    cachedClient = createNotionClient()
  }
  return cachedClient
}

async function getPageResilient(pageId: string): Promise<ExtendedRecordMap> {
  const primary = getNotionClient()
  try {
    return await primary.getPage(pageId)
  } catch (err: any) {
    const msg = String(err?.message || err || '')
    const is403 = msg.includes('403') || err?.statusCode === 403 || err?.status === 403
    if (is403 && (process.env.NOTION_TOKEN_V2 || process.env.NOTION_ACTIVE_USER)) {
      console.warn('[notion] 403 with authToken; retrying anonymously for public page...')
      const anonClient = createNotionClient({ anonymous: true })
      const res = await anonClient.getPage(pageId)
      cachedClient = anonClient
      return res
    }
    throw err
  }
}

function unwrapValue<T = any>(entry: any): T | undefined {
  if (!entry) return undefined
  if (entry.value && typeof entry.value === 'object' && 'value' in entry.value && entry.value.value) {
    return entry.value.value as T
  }
  return entry.value as T
}

function getIdCandidates(id: string): string[] {
  const set = new Set<string>([id])
  const clean = id.replace(/-/g, '')
  set.add(clean)
  if (/^[0-9a-fA-F]{32}$/.test(clean)) {
    set.add(
      `${clean.slice(0, 8)}-${clean.slice(8, 12)}-${clean.slice(12, 16)}-${clean.slice(16, 20)}-${clean.slice(20)}`
    )
  }
  try {
    set.add(idToUuid(id))
  } catch {
    // ignore
  }
  return Array.from(set)
}

function findById(map: Record<string, any> | undefined, id: string | undefined): any {
  if (!map || !id) return undefined
  for (const key of getIdCandidates(id)) {
    if (map[key]) return map[key]
  }
  return undefined
}

function mapNotionImageUrl(url: string | undefined, blockId: string): string {
  if (!url) return ''
  if (url.startsWith('data:')) return url
  if (url.startsWith('/images')) {
    return `https://www.notion.so${url}`
  }
  if (url.startsWith('https://www.notion.so/image/')) {
    return url
  }
  if (url.startsWith('http://') || url.startsWith('https://')) {
    const encoded = encodeURIComponent(url.split('?')[0])
    const isNotionAws =
      url.includes('s3.us-west-2.amazonaws.com') ||
      url.includes('prod-files-secure') ||
      url.includes('notion.so')
    if (isNotionAws) {
      return `https://www.notion.so/image/${encoded}?table=block&id=${blockId}&cache=v2`
    }
    return url
  }
  return ''
}

function extractAllPageIds(
  collectionQuery: Record<string, any> | undefined,
  collectionId: string,
  collectionView: Record<string, any> | undefined,
  viewIds: string[]
): string[] {
  const pageSet = new Set<string>()
  const viewQuery = findById(collectionQuery, collectionId)

  if (viewQuery) {
    const viewsToInspect = Object.values(viewQuery)
    for (const viewData of viewsToInspect as any[]) {
      const candidateLists = [
        viewData?.collection_group_results?.blockIds,
        viewData?.reducerResults?.collection_group_results?.blockIds,
        viewData?.results?.blockIds,
        viewData?.blockIds
      ]
      for (const ids of candidateLists) {
        if (Array.isArray(ids)) {
          for (const id of ids) {
            if (typeof id === 'string') pageSet.add(id)
          }
        }
      }
    }
  }

  if (pageSet.size === 0 && collectionView) {
    for (const vid of viewIds) {
      const cv = unwrapValue<any>(findById(collectionView, vid))
      const pageSort = cv?.page_sort
      if (Array.isArray(pageSort)) {
        for (const id of pageSort) pageSet.add(id)
      }
    }
  }

  return Array.from(pageSet)
}

function formatDateYMD(ts: number): string {
  const d = new Date(ts)
  if (Number.isNaN(d.getTime())) return ''
  const y = d.getFullYear()
  const m = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${y}-${m}-${day}`
}

function normalizeSlug(slug: string): string {
  return slug.trim().replace(/^\/+|\/+$/g, '').toLowerCase()
}

// Fetch & parse the Notion `CONFIG` (配置中心) inline table just like NotionNext
async function fetchNotionConfigMap(
  notion: NotionAPI,
  configPageId: string
): Promise<Record<string, string>> {
  const result: Record<string, string> = {}
  try {
    const cfgRecordMap = await getPageResilient(idToUuid(configPageId))
    const blockMap = cfgRecordMap.block || {}
    const collectionMap = cfgRecordMap.collection || {}
    const collectionViewMap = cfgRecordMap.collection_view || {}
    const collectionQuery = (cfgRecordMap as any).collection_query || {}

    const rootBlock = unwrapValue<any>(findById(blockMap, configPageId))
    const contentIds: string[] = rootBlock?.content || []

    let tableCollectionId: string | undefined
    let tableViewIds: string[] = []

    const getBlockColId = (b: any): string | undefined =>
      b?.collection_id || b?.format?.collection_pointer?.id

    for (const cid of contentIds) {
      const b = unwrapValue<any>(findById(blockMap, cid))
      const colId = getBlockColId(b)
      if ((b?.type === 'collection_view' || b?.type === 'collection_view_page') && colId) {
        tableCollectionId = colId
        tableViewIds = b.view_ids || []
        break
      }
    }

    if (!tableCollectionId) {
      for (const entry of Object.values(blockMap)) {
        const b = unwrapValue<any>(entry)
        const colId = getBlockColId(b)
        if ((b?.type === 'collection_view' || b?.type === 'collection_view_page') && colId) {
          tableCollectionId = colId
          tableViewIds = b.view_ids || []
          break
        }
      }
    }

    if (!tableCollectionId && Object.keys(collectionMap).length > 0) {
      tableCollectionId = Object.keys(collectionMap)[0]
    }

    if (!tableCollectionId) return result

    const colEntry = unwrapValue<any>(findById(collectionMap, tableCollectionId))
    const schema: Record<string, { name: string; type: string }> = colEntry?.schema || {}
    const rowIdSet = new Set<string>(
      extractAllPageIds(collectionQuery, tableCollectionId, collectionViewMap, tableViewIds)
    )
    const normTableColId = tableCollectionId.replace(/-/g, '')
    for (const [bid, entry] of Object.entries(blockMap)) {
      const b = unwrapValue<any>(entry)
      if (b?.type === 'page' && b?.parent_id && String(b.parent_id).replace(/-/g, '') === normTableColId) {
        rowIdSet.add(bid)
      }
    }
    const rowIds = Array.from(rowIdSet)

    for (const rid of rowIds) {
      const row = unwrapValue<any>(findById(blockMap, rid))
      if (!row?.properties) continue

      const rowProps: Record<string, string> = {}
      for (const [k, rawVal] of Object.entries(row.properties)) {
        const s = schema[k]
        if (!s) continue
        rowProps[s.name.trim()] = getTextContent(rawVal as any).trim()
      }

      const enableVal = (rowProps['启用'] || rowProps['Enable'] || rowProps['enable'] || '').toLowerCase()
      const enabled = enableVal === 'yes' || enableVal === 'true' || enableVal === '是'
      const key = (rowProps['配置名'] || rowProps['Name'] || rowProps['name'] || '').trim()
      const value = (rowProps['配置值'] || rowProps['Value'] || rowProps['value'] || '').trim()

      if (enabled && key && value) {
        result[key] = value
      }
    }

    // Support NotionNext INLINE_CONFIG JSON merge
    if (result.INLINE_CONFIG) {
      try {
        const parsed = JSON.parse(result.INLINE_CONFIG)
        if (parsed && typeof parsed === 'object') {
          for (const [k, v] of Object.entries(parsed)) {
            if (v !== undefined && v !== null && String(v).trim() !== '') {
              result[k] = String(v).trim()
            }
          }
        }
      } catch {
        // ignore invalid INLINE_CONFIG JSON
      }
    }
  } catch (err) {
    console.warn('[notion] Failed to read CONFIG table:', err)
  }
  return result
}

const BUILTIN_MENU_SLUGS = new Set([
  '',
  'home',
  'archive',
  'archives',
  'category',
  'categories',
  'tag',
  'tags',
  'works',
  'projects',
  'portfolio',
  'radar',
  'intel',
  'signal',
  'signals',
  'search',
  'rss',
  'feed'
])

const BUILTIN_MENU_TITLES = new Set([
  '首页',
  '归档',
  '历史归档',
  '分类',
  '文章分类',
  '标签',
  '文章标签',
  '作品',
  '作品集',
  '开源作品',
  '作品陈列',
  '情报',
  '情报流',
  '信息流',
  '安全情报',
  '观澜雷达',
  '搜索',
  '文章',
  '文稿',
  'archive',
  'category',
  'tag',
  'works',
  'projects',
  'portfolio',
  'radar',
  'intel',
  'search'
])

const WORK_TYPE_NAMES = new Set([
  'project',
  'projects',
  'work',
  'works',
  'portfolio',
  'opensource',
  'open-source',
  '作品',
  '开源',
  '开源作品',
  '项目'
])

const WORKS_PAGE_SLUGS = new Set(['works', 'projects', 'portfolio'])
const RADAR_PAGE_SLUGS = new Set(['radar', 'intel', 'signal', 'signals', 'feed'])

function normalizeGithubUrl(raw: string): string {
  const val = raw.trim()
  if (!val) return ''
  if (/^https?:\/\//i.test(val)) return val
  if (/^[a-zA-Z0-9_.-]+\/[a-zA-Z0-9_.-]+$/.test(val)) {
    return `https://github.com/${val}`
  }
  return ''
}

function parseBoolFlag(raw: any): boolean {
  const val = Array.isArray(raw) ? String(raw[0] || '') : String(raw || '')
  return ['yes', 'true', '是', '1', 'featured', '精选', '置顶', '★'].includes(val.trim().toLowerCase())
}

function parseOrderNumber(raw: any, fallback = 999): number {
  const val = Array.isArray(raw) ? String(raw[0] || '') : String(raw || '')
  const n = parseInt(val.replace(/[^0-9-]/g, ''), 10)
  return Number.isFinite(n) ? n : fallback
}

export async function getSiteData(): Promise<SiteData> {
  const now = Date.now()
  if (siteDataCache && siteDataCache.expiresAt > now) {
    return siteDataCache.data
  }
  if (siteDataInFlight) {
    return siteDataInFlight
  }

  siteDataInFlight = fetchSiteDataUncached().then((data) => {
    if (!data.error && (data.posts.length > 0 || data.pages.length > 0)) {
      siteDataCache = { data, expiresAt: Date.now() + SITE_CACHE_TTL_MS }
    }
    return data
  }).finally(() => {
    siteDataInFlight = null
  })

  return siteDataInFlight
}

async function fetchSiteDataUncached(): Promise<SiteData> {
  const rawPageId = (process.env.NOTION_PAGE_ID || '').split(',')[0].trim()
  if (!rawPageId) {
    return {
      posts: [],
      pages: [],
      works: [],
      categories: [],
      tags: [],
      config: DEFAULT_SITE_CONFIG,
      totalCount: 0,
      fetchedAt: new Date().toISOString(),
      sourceId: '',
      error: '未配置 NOTION_PAGE_ID 环境变量，请在 .env.local 或 Vercel Environment Variables 中配置。'
    }
  }
  const pageId = idToUuid(rawPageId)
  const notion = getNotionClient()

  try {
    const recordMap = await getPageResilient(pageId)
    const blockMap = recordMap.block || {}
    const collectionMap = recordMap.collection || {}
    const collectionViewMap = recordMap.collection_view || {}
    const collectionQuery = (recordMap as any).collection_query || {}

    const rootBlock =
      unwrapValue<any>(findById(blockMap, pageId)) || unwrapValue<any>(Object.values(blockMap)[0])
    let collectionId: string | undefined = rootBlock?.collection_id
    let viewIds: string[] = rootBlock?.view_ids || []

    if (!collectionId) {
      for (const entry of Object.values(blockMap)) {
        const val = unwrapValue<any>(entry)
        if (val?.collection_id) {
          collectionId = val.collection_id
          viewIds = val.view_ids || []
          break
        }
      }
    }

    const collectionEntry = collectionId
      ? unwrapValue<any>(findById(collectionMap, collectionId))
      : unwrapValue<any>(Object.values(collectionMap)[0])

    if (!collectionId && collectionEntry?.id) {
      collectionId = collectionEntry.id
    }

    const schema: Record<string, { name: string; type: string }> = collectionEntry?.schema || {}
    const pageIdSet = new Set<string>(
      collectionId
        ? extractAllPageIds(collectionQuery, collectionId, collectionViewMap, viewIds)
        : []
    )
    if (collectionId) {
      const normRootColId = collectionId.replace(/-/g, '')
      for (const [bid, entry] of Object.entries(blockMap)) {
        const val = unwrapValue<any>(entry)
        if (
          val?.type === 'page' &&
          val?.parent_id &&
          String(val.parent_id).replace(/-/g, '') === normRootColId
        ) {
          pageIdSet.add(bid)
        }
      }
    }
    const pageIds = Array.from(pageIdSet)

    const posts: BlogPost[] = []
    const works: WorkItem[] = []
    const menuItems: { id: string; slug: string; normSlug: string; title: string; type: string; externalUrl?: string }[] = []
    const pageItems: { id: string; slug: string; normSlug: string; title: string; type: string; externalUrl?: string }[] = []
    let configPageId: string | null = null
    let worksPageId: string | undefined
    let radarPageId: string | undefined

    for (const pid of pageIds) {
      const val = unwrapValue<any>(findById(blockMap, pid))
      if (!val || val.type !== 'page') continue

      const props: Record<string, any> = {}
      const rawProps = Object.entries(val.properties || {})
      for (const [key, rawVal] of rawProps) {
        const schemaItem = schema[key]
        if (!schemaItem) continue
        const propName = schemaItem.name.toLowerCase().trim()
        if (schemaItem.type === 'date') {
          const dv = getDateValue(rawVal as any)
          props[propName] = dv?.start_date || ''
        } else if (schemaItem.type === 'select' || schemaItem.type === 'multi_select') {
          const txt = getTextContent(rawVal as any)
          props[propName] = txt
            ? txt
                .split(',')
                .map((s) => s.trim())
                .filter(Boolean)
            : []
        } else {
          props[propName] = getTextContent(rawVal as any).trim()
        }
      }

      const title =
        props.title ||
        getTextContent((val.properties?.title || []) as any).trim() ||
        '无题'

      const typeVal = Array.isArray(props.type) ? props.type[0] || '' : props.type || ''
      const statusVal = Array.isArray(props.status) ? props.status[0] || '' : props.status || ''
      const lowerType = typeVal.toLowerCase()

      if (lowerType === 'config' && !configPageId) {
        configPageId = pid.replace(/-/g, '')
        continue
      }

      const isPublished =
        !statusVal ||
        ['published', '已发布', '发布'].includes(statusVal.toLowerCase())

      if (!isPublished) continue

      const cleanId = pid.replace(/-/g, '')
      const rawSlug = (props.slug || '').trim()
      const isExternal = /^https?:\/\//i.test(rawSlug)
      const normSlug = isExternal ? rawSlug.toLowerCase() : normalizeSlug(rawSlug)

      // Separate Menu (nav pointers like /links, /about) vs Page (actual content pages like links, about)
      if (['menu', 'submenu', '菜单'].includes(lowerType)) {
        menuItems.push({
          id: cleanId,
          slug: isExternal ? cleanId : normSlug || cleanId,
          normSlug,
          title,
          type: typeVal || 'Menu',
          externalUrl: isExternal ? rawSlug : undefined
        })
        continue
      }

      if (['page', '单页'].includes(lowerType)) {
        if (!isExternal && WORKS_PAGE_SLUGS.has(normSlug) && !worksPageId) {
          worksPageId = cleanId
        }
        if (!isExternal && RADAR_PAGE_SLUGS.has(normSlug) && !radarPageId) {
          radarPageId = cleanId
        }
        pageItems.push({
          id: cleanId,
          slug: isExternal ? cleanId : normSlug || cleanId,
          normSlug,
          title,
          type: typeVal || 'Page',
          externalUrl: isExternal ? rawSlug : undefined
        })
        continue
      }

      if (WORK_TYPE_NAMES.has(lowerType)) {
        const categoryVal = Array.isArray(props.category)
          ? props.category[0] || '开源作品'
          : props.category || '开源作品'
        const tagsVal: string[] = Array.isArray(props.tags)
          ? props.tags
          : typeof props.tags === 'string' && props.tags
            ? props.tags.split(/[,，]/).map((s) => s.trim()).filter(Boolean)
            : []
        const rawRepo =
          props.github ||
          props.repo ||
          props.repository ||
          props.github_url ||
          props['仓库'] ||
          props['源码'] ||
          props.url ||
          (isExternal && /github\.com/i.test(rawSlug) ? rawSlug : '')
        const githubUrl = normalizeGithubUrl(String(rawRepo || ''))
        const rawDemo =
          props.demo ||
          props.website ||
          props.homepage ||
          props.preview ||
          props.doc ||
          props.docs ||
          props['演示'] ||
          props['官网'] ||
          props['链接'] ||
          (isExternal && !/github\.com/i.test(rawSlug) ? rawSlug : '')
        const demoUrl = /^https?:\/\//i.test(String(rawDemo || '').trim())
          ? String(rawDemo).trim()
          : ''
        const stageVal =
          (Array.isArray(props.stage) ? props.stage[0] : props.stage) ||
          (Array.isArray(props.badge) ? props.badge[0] : props.badge) ||
          (Array.isArray(props['进度']) ? props['进度'][0] : props['进度']) ||
          (Array.isArray(props['状态标签']) ? props['状态标签'][0] : props['状态标签']) ||
          ''
        const featured = parseBoolFlag(
          props.featured ?? props.pin ?? props.highlight ?? props['精选'] ?? props['置顶']
        )
        const order = parseOrderNumber(
          props.order ?? props.sort ?? props.rank ?? props['排序'],
          999
        )
        const cleanSlug = rawSlug.replace(/^\/+/, '').trim()
        const slug = cleanSlug && !cleanSlug.startsWith('http') ? cleanSlug : cleanId
        const dateStr = props.date || formatDateYMD(val.created_time || Date.now())
        const hasDetailPage = Array.isArray(val.content) && val.content.length > 0

        works.push({
          id: cleanId,
          slug,
          title,
          summary: props.summary || props.description || props['简介'] || '',
          category: categoryVal,
          tags: tagsVal,
          cover: mapNotionImageUrl(val.format?.page_cover, pid) || String(props.cover || props['封面'] || '').trim(),
          githubUrl,
          demoUrl,
          status: String(stageVal || '活跃维护').trim(),
          featured,
          order,
          date: dateStr,
          hasDetailPage,
          source: 'notion-db'
        })
        continue
      }

      const isExternalType = ['external', 'link', 'wechat', '外链', '公众号'].includes(lowerType)
      const isPost = !typeVal || ['post', '文章'].includes(lowerType) || isExternalType
      if (!isPost) continue

      const categoryVal = Array.isArray(props.category)
        ? props.category[0] || '随笔'
        : props.category || '随笔'

      const tagsVal: string[] = Array.isArray(props.tags)
        ? props.tags
        : typeof props.tags === 'string' && props.tags
          ? props.tags.split(',').map((s) => s.trim()).filter(Boolean)
          : []

      const dateStr = props.date || ''
      const timestamp = dateStr
        ? new Date(dateStr).getTime()
        : val.created_time || Date.now()

      const cleanSlug = rawSlug.replace(/^\/+/, '').trim()
      const slug = cleanSlug && !cleanSlug.startsWith('http') ? cleanSlug : cleanId

      const rawWechatUrl =
        props.wechat_url ||
        props.wechat ||
        props['公众号链接'] ||
        props['原文链接'] ||
        props.source_url ||
        ''
      const rawWechatReads =
        props.wechat_reads ||
        props.reads ||
        props.views ||
        props['公众号阅读'] ||
        props['阅读数'] ||
        ''
      const parsedReads = parseInt(String(rawWechatReads).replace(/[^0-9]/g, ''), 10)
      const rawOrigin =
        (Array.isArray(props.origin) ? props.origin[0] : props.origin) ||
        (Array.isArray(props['首发']) ? props['首发'][0] : props['首发']) ||
        (rawWechatUrl || isExternal ? '公众号' : '')

      const externalFlagVal = String(
        props.external_only || props.jump_external || props['仅外链'] || props['跳转原文'] || ''
      ).toLowerCase()
      const isExternalFlag = ['yes', 'true', '是', '1'].includes(externalFlagVal)
      const externalUrl =
        isExternal
          ? rawSlug
          : isExternalType || isExternalFlag
            ? rawWechatUrl || undefined
            : undefined

      posts.push({
        id: cleanId,
        slug,
        title,
        summary: props.summary || '',
        category: categoryVal,
        tags: tagsVal,
        date: dateStr || formatDateYMD(timestamp),
        timestamp: Number.isNaN(timestamp) ? Date.now() : timestamp,
        cover: mapNotionImageUrl(val.format?.page_cover, pid),
        type: typeVal || 'Post',
        status: statusVal || 'Published',
        wechatUrl: rawWechatUrl || (externalUrl && externalUrl.includes('mp.weixin.qq.com') ? externalUrl : undefined),
        wechatReads: Number.isFinite(parsedReads) && parsedReads > 0 ? parsedReads : undefined,
        originPlatform: rawOrigin || undefined,
        externalUrl
      })
    }

    // Read Notion CONFIG table if present
    const rawCfg = configPageId ? await fetchNotionConfigMap(notion, configPageId) : {}
    const greetingRaw = rawCfg.GREETING_WORDS || ''
    const greetingWords = greetingRaw
      ? greetingRaw
          .split(/[,，]/)
          .map((s) => s.trim())
          .filter(Boolean)
      : DEFAULT_SITE_CONFIG.greetingWords

    const githubLink = rawCfg.CONTACT_GITHUB || DEFAULT_SITE_CONFIG.github
    const githubMatch = githubLink.match(/github\.com\/([^/?#]+)/i)
    const githubUsername =
      rawCfg.GITHUB_USERNAME ||
      (githubMatch ? githubMatch[1] : '') ||
      process.env.GITHUB_USERNAME ||
      ''

    const rawTwitter = rawCfg.CONTACT_TWITTER || rawCfg.X_URL || rawCfg.X_HANDLE || process.env.X_USERNAME || ''
    const xMatch = rawTwitter.match(/(?:twitter\.com|x\.com)\/([^/?#]+)/i)
    const xHandle = xMatch
      ? xMatch[1]
      : rawTwitter.startsWith('http')
        ? ''
        : rawTwitter.replace(/^@/, '')
    const xUrl = rawTwitter.startsWith('http')
      ? rawTwitter
      : xHandle
        ? `https://x.com/${xHandle}`
        : ''

    const config: SiteConfig = {
      title: rawCfg.TITLE || DEFAULT_SITE_CONFIG.title,
      bio: rawCfg.BIO || DEFAULT_SITE_CONFIG.bio,
      description: rawCfg.DESCRIPTION || DEFAULT_SITE_CONFIG.description,
      keywords: rawCfg.KEYWORDS || DEFAULT_SITE_CONFIG.keywords,
      greetingWords,
      link: rawCfg.LINK || DEFAULT_SITE_CONFIG.link,
      since: rawCfg.SINCE || DEFAULT_SITE_CONFIG.since,
      github: githubLink,
      avatar: rawCfg.AVATAR || '',
      favicon: rawCfg.BLOG_FAVICON || '',
      customMenu: rawCfg.CUSTOM_MENU ? rawCfg.CUSTOM_MENU.toLowerCase() !== 'false' : true,
      social: {
        githubUsername,
        xHandle,
        xUrl,
        xFollowers: rawCfg.X_FOLLOWERS || process.env.X_FOLLOWERS || '',
        xFollowing: rawCfg.X_FOLLOWING || process.env.X_FOLLOWING || '',
        xRecentPost: rawCfg.X_RECENT_POST || '',
        wechatName: rawCfg.WECHAT_NAME || process.env.WECHAT_NAME || '',
        wechatFans: rawCfg.WECHAT_FANS || process.env.WECHAT_FANS || '',
        wechatDesc: rawCfg.WECHAT_DESC || process.env.WECHAT_DESC || '',
        wechatQr: rawCfg.WECHAT_QR || process.env.WECHAT_QR || '',
        wechatTotalReads:
          parseInt(String(rawCfg.WECHAT_TOTAL_READS || process.env.WECHAT_TOTAL_READS || '0').replace(/[^0-9]/g, ''), 10) || 0,
        sitePvBase:
          parseInt(String(rawCfg.SITE_PV_BASE || process.env.SITE_PV_BASE || '0').replace(/[^0-9]/g, ''), 10) || 0
      },
      analytics: {
        baiduId:
          rawCfg.ANALYTICS_BAIDU_ID ||
          rawCfg.NEXT_PUBLIC_ANALYTICS_BAIDU_ID ||
          process.env.ANALYTICS_BAIDU_ID ||
          process.env.NEXT_PUBLIC_ANALYTICS_BAIDU_ID ||
          '',
        googleId:
          rawCfg.ANALYTICS_GOOGLE_ID ||
          rawCfg.NEXT_PUBLIC_ANALYTICS_GOOGLE_ID ||
          process.env.ANALYTICS_GOOGLE_ID ||
          process.env.NEXT_PUBLIC_ANALYTICS_GOOGLE_ID ||
          '',
        clarityId:
          rawCfg.CLARITY_ID ||
          rawCfg.NEXT_PUBLIC_CLARITY_ID ||
          process.env.CLARITY_ID ||
          process.env.NEXT_PUBLIC_CLARITY_ID ||
          '',
        umamiId:
          rawCfg.UMAMI_ID ||
          rawCfg.NEXT_PUBLIC_UMAMI_ID ||
          process.env.UMAMI_ID ||
          process.env.NEXT_PUBLIC_UMAMI_ID ||
          '',
        umamiHost:
          rawCfg.UMAMI_HOST ||
          rawCfg.NEXT_PUBLIC_UMAMI_HOST ||
          process.env.UMAMI_HOST ||
          process.env.NEXT_PUBLIC_UMAMI_HOST ||
          '',
        cfBeaconToken:
          rawCfg.CF_BEACON_TOKEN ||
          rawCfg.ANALYTICS_CF_TOKEN ||
          rawCfg.NEXT_PUBLIC_CF_BEACON_TOKEN ||
          process.env.CF_BEACON_TOKEN ||
          process.env.ANALYTICS_CF_TOKEN ||
          process.env.NEXT_PUBLIC_CF_BEACON_TOKEN ||
          ''
      },
      comments: {
        twikooEnvId: rawCfg.COMMENT_TWIKOO_ENV_ID || rawCfg.NEXT_PUBLIC_COMMENT_ENV_ID || process.env.NEXT_PUBLIC_COMMENT_ENV_ID || '',
        twikooCdnUrl: rawCfg.COMMENT_TWIKOO_CDN_URL || rawCfg.NEXT_PUBLIC_COMMENT_TWIKOO_CDN_URL || process.env.NEXT_PUBLIC_COMMENT_TWIKOO_CDN_URL || '',
        giscusRepo: rawCfg.COMMENT_GISCUS_REPO || rawCfg.NEXT_PUBLIC_COMMENT_GISCUS_REPO || process.env.COMMENT_GISCUS_REPO || process.env.NEXT_PUBLIC_COMMENT_GISCUS_REPO || '',
        giscusRepoId: rawCfg.COMMENT_GISCUS_REPO_ID || rawCfg.NEXT_PUBLIC_COMMENT_GISCUS_REPO_ID || process.env.COMMENT_GISCUS_REPO_ID || process.env.NEXT_PUBLIC_COMMENT_GISCUS_REPO_ID || '',
        giscusCategory: rawCfg.COMMENT_GISCUS_CATEGORY || rawCfg.NEXT_PUBLIC_COMMENT_GISCUS_CATEGORY || process.env.COMMENT_GISCUS_CATEGORY || process.env.NEXT_PUBLIC_COMMENT_GISCUS_CATEGORY || '',
        giscusCategoryId: rawCfg.COMMENT_GISCUS_CATEGORY_ID || rawCfg.NEXT_PUBLIC_COMMENT_GISCUS_CATEGORY_ID || process.env.COMMENT_GISCUS_CATEGORY_ID || process.env.NEXT_PUBLIC_COMMENT_GISCUS_CATEGORY_ID || '',
        giscusMapping: rawCfg.COMMENT_GISCUS_MAPPING || rawCfg.NEXT_PUBLIC_COMMENT_GISCUS_MAPPING || process.env.COMMENT_GISCUS_MAPPING || process.env.NEXT_PUBLIC_COMMENT_GISCUS_MAPPING || 'pathname',
        giscusLang: rawCfg.COMMENT_GISCUS_LANG || rawCfg.NEXT_PUBLIC_COMMENT_GISCUS_LANG || process.env.COMMENT_GISCUS_LANG || process.env.NEXT_PUBLIC_COMMENT_GISCUS_LANG || 'zh-CN',
        giscusHost: rawCfg.COMMENT_GISCUS_HOST || rawCfg.NEXT_PUBLIC_COMMENT_GISCUS_HOST || process.env.COMMENT_GISCUS_HOST || process.env.NEXT_PUBLIC_COMMENT_GISCUS_HOST || '',
        walineServerUrl: rawCfg.COMMENT_WALINE_SERVER_URL || rawCfg.NEXT_PUBLIC_WALINE_SERVER_URL || process.env.NEXT_PUBLIC_WALINE_SERVER_URL || '',
        utterancesRepo: rawCfg.COMMENT_UTTERANCES_REPO || rawCfg.COMMENT_UTTERRANCES_REPO || rawCfg.NEXT_PUBLIC_COMMENT_UTTERANCES_REPO || rawCfg.NEXT_PUBLIC_COMMENT_UTTERRANCES_REPO || process.env.COMMENT_UTTERANCES_REPO || process.env.NEXT_PUBLIC_COMMENT_UTTERANCES_REPO || process.env.NEXT_PUBLIC_COMMENT_UTTERRANCES_REPO || '',
        artalkServer: rawCfg.COMMENT_ARTALK_SERVER || rawCfg.NEXT_PUBLIC_COMMENT_ARTALK_SERVER || process.env.NEXT_PUBLIC_COMMENT_ARTALK_SERVER || '',
        artalkJs: rawCfg.COMMENT_ARTALK_JS || rawCfg.NEXT_PUBLIC_COMMENT_ARTALK_JS || process.env.NEXT_PUBLIC_COMMENT_ARTALK_JS || '',
        artalkCss: rawCfg.COMMENT_ARTALK_CSS || rawCfg.NEXT_PUBLIC_COMMENT_ARTALK_CSS || process.env.NEXT_PUBLIC_COMMENT_ARTALK_CSS || '',
        cusdisAppId: rawCfg.COMMENT_CUSDIS_APP_ID || rawCfg.NEXT_PUBLIC_COMMENT_CUSDIS_APP_ID || process.env.NEXT_PUBLIC_COMMENT_CUSDIS_APP_ID || '',
        cusdisHost: rawCfg.COMMENT_CUSDIS_HOST || rawCfg.NEXT_PUBLIC_COMMENT_CUSDIS_HOST || process.env.NEXT_PUBLIC_COMMENT_CUSDIS_HOST || '',
        gitalkRepo: rawCfg.COMMENT_GITALK_REPO || rawCfg.NEXT_PUBLIC_COMMENT_GITALK_REPO || process.env.NEXT_PUBLIC_COMMENT_GITALK_REPO || '',
        gitalkOwner: rawCfg.COMMENT_GITALK_OWNER || rawCfg.NEXT_PUBLIC_COMMENT_GITALK_OWNER || process.env.NEXT_PUBLIC_COMMENT_GITALK_OWNER || '',
        gitalkAdmin: rawCfg.COMMENT_GITALK_ADMIN || rawCfg.NEXT_PUBLIC_COMMENT_GITALK_ADMIN || process.env.NEXT_PUBLIC_COMMENT_GITALK_ADMIN || '',
        gitalkClientId: rawCfg.COMMENT_GITALK_CLIENT_ID || rawCfg.NEXT_PUBLIC_COMMENT_GITALK_CLIENT_ID || process.env.NEXT_PUBLIC_COMMENT_GITALK_CLIENT_ID || '',
        gitalkClientSecret: rawCfg.COMMENT_GITALK_CLIENT_SECRET || rawCfg.NEXT_PUBLIC_COMMENT_GITALK_CLIENT_SECRET || process.env.NEXT_PUBLIC_COMMENT_GITALK_CLIENT_SECRET || '',
        valineAppId: rawCfg.COMMENT_VALINE_APP_ID || rawCfg.NEXT_PUBLIC_VALINE_ID || process.env.NEXT_PUBLIC_VALINE_ID || '',
        valineAppKey: rawCfg.COMMENT_VALINE_APP_KEY || rawCfg.NEXT_PUBLIC_VALINE_KEY || process.env.NEXT_PUBLIC_VALINE_KEY || '',
        valineServerUrls: rawCfg.COMMENT_VALINE_SERVER_URLS || rawCfg.NEXT_PUBLIC_VALINE_SERVER_URLS || process.env.NEXT_PUBLIC_VALINE_SERVER_URLS || '',
        valinePlaceholder: rawCfg.COMMENT_VALINE_PLACEHOLDER || process.env.NEXT_PUBLIC_COMMENT_VALINE_PLACEHOLDER || '抢个沙发吧~',
        loadedNotionConfigKeys: Object.keys(rawCfg)
      }
    }

    // Deduplicate Menu + Page by normalized slug:
    // Use Menu title for display if present, and bind `id` to the matching Page block so clicking opens real content!
    const pageBySlug = new Map<string, (typeof pageItems)[number]>()
    for (const pg of pageItems) {
      if (pg.normSlug) pageBySlug.set(pg.normSlug, pg)
    }

    const navMap = new Map<string, NavPage>()
    const githubNorm = config.github.replace(/\/+$/, '').toLowerCase()

    const registerNav = (
      item: (typeof menuItems)[number],
      targetPage?: (typeof pageItems)[number]
    ) => {
      if (!item.externalUrl && (BUILTIN_MENU_SLUGS.has(item.normSlug) || BUILTIN_MENU_TITLES.has(item.title.trim().toLowerCase()))) {
        return
      }
      // Skip duplicate Github button if it points to the exact same GitHub URL already shown on right
      if (item.externalUrl && item.externalUrl.replace(/\/+$/, '').toLowerCase() === githubNorm) {
        return
      }
      const key = item.normSlug || item.id
      if (navMap.has(key)) return
      navMap.set(key, {
        id: targetPage?.id || item.id,
        slug: targetPage?.slug || item.slug,
        title: item.title,
        type: targetPage?.type || item.type,
        externalUrl: item.externalUrl || targetPage?.externalUrl
      })
    }

    for (const m of menuItems) {
      registerNav(m, pageBySlug.get(m.normSlug))
    }
    for (const pg of pageItems) {
      registerNav(pg, pg)
    }

    const pages = Array.from(navMap.values())

    posts.sort((a, b) => b.timestamp - a.timestamp)
    works.sort((a, b) => {
      if (a.featured !== b.featured) return a.featured ? -1 : 1
      if (a.order !== b.order) return a.order - b.order
      return (b.date || '').localeCompare(a.date || '')
    })

    const catMap = new Map<string, number>()
    const tagMap = new Map<string, number>()
    for (const p of posts) {
      if (p.category) catMap.set(p.category, (catMap.get(p.category) || 0) + 1)
      for (const t of p.tags) {
        tagMap.set(t, (tagMap.get(t) || 0) + 1)
      }
    }

    const categories = Array.from(catMap.entries())
      .map(([name, count]) => ({ name, count }))
      .sort((a, b) => b.count - a.count)

    const tags = Array.from(tagMap.entries())
      .map(([name, count]) => ({ name, count }))
      .sort((a, b) => b.count - a.count)

    return {
      posts,
      pages,
      works,
      worksPageId,
      radarPageId,
      categories,
      tags,
      config,
      totalCount: posts.length,
      fetchedAt: new Date().toISOString(),
      sourceId: rawPageId
    }
  } catch (err: any) {
    console.error('[notion] Failed to fetch site data:', err)
    return {
      posts: [],
      pages: [],
      works: [],
      categories: [],
      tags: [],
      config: DEFAULT_SITE_CONFIG,
      totalCount: 0,
      fetchedAt: new Date().toISOString(),
      sourceId: rawPageId,
      error: err?.message || 'Unable to connect to Notion database'
    }
  }
}

function normalizeRecordMap(recordMap: ExtendedRecordMap): ExtendedRecordMap {
  const flattenMap = (map: Record<string, any> | undefined) => {
    if (!map) return
    for (const [k, entry] of Object.entries(map)) {
      if (entry?.value && typeof entry.value === 'object' && 'value' in entry.value && entry.value.value) {
        map[k] = {
          role: entry.role || entry.value.role || 'reader',
          value: entry.value.value
        }
      }
    }
  }

  flattenMap(recordMap.block as any)
  flattenMap(recordMap.collection as any)
  flattenMap(recordMap.collection_view as any)

  const cq = (recordMap as any).collection_query
  if (cq && typeof cq === 'object') {
    for (const views of Object.values(cq) as any[]) {
      if (!views || typeof views !== 'object') continue
      for (const viewData of Object.values(views) as any[]) {
        if (viewData && !viewData.collection_group_results && viewData.reducerResults?.collection_group_results) {
          viewData.collection_group_results = viewData.reducerResults.collection_group_results
        }
      }
    }
  }

  return recordMap
}

export async function getPostRecordMap(
  idOrSlug: string,
  prefetchedSiteData?: SiteData
): Promise<{
  recordMap: ExtendedRecordMap | null
  post: BlogPost | null
  error?: string
}> {
  const cacheKey = decodeURIComponent(idOrSlug).trim().toLowerCase()
  const now = Date.now()
  const cached = postRecordCache.get(cacheKey)
  if (cached && cached.expiresAt > now) {
    return cached.result
  }
  const pending = postRecordInFlight.get(cacheKey)
  if (pending) {
    return pending
  }

  const task = fetchPostRecordMapUncached(idOrSlug, prefetchedSiteData)
    .then((result) => {
      if (result.recordMap && !result.error) {
        postRecordCache.set(cacheKey, { result, expiresAt: Date.now() + POST_CACHE_TTL_MS })
      }
      return result
    })
    .finally(() => {
      postRecordInFlight.delete(cacheKey)
    })

  postRecordInFlight.set(cacheKey, task)
  return task
}

async function fetchPostRecordMapUncached(
  idOrSlug: string,
  prefetchedSiteData?: SiteData
): Promise<{
  recordMap: ExtendedRecordMap | null
  post: BlogPost | null
  error?: string
}> {
  const siteData = prefetchedSiteData || (await getSiteData())
  const cleanParam = idOrSlug.replace(/-/g, '')
  const normParam = normalizeSlug(decodeURIComponent(idOrSlug))

  const matchedPost = siteData.posts.find(
    (p) =>
      p.id === cleanParam ||
      p.slug === idOrSlug ||
      normalizeSlug(p.slug) === normParam
  )
  const matchedPage = !matchedPost
    ? siteData.pages.find(
        (pg) =>
          pg.id === cleanParam ||
          pg.slug === idOrSlug ||
          normalizeSlug(pg.slug) === normParam
      )
    : undefined

  const matchedWork =
    !matchedPost && !matchedPage
      ? siteData.works.find(
          (w) =>
            w.id === cleanParam ||
            w.slug === idOrSlug ||
            normalizeSlug(w.slug) === normParam
        )
      : undefined

  const matched: BlogPost | null =
    matchedPost ||
    (matchedPage
      ? {
          id: matchedPage.id,
          slug: matchedPage.slug,
          title: matchedPage.title,
          summary: '',
          category: '页面',
          tags: [],
          date: '',
          timestamp: Date.now(),
          cover: '',
          type: matchedPage.type,
          status: 'Published'
        }
      : matchedWork
        ? {
            id: matchedWork.id,
            slug: matchedWork.slug,
            title: matchedWork.title,
            summary: matchedWork.summary,
            category: matchedWork.category || '开源作品',
            tags: matchedWork.tags,
            date: matchedWork.date,
            timestamp: Date.now(),
            cover: matchedWork.cover,
            type: 'Project',
            status: 'Published'
          }
        : null)

  const targetId = matched?.id || idOrSlug
  const notion = getNotionClient()

  try {
    const rawRecordMap = await getPageResilient(idToUuid(targetId))
    const recordMap = normalizeRecordMap(rawRecordMap)
    return {
      recordMap,
      post: matched || {
        id: targetId.replace(/-/g, ''),
        slug: targetId,
        title: '文章详情',
        summary: '',
        category: '随笔',
        tags: [],
        date: '',
        timestamp: Date.now(),
        cover: '',
        type: 'Post',
        status: 'Published'
      }
    }
  } catch (err: any) {
    console.error('[notion] Failed to fetch post recordMap:', err)
    return {
      recordMap: null,
      post: matched || null,
      error: err?.message || 'Failed to load article'
    }
  }
}

/**
 * Finds the child inline database inside a Notion page without mistakenly picking
 * the page's own parent database (e.g. the main blog database returned alongside row pages).
 */
function findInlineCollection(
  blockMap: Record<string, any>,
  collectionMap: Record<string, any>,
  collectionQuery: Record<string, any>,
  rootPageId: string
): { colId?: string; viewIds: string[] } {
  const getBlockColId = (b: any): string | undefined =>
    b?.collection_id || b?.format?.collection_pointer?.id

  const rootBlock = unwrapValue<any>(findById(blockMap, rootPageId))
  const parentColIdNorm = rootBlock?.parent_id ? String(rootBlock.parent_id).replace(/-/g, '') : ''
  const isParentCol = (cid: string | undefined) =>
    Boolean(cid && parentColIdNorm && cid.replace(/-/g, '') === parentColIdNorm)

  const rootCid = getBlockColId(rootBlock)
  if ((rootBlock?.type === 'collection_view' || rootBlock?.type === 'collection_view_page') && rootCid) {
    return { colId: rootCid, viewIds: rootBlock.view_ids || [] }
  }

  const contentIds: string[] = Array.isArray(rootBlock?.content) ? rootBlock.content : []
  for (const childId of contentIds) {
    const b = unwrapValue<any>(findById(blockMap, childId))
    const cid = getBlockColId(b)
    if ((b?.type === 'collection_view' || b?.type === 'collection_view_page') && cid && !isParentCol(cid)) {
      return { colId: cid, viewIds: b.view_ids || [] }
    }
  }

  for (const entry of Object.values(blockMap)) {
    const b = unwrapValue<any>(entry)
    const cid = getBlockColId(b)
    if ((b?.type === 'collection_view' || b?.type === 'collection_view_page') && cid && !isParentCol(cid)) {
      return { colId: cid, viewIds: b.view_ids || [] }
    }
  }

  const queryKey = Object.keys(collectionQuery || {}).find((cid) => !isParentCol(cid))
  if (queryKey) return { colId: queryKey, viewIds: [] }

  const mapKey = Object.keys(collectionMap || {}).find((cid) => !isParentCol(cid))
  if (mapKey) return { colId: mapKey, viewIds: [] }

  return { colId: undefined, viewIds: [] }
}

/**
 * Mode B loader: reads structured works from a standalone Notion Page (slug = works / projects / portfolio)
 * supporting either an inline Database (collection_view) or a Simple Table inside that page.
 */
export async function getWorksFromNotionPage(pageId: string): Promise<WorkItem[]> {
  if (!pageId) return []
  try {
    const rawRecordMap = await getPageResilient(idToUuid(pageId))
    const recordMap = normalizeRecordMap(rawRecordMap)
    const blockMap = (recordMap.block || {}) as Record<string, any>
    const collectionMap = (recordMap.collection || {}) as Record<string, any>
    const collectionViewMap = (recordMap.collection_view || {}) as Record<string, any>
    const collectionQuery = (recordMap as any).collection_query || {}

    const works: WorkItem[] = []

    // 1) Try inline Notion Database (collection_view) inside the works page
    const { colId, viewIds } = findInlineCollection(blockMap, collectionMap, collectionQuery, pageId)

    if (colId) {
      const colEntry = unwrapValue<any>(findById(collectionMap, colId))
      const schema: Record<string, { name: string; type: string }> = colEntry?.schema || {}
      const rowIdSet = new Set<string>(
        extractAllPageIds(collectionQuery, colId, collectionViewMap, viewIds)
      )
      const normColId = colId.replace(/-/g, '')
      for (const [bid, entry] of Object.entries(blockMap)) {
        const b = unwrapValue<any>(entry)
        if (b?.type === 'page' && b?.parent_id && String(b.parent_id).replace(/-/g, '') === normColId) {
          rowIdSet.add(bid)
        }
      }

      for (const rid of Array.from(rowIdSet)) {
        const row = unwrapValue<any>(findById(blockMap, rid))
        if (!row || row.type !== 'page') continue

        const props: Record<string, any> = {}
        for (const [k, rawVal] of Object.entries(row.properties || {})) {
          const s = schema[k]
          if (!s) continue
          const name = s.name.toLowerCase().trim()
          if (s.type === 'date') {
            props[name] = getDateValue(rawVal as any)?.start_date || ''
          } else if (s.type === 'select' || s.type === 'multi_select') {
            const txt = getTextContent(rawVal as any)
            props[name] = txt ? txt.split(/[,，]/).map((v) => v.trim()).filter(Boolean) : []
          } else {
            props[name] = getTextContent(rawVal as any).trim()
          }
        }

        const title =
          props.title ||
          props.name ||
          props['名称'] ||
          props['项目'] ||
          props['作品'] ||
          getTextContent((row.properties?.title || []) as any).trim()
        if (!title) continue

        const statusRaw = Array.isArray(props.status) ? props.status[0] || '' : props.status || ''
        if (['draft', '草稿', 'hidden', '隐藏'].includes(String(statusRaw).toLowerCase())) {
          continue
        }

        const cleanId = rid.replace(/-/g, '')
        const categoryVal =
          (Array.isArray(props.category) ? props.category[0] : props.category) ||
          (Array.isArray(props['分类']) ? props['分类'][0] : props['分类']) ||
          '开源作品'
        const rawTags = props.tags ?? props.tech ?? props.stack ?? props['技术栈'] ?? props['标签'] ?? []
        const tagsVal: string[] = Array.isArray(rawTags)
          ? rawTags
          : typeof rawTags === 'string' && rawTags
            ? rawTags.split(/[,，/]/).map((s) => s.trim()).filter(Boolean)
            : []
        const githubUrl = normalizeGithubUrl(
          String(
            props.github ||
              props.repo ||
              props.repository ||
              props.url ||
              props['仓库'] ||
              props['源码'] ||
              ''
          )
        )
        const rawDemo =
          props.demo ||
          props.website ||
          props.homepage ||
          props.preview ||
          props.docs ||
          props['演示'] ||
          props['官网'] ||
          props['链接'] ||
          ''
        const demoUrl = /^https?:\/\//i.test(String(rawDemo).trim()) ? String(rawDemo).trim() : ''
        const stageVal =
          (Array.isArray(props.stage) ? props.stage[0] : props.stage) ||
          (Array.isArray(props.badge) ? props.badge[0] : props.badge) ||
          (Array.isArray(props['状态']) ? props['状态'][0] : props['状态']) ||
          (Array.isArray(props['进度']) ? props['进度'][0] : props['进度']) ||
          '活跃维护'

        works.push({
          id: cleanId,
          slug: cleanId,
          title,
          summary: String(props.summary || props.description || props['简介'] || props['描述'] || ''),
          category: String(categoryVal || '开源作品'),
          tags: tagsVal,
          cover: mapNotionImageUrl(row.format?.page_cover, rid) || String(props.cover || props['封面'] || '').trim(),
          githubUrl,
          demoUrl,
          status: String(stageVal).trim(),
          featured: parseBoolFlag(props.featured ?? props.pin ?? props['精选'] ?? props['置顶']),
          order: parseOrderNumber(props.order ?? props.sort ?? props['排序'], 999),
          date: String(props.date || formatDateYMD(row.created_time || Date.now())),
          hasDetailPage: Array.isArray(row.content) && row.content.length > 0,
          source: 'notion-page'
        })
      }
    }

    // 2) Fallback: parse Simple Table inside the works page (e.g. 名称 | 简介 | 分类 | 技术栈 | GitHub | 演示 | 状态 | 精选)
    if (works.length === 0) {
      for (const entry of Object.values(blockMap)) {
        const b = unwrapValue<any>(entry)
        if (!b || b.type !== 'table' || !Array.isArray(b.content) || b.content.length < 2) {
          continue
        }
        const colOrder: string[] = b.format?.table_block_column_order || []
        const getCells = (rowId: string): string[] => {
          const rb = unwrapValue<any>(blockMap[rowId])
          if (!rb?.properties) return []
          const keys = colOrder.length > 0 ? colOrder : Object.keys(rb.properties)
          return keys.map((k) => getTextContent(rb.properties[k] || []).trim())
        }
        const headers = getCells(b.content[0])
        const titleIdx = headers.findIndex((h) => /名称|项目|作品|标题|name|title|project/i.test(h))
        if (titleIdx === -1) continue

        const summaryIdx = headers.findIndex((h) => /简介|描述|说明|summary|desc/i.test(h))
        const catIdx = headers.findIndex((h) => /分类|领域|类型|category|type/i.test(h))
        const tagsIdx = headers.findIndex((h) => /技术|标签|栈|tag|tech|stack/i.test(h))
        const githubIdx = headers.findIndex((h) => /github|仓库|源码|repo/i.test(h))
        const demoIdx = headers.findIndex((h) => /演示|官网|体验|文档|demo|site|url|link/i.test(h))
        const statusIdx = headers.findIndex((h) => /状态|进度|stage|status|badge/i.test(h))
        const featuredIdx = headers.findIndex((h) => /精选|置顶|推荐|featured|pin/i.test(h))
        const coverIdx = headers.findIndex((h) => /封面|图片|预览图|cover|image/i.test(h))

        for (let i = 1; i < b.content.length; i++) {
          const rowId = b.content[i]
          const cells = getCells(rowId)
          const title = cells[titleIdx] || ''
          if (!title) continue
          const rawTags = tagsIdx >= 0 ? cells[tagsIdx] || '' : ''
          const rawGithub = githubIdx >= 0 ? cells[githubIdx] || '' : ''
          const rawDemo = demoIdx >= 0 ? cells[demoIdx] || '' : ''
          const rawCover = coverIdx >= 0 ? cells[coverIdx] || '' : ''

          works.push({
            id: rowId.replace(/-/g, ''),
            slug: rowId.replace(/-/g, ''),
            title,
            summary: summaryIdx >= 0 ? cells[summaryIdx] || '' : '',
            category: (catIdx >= 0 ? cells[catIdx] : '') || '开源作品',
            tags: rawTags ? rawTags.split(/[,，/]/).map((s) => s.trim()).filter(Boolean) : [],
            cover: /^https?:\/\//i.test(rawCover) ? rawCover : '',
            githubUrl: normalizeGithubUrl(rawGithub),
            demoUrl: /^https?:\/\//i.test(rawDemo) ? rawDemo : '',
            status: (statusIdx >= 0 ? cells[statusIdx] : '') || '活跃维护',
            featured: featuredIdx >= 0 ? parseBoolFlag(cells[featuredIdx]) : false,
            order: i,
            date: '',
            hasDetailPage: false,
            source: 'notion-page'
          })
        }
        if (works.length > 0) break
      }
    }

    works.sort((a, b) => {
      if (a.featured !== b.featured) return a.featured ? -1 : 1
      if (a.order !== b.order) return a.order - b.order
      return (b.date || '').localeCompare(a.date || '')
    })

    return works
  } catch (err) {
    console.warn('[notion] Failed to read standalone works page:', err)
    return []
  }
}

const RADAR_CACHE_TTL_MS = 60 * 1000
const radarSignalsCache = new Map<
  string,
  { data: { signals: RadarSignal[]; source: 'notion' | 'empty'; fetchedAt: string }; expiresAt: number }
>()

function normalizeRadarCategory(raw: string): { category: RadarCategory; label: string } {
  const s = raw.trim().toLowerCase()
  if (/论文|paper|arxiv|学术|research/i.test(s)) {
    return { category: 'paper', label: raw.trim() || '论文' }
  }
  if (/热点|事件|漏洞|预警|cve|0day|incident|alert|breaking|安全事件/i.test(s)) {
    return { category: 'incident', label: raw.trim() || '热点事件' }
  }
  if (/x|twitter|推文|文章|帖子|blog|thread|post|深度/i.test(s)) {
    return { category: 'x', label: raw.trim() || 'X文章' }
  }
  return { category: 'other', label: raw.trim() || '情报' }
}

function normalizeRadarPriority(raw: string): { priority: RadarPriority; label: string } {
  const s = raw.trim().toLowerCase()
  if (/高|p0|critical|urgent|top|high|重要|置顶|精选|★/i.test(s)) {
    return { priority: 'high', label: /p0/i.test(s) ? 'P0 · 高优' : '高优' }
  }
  if (/中|p1|medium|mid|关注/i.test(s)) {
    return { priority: 'medium', label: /p1/i.test(s) ? 'P1 · 关注' : '关注' }
  }
  return { priority: 'normal', label: '常规' }
}

/**
 * Reads Grok-bot intelligence signals from a standalone Notion Page (slug = radar / intel / signal
 * or NOTION_RADAR_PAGE_ID env var), supporting both Inline Database and Simple Table.
 */
export async function getRadarSignals(pageId?: string): Promise<{
  signals: RadarSignal[]
  source: 'notion' | 'empty'
  fetchedAt: string
}> {
  const targetRaw = (process.env.NOTION_RADAR_PAGE_ID || pageId || '').trim()
  const fetchedAt = new Date().toISOString()
  if (!targetRaw) {
    return { signals: [], source: 'empty', fetchedAt }
  }

  const cacheKey = targetRaw.replace(/-/g, '')
  const now = Date.now()
  const cached = radarSignalsCache.get(cacheKey)
  if (cached && cached.expiresAt > now) {
    return cached.data
  }

  try {
    const rawRecordMap = await getPageResilient(idToUuid(targetRaw))
    const recordMap = normalizeRecordMap(rawRecordMap)
    const blockMap = (recordMap.block || {}) as Record<string, any>
    const collectionMap = (recordMap.collection || {}) as Record<string, any>
    const collectionViewMap = (recordMap.collection_view || {}) as Record<string, any>
    const collectionQuery = (recordMap as any).collection_query || {}

    const signals: RadarSignal[] = []

    // 1) Parse Inline Database (collection_view) or Database Page
    const { colId, viewIds } = findInlineCollection(blockMap, collectionMap, collectionQuery, targetRaw)

    if (colId) {
      const colEntry = unwrapValue<any>(findById(collectionMap, colId))
      const schema: Record<string, { name: string; type: string }> = colEntry?.schema || {}
      const rowIdSet = new Set<string>(
        extractAllPageIds(collectionQuery, colId, collectionViewMap, viewIds)
      )
      const normColId = colId.replace(/-/g, '')
      for (const [bid, entry] of Object.entries(blockMap)) {
        const b = unwrapValue<any>(entry)
        if (b?.type === 'page' && b?.parent_id && String(b.parent_id).replace(/-/g, '') === normColId) {
          rowIdSet.add(bid)
        }
      }

      for (const rid of Array.from(rowIdSet)) {
        const row = unwrapValue<any>(findById(blockMap, rid))
        if (!row || row.type !== 'page') continue

        const props: Record<string, any> = {}
        for (const [k, rawVal] of Object.entries(row.properties || {})) {
          const s = schema[k]
          if (!s) continue
          const name = s.name.toLowerCase().trim()
          if (s.type === 'date') {
            props[name] = getDateValue(rawVal as any)?.start_date || ''
          } else if (s.type === 'select' || s.type === 'multi_select') {
            const txt = getTextContent(rawVal as any)
            props[name] = txt ? txt.split(/[,，]/).map((v) => v.trim()).filter(Boolean) : []
          } else {
            props[name] = getTextContent(rawVal as any).trim()
          }
        }

        const title =
          props.title ||
          props.name ||
          props['标题'] ||
          props['名称'] ||
          getTextContent((row.properties?.title || []) as any).trim()
        if (!title) continue

        const statusVal =
          (Array.isArray(props.status) ? props.status[0] : props.status) ||
          (Array.isArray(props['状态']) ? props['状态'][0] : props['状态']) ||
          ''
        if (['draft', '草稿', 'hidden', '隐藏', 'archived'].includes(String(statusVal).toLowerCase())) {
          continue
        }

        const typeRaw =
          (Array.isArray(props.type) ? props.type[0] : props.type) ||
          (Array.isArray(props.category) ? props.category[0] : props.category) ||
          (Array.isArray(props['类型']) ? props['类型'][0] : props['类型']) ||
          (Array.isArray(props['分类']) ? props['分类'][0] : props['分类']) ||
          'X文章'
        const { category, label: categoryLabel } = normalizeRadarCategory(String(typeRaw))

        const priorityRaw =
          (Array.isArray(props.priority) ? props.priority[0] : props.priority) ||
          (Array.isArray(props.level) ? props.level[0] : props.level) ||
          (Array.isArray(props['重要度']) ? props['重要度'][0] : props['重要度']) ||
          (Array.isArray(props['优先级']) ? props['优先级'][0] : props['优先级']) ||
          ''
        const { priority, label: priorityLabel } = normalizeRadarPriority(String(priorityRaw))

        const rawTags = props.tags ?? props['标签'] ?? []
        const tags: string[] = Array.isArray(rawTags)
          ? rawTags
          : typeof rawTags === 'string' && rawTags
            ? rawTags.split(/[,，/]/).map((s) => s.trim()).filter(Boolean)
            : []

        const url = String(
          props.url ||
            props.link ||
            props.source_url ||
            props['原文链接'] ||
            props['链接'] ||
            ''
        ).trim()

        const source = String(
          props.source ||
            props.author ||
            props['来源'] ||
            props['作者'] ||
            ''
        ).trim()

        const dateStr = String(props.date || props['日期'] || props['时间'] || '').trim()
        const ts = dateStr ? new Date(dateStr).getTime() : row.created_time || Date.now()

        signals.push({
          id: rid.replace(/-/g, ''),
          title: String(title),
          category,
          categoryLabel,
          summary: String(props.summary || props.abstract || props['摘要'] || props['总结'] || ''),
          comment: String(props.comment || props.note || props.takeaway || props['点评'] || props['简评'] || ''),
          url: /^https?:\/\//i.test(url) ? url : '',
          source,
          tags,
          priority,
          priorityLabel,
          date: dateStr || formatDateYMD(Number.isNaN(ts) ? Date.now() : ts),
          timestamp: Number.isNaN(ts) ? Date.now() : ts
        })
      }
    }

    // 2) Fallback: parse Simple Table inside the radar page
    if (signals.length === 0) {
      for (const entry of Object.values(blockMap)) {
        const b = unwrapValue<any>(entry)
        if (!b || b.type !== 'table' || !Array.isArray(b.content) || b.content.length < 2) {
          continue
        }
        const colOrder: string[] = b.format?.table_block_column_order || []
        const getCells = (rowId: string): string[] => {
          const rb = unwrapValue<any>(blockMap[rowId])
          if (!rb?.properties) return []
          const keys = colOrder.length > 0 ? colOrder : Object.keys(rb.properties)
          return keys.map((k) => getTextContent(rb.properties[k] || []).trim())
        }
        const headers = getCells(b.content[0])
        const titleIdx = headers.findIndex((h) => /标题|名称|事件|title|name/i.test(h))
        if (titleIdx === -1) continue

        const typeIdx = headers.findIndex((h) => /类型|分类|type|category/i.test(h))
        const summaryIdx = headers.findIndex((h) => /摘要|总结|简介|summary|desc/i.test(h))
        const commentIdx = headers.findIndex((h) => /点评|简评|笔记|comment|note/i.test(h))
        const urlIdx = headers.findIndex((h) => /原文|链接|url|link/i.test(h))
        const sourceIdx = headers.findIndex((h) => /来源|作者|source|author/i.test(h))
        const tagsIdx = headers.findIndex((h) => /标签|tag/i.test(h))
        const prioIdx = headers.findIndex((h) => /重要|优先|级别|priority|level/i.test(h))
        const dateIdx = headers.findIndex((h) => /日期|时间|date|time/i.test(h))

        for (let i = 1; i < b.content.length; i++) {
          const rowId = b.content[i]
          const cells = getCells(rowId)
          const title = cells[titleIdx] || ''
          if (!title) continue
          const { category, label: categoryLabel } = normalizeRadarCategory(
            typeIdx >= 0 ? cells[typeIdx] || 'X文章' : 'X文章'
          )
          const { priority, label: priorityLabel } = normalizeRadarPriority(
            prioIdx >= 0 ? cells[prioIdx] || '' : ''
          )
          const rawUrl = urlIdx >= 0 ? cells[urlIdx] || '' : ''
          const rawTags = tagsIdx >= 0 ? cells[tagsIdx] || '' : ''
          const dateStr = dateIdx >= 0 ? cells[dateIdx] || '' : ''
          const ts = dateStr ? new Date(dateStr).getTime() : Date.now() - i * 1000

          signals.push({
            id: rowId.replace(/-/g, ''),
            title,
            category,
            categoryLabel,
            summary: summaryIdx >= 0 ? cells[summaryIdx] || '' : '',
            comment: commentIdx >= 0 ? cells[commentIdx] || '' : '',
            url: /^https?:\/\//i.test(rawUrl) ? rawUrl : '',
            source: sourceIdx >= 0 ? cells[sourceIdx] || '' : '',
            tags: rawTags ? rawTags.split(/[,，/]/).map((s) => s.trim()).filter(Boolean) : [],
            priority,
            priorityLabel,
            date: dateStr || formatDateYMD(Number.isNaN(ts) ? Date.now() : ts),
            timestamp: Number.isNaN(ts) ? Date.now() : ts
          })
        }
        if (signals.length > 0) break
      }
    }

    signals.sort((a, b) => b.timestamp - a.timestamp)

    const data = {
      signals,
      source: signals.length > 0 ? ('notion' as const) : ('empty' as const),
      fetchedAt
    }
    radarSignalsCache.set(cacheKey, { data, expiresAt: now + RADAR_CACHE_TTL_MS })
    return data
  } catch (err) {
    console.warn('[notion] Failed to fetch radar signals:', err)
    return { signals: [], source: 'empty', fetchedAt }
  }
}
