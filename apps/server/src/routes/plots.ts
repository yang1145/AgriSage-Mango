import { Hono } from 'hono'
import { z } from 'zod'
import { all, get, run } from '../db'
import { mapPlot } from '../db/mappers'
import type { PlotRow } from '../db/types'
import { badRequest, notFound } from '../lib/errors'
import { newId, nowIso } from '../lib/id'
import { requireAuth, type AuthVariables } from '../middleware/auth'

const plotBodySchema = z.object({
  name: z.string().min(1).optional(),
  areaMu: z.number().nonnegative().optional(),
  status: z.string().optional(),
  variety: z.string().optional().nullable(),
  maturityClass: z.string().optional().nullable(),
  township: z.string().optional().nullable(),
  plantYear: z.number().int().optional().nullable(),
  soil: z.string().optional().nullable(),
  elevation: z.number().optional().nullable(),
  slope: z.string().optional().nullable(),
  irrigation: z.string().optional().nullable(),
  drainage: z.string().optional().nullable(),
  boundary: z.array(z.tuple([z.number(), z.number()])).optional().nullable(),
  treeCount: z.number().int().optional().nullable(),
  rowSpacing: z.string().optional().nullable(),
  notes: z.string().optional().nullable(),
})

export const plotRoutes = new Hono<{ Variables: AuthVariables }>()
plotRoutes.use('*', requireAuth)

plotRoutes.get('/', (c) => {
  const ownerId = c.get('userId')
  const keyword = c.req.query('keyword')?.trim()
  const status = c.req.query('status')?.trim()

  let rows = all<PlotRow>('SELECT * FROM plots WHERE owner_id = ? ORDER BY updated_at DESC', [
    ownerId,
  ])

  if (status) rows = rows.filter((r) => r.status === status)
  if (keyword) {
    const kw = keyword.toLowerCase()
    rows = rows.filter(
      (r) =>
        r.name.toLowerCase().includes(kw) ||
        (r.variety || '').toLowerCase().includes(kw) ||
        (r.township || '').toLowerCase().includes(kw),
    )
  }

  const items = rows.map(mapPlot)
  return c.json({ items, total: items.length })
})

plotRoutes.get('/:id', (c) => {
  const ownerId = c.get('userId')
  const id = c.req.param('id')
  const row = get<PlotRow>('SELECT * FROM plots WHERE id = ? AND owner_id = ?', [
    id,
    ownerId,
  ])
  if (!row) throw notFound('地块不存在')
  return c.json(mapPlot(row))
})

plotRoutes.post('/', async (c) => {
  const ownerId = c.get('userId')
  const body = plotBodySchema.safeParse(await c.req.json())
  if (!body.success) throw badRequest('地块参数不正确')
  if (!body.data.name) throw badRequest('地块名称必填')

  const now = nowIso()
  const id = newId('plot')
  const d = body.data

  run(
    `INSERT INTO plots (
      id, owner_id, name, area_mu, status, variety, maturity_class, township, plant_year,
      soil, elevation, slope, irrigation, drainage, boundary_json, tree_count, row_spacing, notes,
      created_at, updated_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      id,
      ownerId,
      d.name,
      d.areaMu ?? 0,
      d.status ?? 'idle',
      d.variety ?? null,
      d.maturityClass ?? null,
      d.township ?? null,
      d.plantYear ?? null,
      d.soil ?? null,
      d.elevation ?? null,
      d.slope ?? null,
      d.irrigation ?? null,
      d.drainage ?? null,
      d.boundary ? JSON.stringify(d.boundary) : null,
      d.treeCount ?? null,
      d.rowSpacing ?? null,
      d.notes ?? null,
      now,
      now,
    ],
  )

  const row = get<PlotRow>('SELECT * FROM plots WHERE id = ?', [id])!
  return c.json(mapPlot(row), 201)
})

plotRoutes.put('/:id', async (c) => {
  const ownerId = c.get('userId')
  const id = c.req.param('id')
  const body = plotBodySchema.safeParse(await c.req.json())
  if (!body.success) throw badRequest('地块参数不正确')

  const existing = get<PlotRow>('SELECT * FROM plots WHERE id = ? AND owner_id = ?', [
    id,
    ownerId,
  ])
  if (!existing) throw notFound('地块不存在')

  const d = body.data
  run(
    `UPDATE plots SET
      name = ?, area_mu = ?, status = ?, variety = ?, maturity_class = ?, township = ?,
      plant_year = ?, soil = ?, elevation = ?, slope = ?, irrigation = ?, drainage = ?,
      boundary_json = ?, tree_count = ?, row_spacing = ?, notes = ?, updated_at = ?
     WHERE id = ?`,
    [
      d.name ?? existing.name,
      d.areaMu ?? existing.area_mu,
      d.status ?? existing.status,
      d.variety === undefined ? existing.variety : d.variety,
      d.maturityClass === undefined ? existing.maturity_class : d.maturityClass,
      d.township === undefined ? existing.township : d.township,
      d.plantYear === undefined ? existing.plant_year : d.plantYear,
      d.soil === undefined ? existing.soil : d.soil,
      d.elevation === undefined ? existing.elevation : d.elevation,
      d.slope === undefined ? existing.slope : d.slope,
      d.irrigation === undefined ? existing.irrigation : d.irrigation,
      d.drainage === undefined ? existing.drainage : d.drainage,
      d.boundary === undefined
        ? existing.boundary_json
        : d.boundary
          ? JSON.stringify(d.boundary)
          : null,
      d.treeCount === undefined ? existing.tree_count : d.treeCount,
      d.rowSpacing === undefined ? existing.row_spacing : d.rowSpacing,
      d.notes === undefined ? existing.notes : d.notes,
      nowIso(),
      id,
    ],
  )

  const row = get<PlotRow>('SELECT * FROM plots WHERE id = ?', [id])!
  return c.json(mapPlot(row))
})

plotRoutes.delete('/:id', (c) => {
  const ownerId = c.get('userId')
  const id = c.req.param('id')
  const existing = get<PlotRow>('SELECT * FROM plots WHERE id = ? AND owner_id = ?', [
    id,
    ownerId,
  ])
  if (!existing) throw notFound('地块不存在')

  run('DELETE FROM plots WHERE id = ?', [id])
  return c.body(null, 204)
})
