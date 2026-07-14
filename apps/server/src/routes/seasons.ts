import { Hono } from 'hono'
import { z } from 'zod'
import { all, get, run } from '../db'
import { mapSeason } from '../db/mappers'
import type { PlotRow, SeasonRow } from '../db/types'
import { badRequest, notFound } from '../lib/errors'
import { newId } from '../lib/id'
import { requireAuth, type AuthVariables } from '../middleware/auth'

const bodySchema = z.object({
  plotId: z.string().min(1).optional(),
  name: z.string().min(1).optional(),
  startYear: z.number().int().optional(),
  endYear: z.number().int().optional(),
  targetYieldKg: z.number().optional().nullable(),
  maturityClass: z.string().optional().nullable(),
  harvestWindowStart: z.string().optional().nullable(),
  harvestWindowEnd: z.string().optional().nullable(),
  notes: z.string().optional().nullable(),
})

export const seasonRoutes = new Hono<{ Variables: AuthVariables }>()
seasonRoutes.use('*', requireAuth)

seasonRoutes.get('/', (c) => {
  const ownerId = c.get('userId')
  const plotId = c.req.query('plotId')
  let rows = all<SeasonRow>('SELECT * FROM seasons WHERE owner_id = ?', [ownerId])
  if (plotId) rows = rows.filter((r) => r.plot_id === plotId)
  const items = rows.map(mapSeason)
  return c.json({ items, total: items.length })
})

seasonRoutes.post('/', async (c) => {
  const ownerId = c.get('userId')
  const body = bodySchema.safeParse(await c.req.json())
  if (!body.success) throw badRequest('生产季参数不正确')
  if (!body.data.plotId) throw badRequest('plotId 必填')
  if (!body.data.name) throw badRequest('名称必填')

  const plot = get<PlotRow>('SELECT * FROM plots WHERE id = ? AND owner_id = ?', [
    body.data.plotId,
    ownerId,
  ])
  if (!plot) throw badRequest('地块不存在或无权限')

  const year = new Date().getFullYear()
  const id = newId('season')
  const d = body.data
  run(
    `INSERT INTO seasons (
      id, owner_id, plot_id, name, start_year, end_year, target_yield_kg,
      maturity_class, harvest_window_start, harvest_window_end, notes
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      id,
      ownerId,
      d.plotId,
      d.name,
      d.startYear ?? year,
      d.endYear ?? year + 1,
      d.targetYieldKg ?? null,
      d.maturityClass ?? null,
      d.harvestWindowStart ?? null,
      d.harvestWindowEnd ?? null,
      d.notes ?? null,
    ],
  )

  const row = get<SeasonRow>('SELECT * FROM seasons WHERE id = ?', [id])!
  return c.json(mapSeason(row), 201)
})

seasonRoutes.get('/:id', (c) => {
  const ownerId = c.get('userId')
  const id = c.req.param('id')
  const row = get<SeasonRow>('SELECT * FROM seasons WHERE id = ? AND owner_id = ?', [
    id,
    ownerId,
  ])
  if (!row) throw notFound('生产季不存在')
  return c.json(mapSeason(row))
})
