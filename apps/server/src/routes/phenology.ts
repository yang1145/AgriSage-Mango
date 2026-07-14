import { Hono } from 'hono'
import { z } from 'zod'
import { all, get, run } from '../db'
import { mapPhenology } from '../db/mappers'
import type { PhenoRow, SeasonRow } from '../db/types'
import { badRequest } from '../lib/errors'
import { newId } from '../lib/id'
import { requireAuth, type AuthVariables } from '../middleware/auth'

const bodySchema = z.object({
  seasonId: z.string().min(1),
  plotId: z.string().optional(),
  stageKey: z.string().min(1),
  date: z.string().min(1),
  flowerInduction: z.string().optional().nullable(),
  notes: z.string().optional().nullable(),
})

export const phenologyRoutes = new Hono<{ Variables: AuthVariables }>()
phenologyRoutes.use('*', requireAuth)

phenologyRoutes.get('/', (c) => {
  const ownerId = c.get('userId')
  const seasonId = c.req.query('seasonId')
  let rows = all<PhenoRow>('SELECT * FROM phenology_logs WHERE owner_id = ?', [ownerId])
  if (seasonId) rows = rows.filter((r) => r.season_id === seasonId)
  const items = rows.map(mapPhenology)
  return c.json({ items, total: items.length })
})

phenologyRoutes.post('/', async (c) => {
  const ownerId = c.get('userId')
  const body = bodySchema.safeParse(await c.req.json())
  if (!body.success) throw badRequest('物候参数不正确')

  const season = get<SeasonRow>(
    'SELECT * FROM seasons WHERE id = ? AND owner_id = ?',
    [body.data.seasonId, ownerId],
  )
  if (!season) throw badRequest('生产季不存在或无权限')

  const id = newId('ph')
  run(
    `INSERT INTO phenology_logs (
      id, owner_id, season_id, plot_id, stage_key, date, flower_induction, notes
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      id,
      ownerId,
      body.data.seasonId,
      body.data.plotId || season.plot_id,
      body.data.stageKey,
      body.data.date,
      body.data.flowerInduction ?? null,
      body.data.notes ?? null,
    ],
  )

  const row = get<PhenoRow>('SELECT * FROM phenology_logs WHERE id = ?', [id])!
  return c.json(mapPhenology(row), 201)
})
