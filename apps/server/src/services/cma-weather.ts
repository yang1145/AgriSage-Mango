/** 中国气象局 weather.cma.cn 非官方公开接口代理（见 mrxiaom 汇总） */

const CMA_BASE = 'https://weather.cma.cn'

export interface CmaLocation {
  id: string
  name: string
  path?: string
  longitude?: number
  latitude?: number
  timezone?: number
}

export interface CmaNow {
  precipitation?: number
  temperature?: number
  pressure?: number
  humidity?: number
  windDirection?: string
  windDirectionDegree?: number
  windSpeed?: number
  windScale?: string
  feelst?: number
}

export interface CmaDaily {
  date: string
  high: number
  low: number
  dayText: string
  dayCode: number
  dayWindDirection?: string
  dayWindScale?: string
  nightText: string
  nightCode: number
  nightWindDirection?: string
  nightWindScale?: string
}

export interface CmaWeatherResult {
  location: CmaLocation
  now: CmaNow
  daily: CmaDaily[]
  lastUpdate?: string
  source: 'cma'
}

/** 芒果主产区常用监测站（可搜索扩展） */
export const DEFAULT_STATIONS: { id: string; name: string; region: string }[] = [
  { id: '59211', name: '百色', region: '广西·百色' },
  { id: '59215', name: '田阳', region: '广西·田阳' },
  { id: '59218', name: '田东', region: '广西·田东' },
  { id: '59228', name: '平果', region: '广西·平果' },
  { id: '59431', name: '南宁', region: '广西·南宁' },
  { id: '59644', name: '北海', region: '广西·北海' },
  { id: '59758', name: '海口', region: '海南·海口' },
  { id: '56778', name: '攀枝花', region: '四川·攀枝花' },
]

const cache = new Map<string, { at: number; data: unknown }>()
const CACHE_MS = 15 * 60 * 1000

async function cmaFetch<T>(path: string): Promise<T> {
  const url = path.startsWith('http') ? path : `${CMA_BASE}${path}`
  const cached = cache.get(url)
  if (cached && Date.now() - cached.at < CACHE_MS) {
    return cached.data as T
  }

  const res = await fetch(url, {
    headers: {
      'User-Agent':
        'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
      Accept: 'application/json,text/plain,*/*',
      Referer: 'https://weather.cma.cn/',
    },
  })
  if (!res.ok) {
    throw new Error(`气象局接口 HTTP ${res.status}`)
  }
  const json = (await res.json()) as { code?: number; msg?: string; data?: T }
  if (json.code !== 0 && json.code !== undefined) {
    throw new Error(json.msg || '气象局接口返回错误')
  }
  const data = (json.data !== undefined ? json.data : json) as T
  cache.set(url, { at: Date.now(), data })
  return data
}

export async function searchStations(q: string, limit = 10) {
  const t = Date.now()
  const path = `/api/autocomplete?q=${encodeURIComponent(q)}&limit=${limit}&timestamp=${t}`
  const data = await cmaFetch<string[]>(path)
  return (data || []).map((line) => {
    const [id, name, en, country] = String(line).split('|')
    return { id, name, en, country }
  })
}

export async function getWeather(stationId: string): Promise<CmaWeatherResult> {
  const data = await cmaFetch<{
    location: CmaLocation
    daily: CmaDaily[]
    now: CmaNow | null
    lastUpdate?: string
  }>(`/api/weather/${encodeURIComponent(stationId)}`)

  let now = data.now || {}
  // 部分站 weather 接口 now 为空，补一次 /api/now
  if (now.temperature == null) {
    try {
      const n = await getNow(stationId)
      now = n.now || now
      if (!data.lastUpdate && n.lastUpdate) data.lastUpdate = n.lastUpdate
    } catch {
      /* ignore */
    }
  }

  return {
    location: data.location,
    now,
    daily: data.daily || [],
    lastUpdate: data.lastUpdate,
    source: 'cma',
  }
}

export async function getNow(stationId: string) {
  return cmaFetch<{
    location: CmaLocation
    now: CmaNow
    lastUpdate?: string
  }>(`/api/now/${encodeURIComponent(stationId)}`)
}

export function weatherIconUrl(code: number | string) {
  return `${CMA_BASE}/static/img/w/icon/w${code}.png`
}
