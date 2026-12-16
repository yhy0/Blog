import crypto from 'crypto'

export interface TelemetryRegionItem {
  code: string
  name: string
  flag: string
  count: number
  lat: number
  lon: number
  realtime?: boolean
}

export interface TelemetryBreakdownItem {
  name: string
  count: number
}

export interface TelemetryDailyPoint {
  date: string
  label: string
  visits: number
  pageViews: number
}

export interface TelemetryLiveEvent {
  id: string
  countryCode: string
  countryName: string
  flag: string
  os: string
  browser: string
  minutesAgo: number
  timeLabel: string
}

export interface TelemetrySnapshot {
  ok: boolean
  sources: {
    ga4: boolean
    cloudflare: boolean
  }
  days: number
  totalPageViews: number
  totalVisits: number
  onlineNow: number
  countryCount: number
  regions: TelemetryRegionItem[]
  operatingSystems: TelemetryBreakdownItem[]
  browsers: TelemetryBreakdownItem[]
  dailyTrend: TelemetryDailyPoint[]
  liveEvents: TelemetryLiveEvent[]
  fetchedAt: string
}

interface CountryMeta {
  code: string
  name: string
  flag: string
  lat: number
  lon: number
}

const COUNTRY_DB: Record<string, CountryMeta> = {
  CN: { code: 'CN', name: '中国', flag: '🇨🇳', lat: 35.0, lon: 104.2 },
  US: { code: 'US', name: '美国', flag: '🇺🇸', lat: 39.8, lon: -98.6 },
  JP: { code: 'JP', name: '日本', flag: '🇯🇵', lat: 36.2, lon: 138.3 },
  HK: { code: 'HK', name: '中国香港', flag: '🇭🇰', lat: 22.3, lon: 114.2 },
  TW: { code: 'TW', name: '中国台湾', flag: '🇹🇼', lat: 23.7, lon: 121.0 },
  MO: { code: 'MO', name: '中国澳门', flag: '🇲🇴', lat: 22.2, lon: 113.5 },
  SG: { code: 'SG', name: '新加坡', flag: '🇸🇬', lat: 1.35, lon: 103.8 },
  GB: { code: 'GB', name: '英国', flag: '🇬🇧', lat: 55.4, lon: -3.4 },
  DE: { code: 'DE', name: '德国', flag: '🇩🇪', lat: 51.2, lon: 10.4 },
  FR: { code: 'FR', name: '法国', flag: '🇫🇷', lat: 46.2, lon: 2.2 },
  CA: { code: 'CA', name: '加拿大', flag: '🇨🇦', lat: 56.1, lon: -106.3 },
  AU: { code: 'AU', name: '澳大利亚', flag: '🇦🇺', lat: -25.3, lon: 133.8 },
  KR: { code: 'KR', name: '韩国', flag: '🇰🇷', lat: 35.9, lon: 127.8 },
  NL: { code: 'NL', name: '荷兰', flag: '🇳🇱', lat: 52.1, lon: 5.3 },
  IN: { code: 'IN', name: '印度', flag: '🇮🇳', lat: 20.6, lon: 79.0 },
  RU: { code: 'RU', name: '俄罗斯', flag: '🇷🇺', lat: 61.5, lon: 105.3 },
  BR: { code: 'BR', name: '巴西', flag: '🇧🇷', lat: -14.2, lon: -51.9 },
  SE: { code: 'SE', name: '瑞典', flag: '🇸🇪', lat: 60.1, lon: 18.6 },
  CH: { code: 'CH', name: '瑞士', flag: '🇨🇭', lat: 46.8, lon: 8.2 },
  MY: { code: 'MY', name: '马来西亚', flag: '🇲🇾', lat: 4.2, lon: 101.9 },
  TH: { code: 'TH', name: '泰国', flag: '🇹🇭', lat: 15.9, lon: 100.9 },
  VN: { code: 'VN', name: '越南', flag: '🇻🇳', lat: 14.1, lon: 108.3 },
  ID: { code: 'ID', name: '印度尼西亚', flag: '🇮🇩', lat: -0.8, lon: 113.9 },
  PH: { code: 'PH', name: '菲律宾', flag: '🇵🇭', lat: 12.9, lon: 121.8 },
  IT: { code: 'IT', name: '意大利', flag: '🇮🇹', lat: 41.9, lon: 12.6 },
  ES: { code: 'ES', name: '西班牙', flag: '🇪🇸', lat: 40.5, lon: -3.7 },
  PL: { code: 'PL', name: '波兰', flag: '🇵🇱', lat: 51.9, lon: 19.1 },
  UA: { code: 'UA', name: '乌克兰', flag: '🇺🇦', lat: 48.4, lon: 31.2 },
  TR: { code: 'TR', name: '土耳其', flag: '🇹🇷', lat: 38.9, lon: 35.2 },
  AE: { code: 'AE', name: '阿联酋', flag: '🇦🇪', lat: 23.4, lon: 53.8 },
  IL: { code: 'IL', name: '以色列', flag: '🇮🇱', lat: 31.0, lon: 34.8 },
  MX: { code: 'MX', name: '墨西哥', flag: '🇲🇽', lat: 23.6, lon: -102.5 },
  AR: { code: 'AR', name: '阿根廷', flag: '🇦🇷', lat: -38.4, lon: -63.6 },
  ZA: { code: 'ZA', name: '南非', flag: '🇿🇦', lat: -30.6, lon: 22.9 },
  NZ: { code: 'NZ', name: '新西兰', flag: '🇳🇿', lat: -40.9, lon: 174.9 },
  IE: { code: 'IE', name: '爱尔兰', flag: '🇮🇪', lat: 53.1, lon: -7.7 },
  FI: { code: 'FI', name: '芬兰', flag: '🇫🇮', lat: 61.9, lon: 25.7 },
  NO: { code: 'NO', name: '挪威', flag: '🇳🇴', lat: 60.5, lon: 8.5 },
  DK: { code: 'DK', name: '丹麦', flag: '🇩🇰', lat: 56.3, lon: 9.5 },
  BE: { code: 'BE', name: '比利时', flag: '🇧🇪', lat: 50.5, lon: 4.5 },
  AT: { code: 'AT', name: '奥地利', flag: '🇦🇹', lat: 47.5, lon: 14.5 },
  CZ: { code: 'CZ', name: '捷克', flag: '🇨🇿', lat: 49.8, lon: 15.5 },
  PT: { code: 'PT', name: '葡萄牙', flag: '🇵🇹', lat: 39.4, lon: -8.2 },
  RO: { code: 'RO', name: '罗马尼亚', flag: '🇷🇴', lat: 45.9, lon: 24.9 },
  CL: { code: 'CL', name: '智利', flag: '🇨🇱', lat: -35.7, lon: -71.5 },
  CO: { code: 'CO', name: '哥伦比亚', flag: '🇨🇴', lat: 4.6, lon: -74.3 },
  SA: { code: 'SA', name: '沙特阿拉伯', flag: '🇸🇦', lat: 23.9, lon: 45.1 }
}

const ENGLISH_TO_CODE: Record<string, string> = {
  china: 'CN',
  'united states': 'US',
  usa: 'US',
  japan: 'JP',
  'hong kong': 'HK',
  taiwan: 'TW',
  macao: 'MO',
  singapore: 'SG',
  'united kingdom': 'GB',
  uk: 'GB',
  germany: 'DE',
  france: 'FR',
  canada: 'CA',
  australia: 'AU',
  'south korea': 'KR',
  korea: 'KR',
  netherlands: 'NL',
  india: 'IN',
  russia: 'RU',
  brazil: 'BR',
  sweden: 'SE',
  switzerland: 'CH',
  malaysia: 'MY',
  thailand: 'TH',
  vietnam: 'VN',
  indonesia: 'ID',
  philippines: 'PH',
  italy: 'IT',
  spain: 'ES',
  poland: 'PL',
  ukraine: 'UA',
  turkey: 'TR',
  'united arab emirates': 'AE',
  israel: 'IL',
  mexico: 'MX',
  argentina: 'AR',
  'south africa': 'ZA',
  'new zealand': 'NZ',
  ireland: 'IE',
  finland: 'FI',
  norway: 'NO',
  denmark: 'DK',
  belgium: 'BE',
  austria: 'AT',
  czechia: 'CZ',
  'czech republic': 'CZ',
  portugal: 'PT',
  romania: 'RO',
  chile: 'CL',
  colombia: 'CO',
  'saudi arabia': 'SA'
}

function resolveCountryMeta(rawCodeOrName: string, fallbackName?: string): CountryMeta {
  const cleaned = (rawCodeOrName || '').trim()
  const upper = cleaned.toUpperCase()
  if (COUNTRY_DB[upper]) return COUNTRY_DB[upper]

  const fromEnglish =
    ENGLISH_TO_CODE[cleaned.toLowerCase()] ||
    (fallbackName ? ENGLISH_TO_CODE[fallbackName.trim().toLowerCase()] : '')
  if (fromEnglish && COUNTRY_DB[fromEnglish]) return COUNTRY_DB[fromEnglish]

  if (/^[A-Z]{2}$/.test(upper)) {
    const flag = String.fromCodePoint(
      0x1f1e6 + upper.charCodeAt(0) - 65,
      0x1f1e6 + upper.charCodeAt(1) - 65
    )
    return {
      code: upper,
      name: fallbackName && fallbackName !== '(not set)' ? fallbackName : upper,
      flag,
      lat: 25,
      lon: 15
    }
  }

  return {
    code: 'UN',
    name: fallbackName && fallbackName !== '(not set)' ? fallbackName : cleaned || '其他地区',
    flag: '🌐',
    lat: 20,
    lon: 10
  }
}

function normalizeOsName(raw: string): string {
  const s = (raw || '').trim()
  if (!s || s === '(not set)' || s.toLowerCase() === 'unknown') return 'Other'
  if (/mac\s*os|macos|os\s*x|macintosh/i.test(s)) return 'macOS'
  if (/windows/i.test(s)) return 'Windows'
  if (/ios|iphone|ipad/i.test(s)) return 'iOS'
  if (/android/i.test(s)) return 'Android'
  if (/linux|ubuntu|debian|fedora|centos|arch/i.test(s)) return 'Linux'
  if (/chrome\s*os/i.test(s)) return 'ChromeOS'
  return s
}

function normalizeBrowserName(raw: string): string {
  const s = (raw || '').trim()
  if (!s || s === '(not set)' || s.toLowerCase() === 'unknown') return 'Other'
  if (/edge|edg/i.test(s)) return 'Edge'
  if (/chrome|chromium/i.test(s)) return 'Chrome'
  if (/safari/i.test(s)) return 'Safari'
  if (/firefox/i.test(s)) return 'Firefox'
  if (/wechat|micromessenger/i.test(s)) return 'WeChat'
  if (/opera/i.test(s)) return 'Opera'
  if (/arc/i.test(s)) return 'Arc'
  return s
}

function formatMinutesAgo(mins: number): string {
  if (!Number.isFinite(mins) || mins <= 0) return '刚刚'
  if (mins < 60) return `${Math.round(mins)}分钟前`
  const hours = Math.floor(mins / 60)
  if (hours < 24) return `${hours}小时前`
  return `${Math.floor(hours / 24)}天前`
}

function formatMonthDay(ymd: string): string {
  const clean = ymd.replace(/[^0-9]/g, '')
  if (clean.length === 8) {
    return `${parseInt(clean.slice(4, 6), 10)}月${parseInt(clean.slice(6, 8), 10)}日`
  }
  return ymd.slice(5)
}

// ============================================================
// 1. Google Analytics 4 Data API (Zero-dependency RS256 JWT)
// ============================================================
let gaTokenCache: { token: string; expiresAt: number } | null = null

function base64UrlEncode(input: Buffer | string): string {
  const buf = typeof input === 'string' ? Buffer.from(input, 'utf8') : input
  return buf.toString('base64').replace(/=/g, '').replace(/\+/g, '-').replace(/\//g, '_')
}

async function getGaAccessToken(): Promise<string | null> {
  const email = (process.env.GA_CLIENT_EMAIL || '').trim()
  const rawKey = (process.env.GA_PRIVATE_KEY || '').trim()
  if (!email || !rawKey) return null

  const now = Date.now()
  if (gaTokenCache && gaTokenCache.expiresAt > now + 60_000) {
    return gaTokenCache.token
  }

  try {
    const privateKey = rawKey.replace(/^"|"$/g, '').replace(/\\n/g, '\n')
    const iat = Math.floor(now / 1000)
    const exp = iat + 3600

    const header = base64UrlEncode(JSON.stringify({ alg: 'RS256', typ: 'JWT' }))
    const claim = base64UrlEncode(
      JSON.stringify({
        iss: email,
        scope: 'https://www.googleapis.com/auth/analytics.readonly',
        aud: 'https://oauth2.googleapis.com/token',
        iat,
        exp
      })
    )
    const unsigned = `${header}.${claim}`
    const signer = crypto.createSign('RSA-SHA256')
    signer.update(unsigned)
    signer.end()
    const signature = base64UrlEncode(signer.sign(privateKey))
    const assertion = `${unsigned}.${signature}`

    const res = await fetch('https://oauth2.googleapis.com/token', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({
        grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer',
        assertion
      }).toString(),
      cache: 'no-store'
    })

    if (!res.ok) return null
    const json = await res.json()
    if (!json?.access_token) return null

    gaTokenCache = {
      token: String(json.access_token),
      expiresAt: now + Number(json.expires_in || 3500) * 1000
    }
    return gaTokenCache.token
  } catch (err) {
    console.warn('[telemetry] GA4 OAuth token failed:', err)
    return null
  }
}

interface GaTelemetryResult {
  ok: boolean
  totalPageViews: number
  totalVisits: number
  onlineNow: number
  regions: Map<string, { meta: CountryMeta; count: number; realtime: boolean }>
  osMap: Map<string, number>
  browserMap: Map<string, number>
  dailyMap: Map<string, { visits: number; pageViews: number }>
  liveEvents: TelemetryLiveEvent[]
}

async function fetchGa4Telemetry(days: number): Promise<GaTelemetryResult> {
  const empty: GaTelemetryResult = {
    ok: false,
    totalPageViews: 0,
    totalVisits: 0,
    onlineNow: 0,
    regions: new Map(),
    osMap: new Map(),
    browserMap: new Map(),
    dailyMap: new Map(),
    liveEvents: []
  }

  const propertyId = (process.env.GA_PROPERTY_ID || '').replace(/^properties\//, '').trim()
  if (!propertyId) return empty

  const token = await getGaAccessToken()
  if (!token) return empty

  const base = `https://analyticsdata.googleapis.com/v1beta/properties/${encodeURIComponent(propertyId)}`
  const headers = {
    Authorization: `Bearer ${token}`,
    'Content-Type': 'application/json'
  }

  const runReport = async (body: Record<string, any>) => {
    try {
      const res = await fetch(`${base}:runReport`, {
        method: 'POST',
        headers,
        body: JSON.stringify(body),
        cache: 'no-store'
      })
      if (!res.ok) return null
      return await res.json()
    } catch {
      return null
    }
  }

  const runRealtime = async (body: Record<string, any>) => {
    try {
      const res = await fetch(`${base}:runRealtimeReport`, {
        method: 'POST',
        headers,
        body: JSON.stringify(body),
        cache: 'no-store'
      })
      if (!res.ok) return null
      return await res.json()
    } catch {
      return null
    }
  }

  const dateRanges = [{ startDate: `${days - 1}daysAgo`, endDate: 'today' }]

  const [countryRes, osRes, browserRes, dailyRes, realtimeRes] = await Promise.all([
    runReport({
      dateRanges,
      dimensions: [{ name: 'countryId' }, { name: 'country' }],
      metrics: [{ name: 'activeUsers' }, { name: 'screenPageViews' }],
      orderBys: [{ metric: { metricName: 'activeUsers' }, desc: true }],
      limit: 40
    }),
    runReport({
      dateRanges,
      dimensions: [{ name: 'operatingSystem' }],
      metrics: [{ name: 'activeUsers' }],
      orderBys: [{ metric: { metricName: 'activeUsers' }, desc: true }],
      limit: 12
    }),
    runReport({
      dateRanges,
      dimensions: [{ name: 'browser' }],
      metrics: [{ name: 'activeUsers' }],
      orderBys: [{ metric: { metricName: 'activeUsers' }, desc: true }],
      limit: 12
    }),
    runReport({
      dateRanges,
      dimensions: [{ name: 'date' }],
      metrics: [{ name: 'activeUsers' }, { name: 'screenPageViews' }],
      orderBys: [{ dimension: { dimensionName: 'date' }, desc: false }],
      limit: 35
    }),
    runRealtime({
      dimensions: [{ name: 'country' }, { name: 'deviceCategory' }, { name: 'minutesAgo' }],
      metrics: [{ name: 'activeUsers' }],
      limit: 25
    })
  ])

  if (!countryRes && !osRes && !dailyRes && !realtimeRes) {
    return empty
  }

  const result: GaTelemetryResult = { ...empty, ok: true }

  if (Array.isArray(countryRes?.rows)) {
    for (const row of countryRes.rows) {
      const codeRaw = row?.dimensionValues?.[0]?.value || ''
      const nameRaw = row?.dimensionValues?.[1]?.value || ''
      const users = Number(row?.metricValues?.[0]?.value || 0)
      const pvs = Number(row?.metricValues?.[1]?.value || 0)
      if (users <= 0 && pvs <= 0) continue
      const meta = resolveCountryMeta(codeRaw, nameRaw)
      if (meta.code === 'UN' && (!nameRaw || nameRaw === '(not set)')) continue
      const prev = result.regions.get(meta.code)
      result.regions.set(meta.code, {
        meta,
        count: (prev?.count || 0) + users,
        realtime: prev?.realtime || false
      })
    }
  }

  if (Array.isArray(osRes?.rows)) {
    for (const row of osRes.rows) {
      const os = normalizeOsName(row?.dimensionValues?.[0]?.value || '')
      const count = Number(row?.metricValues?.[0]?.value || 0)
      if (count > 0) result.osMap.set(os, (result.osMap.get(os) || 0) + count)
    }
  }

  if (Array.isArray(browserRes?.rows)) {
    for (const row of browserRes.rows) {
      const br = normalizeBrowserName(row?.dimensionValues?.[0]?.value || '')
      const count = Number(row?.metricValues?.[0]?.value || 0)
      if (count > 0) result.browserMap.set(br, (result.browserMap.get(br) || 0) + count)
    }
  }

  if (Array.isArray(dailyRes?.rows)) {
    for (const row of dailyRes.rows) {
      const rawDate = String(row?.dimensionValues?.[0]?.value || '')
      const visits = Number(row?.metricValues?.[0]?.value || 0)
      const pageViews = Number(row?.metricValues?.[1]?.value || 0)
      if (rawDate.length === 8) {
        const iso = `${rawDate.slice(0, 4)}-${rawDate.slice(4, 6)}-${rawDate.slice(6, 8)}`
        result.dailyMap.set(iso, { visits, pageViews })
        result.totalVisits += visits
        result.totalPageViews += pageViews
      }
    }
  }

  if (Array.isArray(realtimeRes?.rows)) {
    let onlineSum = 0
    const events: TelemetryLiveEvent[] = []
    for (let i = 0; i < realtimeRes.rows.length; i++) {
      const row = realtimeRes.rows[i]
      const countryRaw = row?.dimensionValues?.[0]?.value || ''
      const deviceRaw = row?.dimensionValues?.[1]?.value || ''
      const minsRaw = Number(row?.dimensionValues?.[2]?.value || 0)
      const users = Number(row?.metricValues?.[0]?.value || 0)
      if (users <= 0) continue
      if (minsRaw <= 5) onlineSum += users

      const meta = resolveCountryMeta(countryRaw, countryRaw)
      const existing = result.regions.get(meta.code)
      if (existing) {
        existing.realtime = true
      } else if (meta.code !== 'UN') {
        result.regions.set(meta.code, { meta, count: users, realtime: true })
      }

      events.push({
        id: `ga-rt-${meta.code}-${minsRaw}-${i}`,
        countryCode: meta.code,
        countryName: meta.name,
        flag: meta.flag,
        os: /mobile/i.test(deviceRaw) ? 'Mobile' : /tablet/i.test(deviceRaw) ? 'Tablet' : 'Desktop',
        browser: 'GA4',
        minutesAgo: minsRaw,
        timeLabel: formatMinutesAgo(minsRaw)
      })
    }
    events.sort((a, b) => a.minutesAgo - b.minutesAgo)
    result.onlineNow = onlineSum
    result.liveEvents = events.slice(0, 10)
  }

  return result
}

// ============================================================
// 2. Cloudflare Web Analytics GraphQL (Regions + OS + Browser + Recent)
// ============================================================
interface CfTelemetryResult {
  ok: boolean
  totalPageViews: number
  totalVisits: number
  regions: Map<string, { meta: CountryMeta; count: number; realtime: boolean }>
  osMap: Map<string, number>
  browserMap: Map<string, number>
  dailyMap: Map<string, { visits: number; pageViews: number }>
  liveEvents: TelemetryLiveEvent[]
}

async function fetchCloudflareTelemetry(days: number, siteLink?: string): Promise<CfTelemetryResult> {
  const empty: CfTelemetryResult = {
    ok: false,
    totalPageViews: 0,
    totalVisits: 0,
    regions: new Map(),
    osMap: new Map(),
    browserMap: new Map(),
    dailyMap: new Map(),
    liveEvents: []
  }

  const token = (process.env.CF_API_TOKEN || '').trim()
  const accountId = (process.env.CF_ACCOUNT_ID || '').trim()
  if (!token || !accountId) return empty

  let host = (process.env.CF_HOST || '').trim()
  if (!host && siteLink) {
    try {
      host = new URL(siteLink).hostname
    } catch {
      host = ''
    }
  }

  const endDate = new Date()
  const startDate = new Date(endDate.getTime() - (days - 1) * 86400_000)
  const recentStartDate = new Date(endDate.getTime() - 24 * 3600_000)
  const start = startDate.toISOString().slice(0, 10)
  const end = endDate.toISOString().slice(0, 10)
  const recentStart = recentStartDate.toISOString()

  const hostCandidates = host
    ? Array.from(
        new Set([host, host.replace(/^www\./, ''), host.startsWith('www.') ? host : `www.${host}`])
      )
    : []

  const runCfQuery = async (hosts: string[]) => {
    const useHosts = hosts.length > 0
    const hostFilter = useHosts ? ', requestHost_in: $hosts' : ''
    const hostParam = useHosts ? ', $hosts: [String!]' : ''

    const query = `query ($account: String!, $start: Date!, $end: Date!, $recentStart: Time!${hostParam}) {
      viewer {
        accounts(filter: { accountTag: $account }) {
          byCountry: rumPageloadEventsAdaptiveGroups(limit: 40, orderBy: [count_DESC], filter: { date_geq: $start, date_leq: $end${hostFilter} }) {
            count
            sum { visits }
            dimensions { countryName }
          }
          byOS: rumPageloadEventsAdaptiveGroups(limit: 15, orderBy: [count_DESC], filter: { date_geq: $start, date_leq: $end${hostFilter} }) {
            count
            sum { visits }
            dimensions { userAgentOS }
          }
          byBrowser: rumPageloadEventsAdaptiveGroups(limit: 15, orderBy: [count_DESC], filter: { date_geq: $start, date_leq: $end${hostFilter} }) {
            count
            sum { visits }
            dimensions { userAgentBrowser }
          }
          byDate: rumPageloadEventsAdaptiveGroups(limit: 35, orderBy: [date_ASC], filter: { date_geq: $start, date_leq: $end${hostFilter} }) {
            count
            sum { visits }
            dimensions { date }
          }
          recent: rumPageloadEventsAdaptiveGroups(limit: 12, orderBy: [datetimeMinute_DESC], filter: { datetime_geq: $recentStart${hostFilter} }) {
            count
            dimensions { countryName userAgentOS userAgentBrowser datetimeMinute }
          }
        }
      }
    }`

    const res = await fetch('https://api.cloudflare.com/client/v4/graphql', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        query,
        variables: useHosts
          ? { account: accountId, start, end, recentStart, hosts }
          : { account: accountId, start, end, recentStart }
      }),
      cache: 'no-store'
    })

    if (!res.ok) return null
    const json = await res.json()
    return json?.data?.viewer?.accounts?.[0] || null
  }

  try {
    let acc = await runCfQuery(hostCandidates)
    if (hostCandidates.length > 0 && (!acc || !Array.isArray(acc.byCountry) || acc.byCountry.length === 0)) {
      const fallback = await runCfQuery([])
      if (fallback && Array.isArray(fallback.byCountry) && fallback.byCountry.length > 0) {
        acc = fallback
      }
    }
    if (!acc) return empty

    const result: CfTelemetryResult = { ...empty, ok: true }

    if (Array.isArray(acc.byCountry)) {
      for (const g of acc.byCountry) {
        const codeRaw = String(g?.dimensions?.countryName || '')
        const count = Number(g?.sum?.visits || g?.count || 0)
        if (!codeRaw || count <= 0) continue
        const meta = resolveCountryMeta(codeRaw)
        const prev = result.regions.get(meta.code)
        result.regions.set(meta.code, {
          meta,
          count: (prev?.count || 0) + count,
          realtime: prev?.realtime || false
        })
      }
    }

    if (Array.isArray(acc.byOS)) {
      for (const g of acc.byOS) {
        const os = normalizeOsName(String(g?.dimensions?.userAgentOS || ''))
        const count = Number(g?.sum?.visits || g?.count || 0)
        if (count > 0) result.osMap.set(os, (result.osMap.get(os) || 0) + count)
      }
    }

    if (Array.isArray(acc.byBrowser)) {
      for (const g of acc.byBrowser) {
        const br = normalizeBrowserName(String(g?.dimensions?.userAgentBrowser || ''))
        const count = Number(g?.sum?.visits || g?.count || 0)
        if (count > 0) result.browserMap.set(br, (result.browserMap.get(br) || 0) + count)
      }
    }

    if (Array.isArray(acc.byDate)) {
      for (const g of acc.byDate) {
        const date = String(g?.dimensions?.date || '')
        const pageViews = Number(g?.count || 0)
        const visits = Number(g?.sum?.visits || 0)
        if (date) {
          result.dailyMap.set(date, { visits, pageViews })
          result.totalPageViews += pageViews
          result.totalVisits += visits
        }
      }
    }

    if (Array.isArray(acc.recent)) {
      const nowMs = Date.now()
      for (let i = 0; i < acc.recent.length; i++) {
        const g = acc.recent[i]
        const codeRaw = String(g?.dimensions?.countryName || '')
        const os = normalizeOsName(String(g?.dimensions?.userAgentOS || ''))
        const browser = normalizeBrowserName(String(g?.dimensions?.userAgentBrowser || ''))
        const dt = String(g?.dimensions?.datetimeMinute || '')
        const ts = dt ? new Date(dt).getTime() : nowMs
        const minsAgo = Math.max(0, Math.round((nowMs - (Number.isNaN(ts) ? nowMs : ts)) / 60_000))
        const meta = resolveCountryMeta(codeRaw)
        if (minsAgo <= 15) {
          const existing = result.regions.get(meta.code)
          if (existing) existing.realtime = true
        }
        result.liveEvents.push({
          id: `cf-rt-${meta.code}-${dt}-${i}`,
          countryCode: meta.code,
          countryName: meta.name,
          flag: meta.flag,
          os,
          browser,
          minutesAgo: minsAgo,
          timeLabel: formatMinutesAgo(minsAgo)
        })
      }
    }

    return result
  } catch (err) {
    console.warn('[telemetry] Cloudflare telemetry fetch failed:', err)
    return empty
  }
}

// ============================================================
// 3. Unified Aggregator with 60s Memory Cache
// ============================================================
const TELEMETRY_CACHE_TTL_MS = 60 * 1000
let telemetryCache: { data: TelemetrySnapshot; expiresAt: number } | null = null

export async function getTelemetrySnapshot(
  siteLink?: string,
  options?: { bypassCache?: boolean }
): Promise<TelemetrySnapshot> {
  const now = Date.now()
  if (!options?.bypassCache && telemetryCache && telemetryCache.expiresAt > now && telemetryCache.data.ok) {
    return telemetryCache.data
  }

  const days = 30
  const [ga4, cf] = await Promise.all([
    fetchGa4Telemetry(days),
    fetchCloudflareTelemetry(days, siteLink || process.env.NEXT_PUBLIC_LINK || process.env.NEXT_PUBLIC_SITE_URL)
  ])

  // Merge regions (take max per country across GA4 & CF to avoid double-counting while capturing CN visitors blocked from GA)
  const mergedRegions = new Map<string, { meta: CountryMeta; count: number; realtime: boolean }>()
  for (const [code, item] of Array.from(cf.regions.entries())) {
    mergedRegions.set(code, { ...item })
  }
  for (const [code, item] of Array.from(ga4.regions.entries())) {
    const prev = mergedRegions.get(code)
    if (!prev) {
      mergedRegions.set(code, { ...item })
    } else {
      mergedRegions.set(code, {
        meta: prev.meta,
        count: Math.max(prev.count, item.count),
        realtime: prev.realtime || item.realtime
      })
    }
  }

  const regions: TelemetryRegionItem[] = Array.from(mergedRegions.values())
    .map(({ meta, count, realtime }) => ({
      code: meta.code,
      name: meta.name,
      flag: meta.flag,
      count,
      lat: meta.lat,
      lon: meta.lon,
      realtime
    }))
    .sort((a, b) => b.count - a.count)

  // Merge OS & Browser (prefer richer breakdown, taking max per bucket)
  const mergeBreakdown = (a: Map<string, number>, b: Map<string, number>): TelemetryBreakdownItem[] => {
    const map = new Map<string, number>()
    for (const [k, v] of Array.from(a.entries())) map.set(k, v)
    for (const [k, v] of Array.from(b.entries())) map.set(k, Math.max(map.get(k) || 0, v))
    return Array.from(map.entries())
      .map(([name, count]) => ({ name, count }))
      .sort((x, y) => y.count - x.count)
      .slice(0, 8)
  }

  const operatingSystems = mergeBreakdown(cf.osMap, ga4.osMap)
  const browsers = mergeBreakdown(cf.browserMap, ga4.browserMap)

  // Merge daily trend
  const dailyKeys = new Set<string>([...Array.from(cf.dailyMap.keys()), ...Array.from(ga4.dailyMap.keys())])
  const dailyTrend: TelemetryDailyPoint[] = Array.from(dailyKeys)
    .sort((a, b) => a.localeCompare(b))
    .map((date) => {
      const c = cf.dailyMap.get(date)
      const g = ga4.dailyMap.get(date)
      return {
        date,
        label: formatMonthDay(date),
        visits: Math.max(c?.visits || 0, g?.visits || 0),
        pageViews: Math.max(c?.pageViews || 0, g?.pageViews || 0)
      }
    })

  // Merge live events (prefer CF recent events since they include OS + Browser, supplement with GA4 realtime)
  const liveEvents = [...cf.liveEvents, ...ga4.liveEvents]
    .sort((a, b) => a.minutesAgo - b.minutesAgo)
    .slice(0, 8)

  const recentCfOnline = cf.liveEvents.filter((e) => e.minutesAgo <= 5).length
  const onlineNow = Math.max(ga4.onlineNow, recentCfOnline)

  const totalPageViews = Math.max(ga4.totalPageViews, cf.totalPageViews)
  const totalVisits = Math.max(ga4.totalVisits, cf.totalVisits)

  const snapshot: TelemetrySnapshot = {
    ok: ga4.ok || cf.ok,
    sources: {
      ga4: ga4.ok,
      cloudflare: cf.ok
    },
    days,
    totalPageViews,
    totalVisits,
    onlineNow,
    countryCount: regions.length,
    regions,
    operatingSystems,
    browsers,
    dailyTrend,
    liveEvents,
    fetchedAt: new Date().toISOString()
  }

  if (snapshot.ok) {
    telemetryCache = { data: snapshot, expiresAt: now + TELEMETRY_CACHE_TTL_MS }
  }
  return snapshot
}
