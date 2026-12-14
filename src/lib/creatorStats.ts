import type { BlogPost, SocialConfig } from './notion'

export interface GitHubRepo {
  name: string
  fullName: string
  description: string
  url: string
  homepage?: string
  stars: number
  forks: number
  language: string
  updatedAt: string
  topics: string[]
}

export interface GitHubActivity {
  id: string
  type: string
  repo: string
  repoUrl: string
  summary: string
  createdAt: string
}

export interface GitHubSnapshot {
  username: string
  profileUrl: string
  avatarUrl: string
  followers: number
  following: number
  publicRepos: number
  totalStars: number
  totalForks: number
  topRepos: GitHubRepo[]
  allRepos: GitHubRepo[]
  recentActivity: GitHubActivity[]
  fetchedAt: string
  ok: boolean
}

export interface XSnapshot {
  handle: string
  url: string
  followers: string
  following: string
  recentPost: string
  source: 'api' | 'notion' | 'none'
}

export interface WechatSnapshot {
  name: string
  fans: string
  desc: string
  qr: string
  articleReadsSum: number
  totalReads: number
  articleCount: number
}

export interface CloudflareAnalyticsSnapshot {
  ok: boolean
  pageViews: number
  visits: number
  days: number
  host: string
}

export interface CreatorStats {
  github: GitHubSnapshot
  x: XSnapshot
  wechat: WechatSnapshot
  cloudflare: CloudflareAnalyticsSnapshot
  sitePvBase: number
  fetchedAt: string
}

const CACHE_TTL_MS = 3 * 60 * 1000 // 3 minutes server memory cache
const statsCache = new Map<string, { data: CreatorStats; expiresAt: number }>()

function formatGitHubEvent(ev: any): GitHubActivity | null {
  const repoName: string = ev?.repo?.name || ''
  if (!repoName) return null
  const repoUrl = `https://github.com/${repoName}`
  const createdAt = ev?.created_at || ''
  const id = String(ev?.id || `${repoName}-${createdAt}`)
  const type = String(ev?.type || '')

  switch (type) {
    case 'PushEvent': {
      const commits = ev?.payload?.commits || []
      const count = ev?.payload?.size || commits.length || 1
      const firstMsg = (commits[0]?.message || '').split('\n')[0].trim()
      return {
        id,
        type: 'push',
        repo: repoName,
        repoUrl,
        summary: firstMsg
          ? `推送 ${count} 次提交 · ${firstMsg}`
          : `推送 ${count} 次提交到代码库`,
        createdAt
      }
    }
    case 'ReleaseEvent': {
      const tag = ev?.payload?.release?.tag_name || ''
      return {
        id,
        type: 'release',
        repo: repoName,
        repoUrl,
        summary: tag ? `发布新版本 ${tag}` : '发布新版本',
        createdAt
      }
    }
    case 'CreateEvent': {
      const refType = ev?.payload?.ref_type || 'repository'
      const ref = ev?.payload?.ref || ''
      return {
        id,
        type: 'create',
        repo: repoName,
        repoUrl,
        summary:
          refType === 'repository'
            ? '创建新开源仓库'
            : `新建 ${refType}${ref ? ` · ${ref}` : ''}`,
        createdAt
      }
    }
    case 'PullRequestEvent': {
      const action = ev?.payload?.action || 'updated'
      const title = ev?.payload?.pull_request?.title || ''
      const verb = action === 'opened' ? '发起 PR' : action === 'closed' ? '合并/关闭 PR' : '更新 PR'
      return {
        id,
        type: 'pr',
        repo: repoName,
        repoUrl,
        summary: title ? `${verb} · ${title}` : verb,
        createdAt
      }
    }
    case 'WatchEvent':
      return {
        id,
        type: 'star',
        repo: repoName,
        repoUrl,
        summary: '标星收藏了项目',
        createdAt
      }
    case 'IssuesEvent': {
      const title = ev?.payload?.issue?.title || ''
      return {
        id,
        type: 'issue',
        repo: repoName,
        repoUrl,
        summary: title ? `讨论 Issue · ${title}` : '参与了 Issue 讨论',
        createdAt
      }
    }
    default:
      return null
  }
}

async function fetchGitHubSnapshot(username: string): Promise<GitHubSnapshot> {
  const cleanUser = username.trim()
  const fallback: GitHubSnapshot = {
    username: cleanUser,
    profileUrl: cleanUser ? `https://github.com/${cleanUser}` : 'https://github.com',
    avatarUrl: '',
    followers: 0,
    following: 0,
    publicRepos: 0,
    totalStars: 0,
    totalForks: 0,
    topRepos: [],
    allRepos: [],
    recentActivity: [],
    fetchedAt: new Date().toISOString(),
    ok: false
  }

  if (!cleanUser) {
    return fallback
  }

  const headers: Record<string, string> = {
    Accept: 'application/vnd.github+json',
    'User-Agent': 'fireline-blog-creator-hub'
  }
  if (process.env.GITHUB_TOKEN) {
    headers.Authorization = `Bearer ${process.env.GITHUB_TOKEN}`
  }

  try {
    const [userRes, reposRes, eventsRes] = await Promise.all([
      fetch(`https://api.github.com/users/${encodeURIComponent(cleanUser)}`, {
        headers,
        next: { revalidate: 900 }
      }),
      fetch(
        `https://api.github.com/users/${encodeURIComponent(cleanUser)}/repos?per_page=100&type=owner&sort=updated`,
        {
          headers,
          next: { revalidate: 900 }
        }
      ),
      fetch(
        `https://api.github.com/users/${encodeURIComponent(cleanUser)}/events/public?per_page=20`,
        {
          headers,
          next: { revalidate: 180 }
        }
      )
    ])

    if (!userRes.ok) {
      return fallback
    }

    const userJson = await userRes.json()
    const reposJson = reposRes.ok ? await reposRes.json() : []
    const eventsJson = eventsRes.ok ? await eventsRes.json() : []

    const ownRepos = Array.isArray(reposJson)
      ? reposJson.filter((r: any) => !r.fork && !r.archived)
      : []

    let totalStars = 0
    let totalForks = 0
    for (const r of ownRepos) {
      totalStars += Number(r.stargazers_count || 0)
      totalForks += Number(r.forks_count || 0)
    }

    const allRepos: GitHubRepo[] = ownRepos
      .sort((a: any, b: any) => (b.stargazers_count || 0) - (a.stargazers_count || 0))
      .map((r: any) => ({
        name: String(r.name || ''),
        fullName: String(r.full_name || ''),
        description: String(r.description || ''),
        url: String(r.html_url || ''),
        homepage: typeof r.homepage === 'string' && r.homepage.trim() ? r.homepage.trim() : undefined,
        stars: Number(r.stargazers_count || 0),
        forks: Number(r.forks_count || 0),
        language: String(r.language || ''),
        updatedAt: String(r.pushed_at || r.updated_at || ''),
        topics: Array.isArray(r.topics) ? r.topics.slice(0, 5) : []
      }))

    const topRepos: GitHubRepo[] = allRepos.slice(0, 6)

    const rawMatchedEvents: { ev: any; activity: GitHubActivity }[] = []
    if (Array.isArray(eventsJson)) {
      for (const ev of eventsJson) {
        const formatted = formatGitHubEvent(ev)
        if (formatted) rawMatchedEvents.push({ ev, activity: formatted })
        if (rawMatchedEvents.length >= 6) break
      }
    }

    // GitHub public events API often omits payload.commits on PushEvent; enrich from head commit SHA
    await Promise.all(
      rawMatchedEvents.map(async ({ ev, activity }) => {
        if (ev?.type !== 'PushEvent') return
        const hasMsg =
          Array.isArray(ev?.payload?.commits) &&
          ev.payload.commits.length > 0 &&
          Boolean(ev.payload.commits[0]?.message)
        const headSha = ev?.payload?.head
        if (hasMsg || !headSha || !activity.repo) return
        try {
          const cRes = await fetch(
            `https://api.github.com/repos/${activity.repo}/commits/${encodeURIComponent(headSha)}`,
            { headers, next: { revalidate: 1800 } }
          )
          if (!cRes.ok) return
          const cJson = await cRes.json()
          const msg = String(cJson?.commit?.message || '').split('\n')[0].trim()
          if (msg) {
            activity.summary = msg
            activity.repoUrl = `https://github.com/${activity.repo}/commit/${headSha}`
          }
        } catch {
          // keep fallback summary
        }
      })
    )

    const recentActivity = rawMatchedEvents.map((item) => item.activity)

    return {
      username: cleanUser,
      profileUrl: String(userJson.html_url || fallback.profileUrl),
      avatarUrl: String(userJson.avatar_url || ''),
      followers: Number(userJson.followers || 0),
      following: Number(userJson.following || 0),
      publicRepos: Number(userJson.public_repos || ownRepos.length),
      totalStars,
      totalForks,
      topRepos,
      allRepos,
      recentActivity,
      fetchedAt: new Date().toISOString(),
      ok: true
    }
  } catch (err) {
    console.warn('[creatorStats] GitHub fetch failed:', err)
    return fallback
  }
}

async function fetchXSnapshot(social: SocialConfig): Promise<XSnapshot> {
  const handle = social.xHandle.replace(/^@/, '').trim()
  const url = social.xUrl || (handle ? `https://x.com/${handle}` : '')

  // Optional live X API v2 fetch if user provides X_BEARER_TOKEN
  const bearer = process.env.X_BEARER_TOKEN
  if (bearer && handle) {
    try {
      const res = await fetch(
        `https://api.x.com/2/users/by/username/${encodeURIComponent(handle)}?user.fields=public_metrics,description`,
        {
          headers: { Authorization: `Bearer ${bearer}` },
          next: { revalidate: 1800 }
        }
      )
      if (res.ok) {
        const json = await res.json()
        const metrics = json?.data?.public_metrics
        if (metrics) {
          return {
            handle,
            url,
            followers: String(metrics.followers_count ?? social.xFollowers ?? ''),
            following: String(metrics.following_count ?? social.xFollowing ?? ''),
            recentPost: social.xRecentPost || json?.data?.description || '',
            source: 'api'
          }
        }
      }
    } catch {
      // Fall back silently to Notion config
    }
  }

  if (handle || social.xFollowers || social.xFollowing) {
    return {
      handle,
      url,
      followers: social.xFollowers,
      following: social.xFollowing,
      recentPost: social.xRecentPost,
      source: 'notion'
    }
  }

  return {
    handle: '',
    url: '',
    followers: '',
    following: '',
    recentPost: '',
    source: 'none'
  }
}

async function fetchCloudflareAnalytics(siteLink?: string): Promise<CloudflareAnalyticsSnapshot> {
  const token = (process.env.CF_API_TOKEN || '').trim()
  const accountId = (process.env.CF_ACCOUNT_ID || '').trim()
  const days = 30
  let host = (process.env.CF_HOST || '').trim()
  if (!host && siteLink) {
    try {
      host = new URL(siteLink).hostname
    } catch {
      host = ''
    }
  }

  const empty: CloudflareAnalyticsSnapshot = {
    ok: false,
    pageViews: 0,
    visits: 0,
    days,
    host
  }

  if (!token || !accountId) {
    return empty
  }

  const endDate = new Date()
  const startDate = new Date(endDate.getTime() - (days - 1) * 24 * 60 * 60 * 1000)
  const start = startDate.toISOString().slice(0, 10)
  const end = endDate.toISOString().slice(0, 10)

  const hostCandidates = host
    ? Array.from(
        new Set([
          host,
          host.replace(/^www\./, ''),
          host.startsWith('www.') ? host : `www.${host}`
        ])
      )
    : []

  const runQuery = async (hosts: string[]) => {
    const useHosts = hosts.length > 0
    const query = useHosts
      ? `query ($account: String!, $start: Date!, $end: Date!, $hosts: [String!]) { viewer { accounts(filter: { accountTag: $account }) { rumPageloadEventsAdaptiveGroups(limit: 100, filter: { date_geq: $start, date_leq: $end, requestHost_in: $hosts }) { count sum { visits } } } } }`
      : `query ($account: String!, $start: Date!, $end: Date!) { viewer { accounts(filter: { accountTag: $account }) { rumPageloadEventsAdaptiveGroups(limit: 100, filter: { date_geq: $start, date_leq: $end }) { count sum { visits } } } } }`

    const res = await fetch('https://api.cloudflare.com/client/v4/graphql', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        query,
        variables: useHosts
          ? { account: accountId, start, end, hosts }
          : { account: accountId, start, end }
      }),
      next: { revalidate: 900 }
    })

    if (!res.ok) return null
    const json = await res.json()
    const groups = json?.data?.viewer?.accounts?.[0]?.rumPageloadEventsAdaptiveGroups
    if (!Array.isArray(groups)) return null

    let pageViews = 0
    let visits = 0
    for (const g of groups) {
      pageViews += Number(g?.count || 0)
      visits += Number(g?.sum?.visits || 0)
    }
    return { pageViews, visits }
  }

  try {
    let result = await runQuery(hostCandidates)
    if (hostCandidates.length > 0 && (!result || (result.pageViews === 0 && result.visits === 0))) {
      const fallbackRes = await runQuery([])
      if (fallbackRes && (fallbackRes.pageViews > 0 || fallbackRes.visits > 0)) {
        result = fallbackRes
      }
    }

    if (!result || (result.pageViews === 0 && result.visits === 0)) {
      return empty
    }

    return {
      ok: true,
      pageViews: result.pageViews,
      visits: result.visits,
      days,
      host
    }
  } catch (err) {
    console.warn('[creatorStats] Cloudflare Web Analytics fetch failed:', err)
    return empty
  }
}

export async function getCreatorStats(
  social: SocialConfig,
  posts: BlogPost[],
  siteLink?: string
): Promise<CreatorStats> {
  const cacheKey = `${social.githubUsername}|${social.xHandle}|${social.wechatFans}|${posts.length}|${siteLink || ''}`
  const now = Date.now()
  const cached = statsCache.get(cacheKey)
  if (cached && cached.expiresAt > now) {
    return cached.data
  }

  const [github, x, cloudflare] = await Promise.all([
    fetchGitHubSnapshot(social.githubUsername),
    fetchXSnapshot(social),
    fetchCloudflareAnalytics(siteLink || process.env.NEXT_PUBLIC_LINK || '')
  ])

  let articleReadsSum = 0
  let articleCount = 0
  for (const p of posts) {
    if (p.wechatReads && p.wechatReads > 0) {
      articleReadsSum += p.wechatReads
      articleCount += 1
    } else if (p.wechatUrl) {
      articleCount += 1
    }
  }

  const totalReads = Math.max(social.wechatTotalReads, articleReadsSum)

  const data: CreatorStats = {
    github,
    x,
    wechat: {
      name: social.wechatName,
      fans: social.wechatFans,
      desc: social.wechatDesc,
      qr: social.wechatQr,
      articleReadsSum,
      totalReads,
      articleCount
    },
    cloudflare,
    sitePvBase: social.sitePvBase,
    fetchedAt: new Date().toISOString()
  }

  statsCache.set(cacheKey, { data, expiresAt: now + CACHE_TTL_MS })
  return data
}
