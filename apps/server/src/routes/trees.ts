import { Hono } from 'hono'
import { z } from 'zod'
import { all, get, run } from '../db'
import { mapTree } from '../db/mappers'
import type { PlotRow, TreeRow } from '../db/types'
import { badRequest, notFound } from '../lib/errors'
import { newId } from '../lib/id'
import { requireAuth, type AuthVariables } from '../middleware/auth'

const bodySchema = z.object({
  plotId: z.string().min(1).optional(),
  code: z.string().optional().nullable(),
  variety: z.string().min(1).optional(),
  rootstock: z.string().optional().nullable(),
  isSeedling: z.boolean().optional(),
  plantDate: z.string().optional().nullable(),
  ageStage: z.string().optional().nullable(),
  rowSpacing: z.string().optional().nullable(),
  treeVigor: z.string().optional().nullable(),
  riskTags: z.array(z.string()).optional().nullable(),
  notes: z.string().optional().nullable(),
})

export const treeRoutes = new Hono<{ Variables: AuthVariables }>()
treeRoutes.use('*', requireAuth)

function assertPlotOwned(plotId: string, ownerId: string) {
  const plot = get<PlotRow>('SELECT * FROM plots WHERE id = ? AND owner_id = ?', [
    plotId,
    ownerId,
  ])
  if (!plot) throw badRequest('地块不存在或无权限')
}

treeRoutes.get('/', (c) => {
  const ownerId = c.get('userId')
  const plotId = c.req.query('plotId')

  let rows = all<TreeRow>('SELECT * FROM trees WHERE owner_id = ?', [ownerId])
  if (plotId) rows = rows.filter((r) => r.plot_id === plotId)

  const items = rows.map(mapTree)
  return c.json({ items, total: items.length })
})

treeRoutes.post('/', async (c) => {
  const ownerId = c.get('userId')
  const body = bodySchema.safeParse(await c.req.json())
  if (!body.success) throw badRequest('树体参数不正确')
  if (!body.data.plotId) throw badRequest('plotId 必填')
  if (!body.data.variety) throw badRequest('品种必填')

  assertPlotOwned(body.data.plotId, ownerId)

  const id = newId('tree')
  const d = body.data
  run(
    `INSERT INTO trees (
      id, owner_id, plot_id, code, variety, rootstock, is_seedling, plant_date,
      age_stage, row_spacing, tree_vigor, risk_tags_json, notes
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      id,
      ownerId,
      d.plotId,
      d.code ?? null,
      d.variety,
      d.rootstock ?? null,
      d.isSeedling ? 1 : 0,
      d.plantDate ?? null,
      d.ageStage ?? null,
      d.rowSpacing ?? null,
      d.treeVigor ?? null,
      d.riskTags ? JSON.stringify(d.riskTags) : null,
      d.notes ?? null,
    ],
  )

  const row = get<TreeRow>('SELECT * FROM trees WHERE id = ?', [id])!
  return c.json(mapTree(row), 201)
})

treeRoutes.put('/:id', async (c) => {
  const ownerId = c.get('userId')
  const id = c.req.param('id')
  const body = bodySchema.safeParse(await c.req.json())
  if (!body.success) throw badRequest('树体参数不正确')

  const existing = get<TreeRow>('SELECT * FROM trees WHERE id = ? AND owner_id = ?', [
    id,
    ownerId,
  ])
  if (!existing) throw notFound('树体不存在')

  if (body.data.plotId) assertPlotOwned(body.data.plotId, ownerId)

  const d = body.data
  run(
    `UPDATE trees SET
      plot_id = ?, code = ?, variety = ?, rootstock = ?, is_seedling = ?, plant_date = ?,
      age_stage = ?, row_spacing = ?, tree_vigor = ?, risk_tags_json = ?, notes = ?
     WHERE id = ?`,
    [
      d.plotId ?? existing.plot_id,
      d.code === undefined ? existing.code : d.code,
      d.variety ?? existing.variety,
      d.rootstock === undefined ? existing.rootstock : d.rootstock,
      d.isSeedling === undefined ? existing.is_seedling : d.isSeedling ? 1 : 0,
      d.plantDate === undefined ? existing.plant_date : d.plantDate,
      d.ageStage === undefined ? existing.age_stage : d.ageStage,
      d.rowSpacing === undefined ? existing.row_spacing : d.rowSpacing,
      d.treeVigor === undefined ? existing.tree_vigor : d.treeVigor,
      d.riskTags === undefined
        ? existing.risk_tags_json
        : d.riskTags
          ? JSON.stringify(d.riskTags)
          : null,
      d.notes === undefined ? existing.notes : d.notes,
      id,
    ],
  )

  const row = get<TreeRow>('SELECT * FROM trees WHERE id = ?', [id])!
  return c.json(mapTree(row))
})
