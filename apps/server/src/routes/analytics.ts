import { Hono } from 'hono'
import { PHENOLOGY_STAGES } from '@agri-sage/shared'
import { all } from '../db'
import { evaluateRisks, setRiskStatus } from '../services/risk-engine'
import { badRequest } from '../lib/errors'
import { requireAuth, type AuthVariables } from '../middleware/auth'

export const analyticsRoutes = new Hono<{ Variables: AuthVariables }>()
analyticsRoutes.use('*', requireAuth)

analyticsRoutes.get('/risks', (c) => {
  const ownerId = c.get('userId')
  const status = c.req.query('status')
  let items = evaluateRisks(ownerId)
  if (status) items = items.filter((i) => i.status === status)
  else items = items.filter((i) => i.status === 'open')
  return c.json({ items, total: items.length })
})

analyticsRoutes.post('/risks/:id/status', async (c) => {
  const ownerId = c.get('userId')
  const id = c.req.param('id')
  const body = (await c.req.json().catch(() => ({}))) as { status?: string }
  if (!body.status || !['ignored', 'resolved', 'open'].includes(body.status)) {
    throw badRequest('status 需为 open/ignored/resolved')
  }
  setRiskStatus(ownerId, id, body.status)
  return c.json({ ok: true })
})

analyticsRoutes.get('/calendar', (c) => {
  const ownerId = c.get('userId')
  const month = c.req.query('month') // YYYY-MM
  const plots = all<{ id: string; name: string }>(
    'SELECT id, name FROM plots WHERE owner_id = ?',
    [ownerId],
  )
  const plotName = (id: string) => plots.find((p) => p.id === id)?.name

  const phenos = all<{
    id: string
    plot_id: string
    stage_key: string
    date: string
    notes: string | null
  }>('SELECT id, plot_id, stage_key, date, notes FROM phenology_logs WHERE owner_id = ?', [
    ownerId,
  ])

  const works = all<{
    id: string
    plot_id: string
    type: string
    date: string
    notes: string | null
  }>('SELECT id, plot_id, type, date, notes FROM farm_works WHERE owner_id = ?', [ownerId])

  const seasons = all<{
    id: string
    plot_id: string
    harvest_window_start: string | null
    harvest_window_end: string | null
    name: string
  }>(
    'SELECT id, plot_id, harvest_window_start, harvest_window_end, name FROM seasons WHERE owner_id = ?',
    [ownerId],
  )

  const stageLabel = (key: string) =>
    PHENOLOGY_STAGES.find((s) => s.key === key)?.label ?? key

  type Ev = {
    id: string
    date: string
    type: string
    title: string
    plotId?: string
    plotName?: string
    meta?: string
  }
  const events: Ev[] = []

  for (const p of phenos) {
    events.push({
      id: p.id,
      date: p.date,
      type: 'phenology',
      title: stageLabel(p.stage_key),
      plotId: p.plot_id,
      plotName: plotName(p.plot_id),
      meta: p.notes || undefined,
    })
  }
  for (const w of works) {
    events.push({
      id: w.id,
      date: w.date,
      type: 'farm_work',
      title: w.type,
      plotId: w.plot_id,
      plotName: plotName(w.plot_id),
      meta: w.notes || undefined,
    })
  }
  for (const s of seasons) {
    if (s.harvest_window_start) {
      events.push({
        id: `${s.id}-hs`,
        date: s.harvest_window_start,
        type: 'harvest_window',
        title: `${s.name} 采收窗开始`,
        plotId: s.plot_id,
        plotName: plotName(s.plot_id),
      })
    }
    if (s.harvest_window_end) {
      events.push({
        id: `${s.id}-he`,
        date: s.harvest_window_end,
        type: 'harvest_window',
        title: `${s.name} 采收窗结束`,
        plotId: s.plot_id,
        plotName: plotName(s.plot_id),
      })
    }
  }

  let items = events
  if (month) {
    items = events.filter((e) => e.date.startsWith(month))
  }
  items.sort((a, b) => a.date.localeCompare(b.date))
  return c.json({ items, total: items.length })
})

analyticsRoutes.get('/advice', (c) => {
  const stageKey = c.req.query('stageKey')
  let rows = all<{
    id: string
    stage_key: string
    title: string
    content: string
    tags_json: string | null
  }>('SELECT * FROM advice_templates')
  if (stageKey) rows = rows.filter((r) => r.stage_key === stageKey)

  const items = rows.map((r) => ({
    id: r.id,
    stageKey: r.stage_key,
    stageLabel: PHENOLOGY_STAGES.find((s) => s.key === r.stage_key)?.label,
    title: r.title,
    content: r.content,
    tags: r.tags_json ? (JSON.parse(r.tags_json) as string[]) : [],
  }))
  return c.json({ items, total: items.length })
})

analyticsRoutes.get('/weather', async (c) => {
  const region = c.req.query('region')
  const stationId = c.req.query('stationId') || '59211' // 默认百色

  let live: unknown = null
  let liveError: string | undefined
  try {
    const { getWeather, weatherIconUrl, DEFAULT_STATIONS } = await import(
      '../services/cma-weather'
    )
    const w = await getWeather(stationId)
    live = {
      ...w,
      iconBase: 'https://weather.cma.cn/static/img/w/icon/',
      weatherIconUrl: weatherIconUrl(w.daily[0]?.dayCode ?? 0),
      stations: DEFAULT_STATIONS,
    }
  } catch (e) {
    liveError = e instanceof Error ? e.message : '在线气象获取失败'
  }

  let rows = all<{
    id: string
    region: string
    month: string
    summary: string
    risk_hint: string | null
    rainy_days: number | null
    avg_temp: number | null
  }>('SELECT * FROM weather_summaries ORDER BY month')
  if (region) rows = rows.filter((r) => r.region.includes(region))

  const offline = rows.map((r) => ({
    id: r.id,
    region: r.region,
    month: r.month,
    summary: r.summary,
    riskHint: r.risk_hint ?? undefined,
    rainyDays: r.rainy_days ?? undefined,
    avgTemp: r.avg_temp ?? undefined,
  }))

  return c.json({
    live,
    liveError,
    offline,
    items: offline,
    total: offline.length,
    note: live
      ? '在线数据来自中国气象局 weather.cma.cn（经本地代理，缓存约15分钟）'
      : `在线不可用，已降级离线摘要${liveError ? `：${liveError}` : ''}`,
  })
})

analyticsRoutes.get('/weather/search', async (c) => {
  const q = c.req.query('q')?.trim()
  if (!q) return c.json({ items: [], total: 0 })
  try {
    const { searchStations } = await import('../services/cma-weather')
    const items = await searchStations(q, 12)
    return c.json({ items, total: items.length })
  } catch (e) {
    return c.json(
      {
        items: [],
        total: 0,
        message: e instanceof Error ? e.message : '搜索失败',
      },
      502,
    )
  }
})

analyticsRoutes.get('/weather/stations', async (c) => {
  const { DEFAULT_STATIONS } = await import('../services/cma-weather')
  return c.json({ items: DEFAULT_STATIONS, total: DEFAULT_STATIONS.length })
})
