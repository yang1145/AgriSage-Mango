import { Hono } from 'hono'
import { z } from 'zod'
import { all, get, run } from '../db'
import { mapMedia } from '../db/mappers'
import type { MediaRow } from '../db/types'
import { badRequest } from '../lib/errors'
import { newId } from '../lib/id'
import { requireAuth, type AuthVariables } from '../middleware/auth'

const bodySchema = z.object({
  plotId: z.string().optional().nullable(),
  seasonId: z.string().optional().nullable(),
  phenologyId: z.string().optional().nullable(),
  title: z.string().min(1),
  takenAt: z.string().min(1),
  annotations: z.array(z.string()).optional().nullable(),
  url: z.string().optional().nullable(),
  notes: z.string().optional().nullable(),
})

export const mediaRoutes = new Hono<{ Variables: AuthVariables }>()
mediaRoutes.use('*', requireAuth)

mediaRoutes.get('/', (c) => {
  const ownerId = c.get('userId')
  const plotId = c.req.query('plotId')
  let rows = all<MediaRow>(
    'SELECT * FROM media_assets WHERE owner_id = ? ORDER BY taken_at DESC',
    [ownerId],
  )
  if (plotId) rows = rows.filter((r) => r.plot_id === plotId)
  const items = rows.map(mapMedia)
  return c.json({ items, total: items.length })
})

mediaRoutes.post('/', async (c) => {
  const ownerId = c.get('userId')
  const body = bodySchema.safeParse(await c.req.json())
  if (!body.success) throw badRequest('影像参数不正确')

  const id = newId('media')
  run(
    `INSERT INTO media_assets (
      id, owner_id, plot_id, season_id, phenology_id, title, taken_at, annotations_json, url, notes
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      id,
      ownerId,
      body.data.plotId ?? null,
      body.data.seasonId ?? null,
      body.data.phenologyId ?? null,
      body.data.title,
      body.data.takenAt,
      body.data.annotations ? JSON.stringify(body.data.annotations) : null,
      body.data.url ?? null,
      body.data.notes ?? null,
    ],
  )

  const row = get<MediaRow>('SELECT * FROM media_assets WHERE id = ?', [id])!
  return c.json(mapMedia(row), 201)
})
