import { Hono } from 'hono'
import { z } from 'zod'
import { all, get, run } from '../db'
import { mapFarmWork } from '../db/mappers'
import type { FarmWorkRow, PlotRow } from '../db/types'
import { badRequest } from '../lib/errors'
import { newId, nowIso } from '../lib/id'
import { requireAuth, type AuthVariables } from '../middleware/auth'

const bodySchema = z.object({
  plotId: z.string().min(1),
  seasonId: z.string().optional().nullable(),
  type: z.string().min(1),
  date: z.string().min(1),
  payload: z.record(z.unknown()).optional(),
  notes: z.string().optional().nullable(),
})

export const farmWorkRoutes = new Hono<{ Variables: AuthVariables }>()
farmWorkRoutes.use('*', requireAuth)

farmWorkRoutes.get('/', (c) => {
  const ownerId = c.get('userId')
  const plotId = c.req.query('plotId')
  const type = c.req.query('type')

  let rows = all<FarmWorkRow>(
    'SELECT * FROM farm_works WHERE owner_id = ? ORDER BY date DESC',
    [ownerId],
  )
  if (plotId) rows = rows.filter((r) => r.plot_id === plotId)
  if (type) rows = rows.filter((r) => r.type === type)

  const items = rows.map(mapFarmWork)
  return c.json({ items, total: items.length })
})

farmWorkRoutes.post('/', async (c) => {
  const ownerId = c.get('userId')
  const body = bodySchema.safeParse(await c.req.json())
  if (!body.success) throw badRequest('农事参数不正确')

  const plot = get<PlotRow>('SELECT * FROM plots WHERE id = ? AND owner_id = ?', [
    body.data.plotId,
    ownerId,
  ])
  if (!plot) throw badRequest('地块不存在或无权限')

  const id = newId('fw')
  const createdAt = nowIso()
  run(
    `INSERT INTO farm_works (
      id, owner_id, plot_id, season_id, type, date, payload_json, notes, created_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      id,
      ownerId,
      body.data.plotId,
      body.data.seasonId ?? null,
      body.data.type,
      body.data.date,
      JSON.stringify(body.data.payload || {}),
      body.data.notes ?? null,
      createdAt,
    ],
  )

  const row = get<FarmWorkRow>('SELECT * FROM farm_works WHERE id = ?', [id])!
  return c.json(mapFarmWork(row), 201)
})
