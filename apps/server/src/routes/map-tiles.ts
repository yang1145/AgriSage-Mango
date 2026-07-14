import fs from 'node:fs'
import { Hono } from 'hono'
import { z } from 'zod'
import { get, run } from '../db'
import { badRequest, notFound } from '../lib/errors'
import { newId, nowIso } from '../lib/id'
import { requireAuth, type AuthVariables } from '../middleware/auth'
import {
  cancelTileJob,
  estimateTileCount,
  getEnabledPack,
  listPacks,
  resolveTileFile,
  startTileDownload,
} from '../services/tile-download'

export const mapTileRoutes = new Hono<{ Variables: AuthVariables }>()

function mapPack(row: Record<string, unknown>) {
  return {
    id: row.id as string,
    name: row.name as string,
    path: row.path as string,
    enabled: Boolean(row.enabled),
    notes: (row.notes as string) || undefined,
    createdAt: row.created_at as string,
    minZoom: row.min_zoom != null ? Number(row.min_zoom) : undefined,
    maxZoom: row.max_zoom != null ? Number(row.max_zoom) : undefined,
    west: row.west != null ? Number(row.west) : undefined,
    south: row.south != null ? Number(row.south) : undefined,
    east: row.east != null ? Number(row.east) : undefined,
    north: row.north != null ? Number(row.north) : undefined,
    status: (row.status as string) || 'ready',
    progress: row.progress != null ? Number(row.progress) : 100,
    tileCount: row.tile_count != null ? Number(row.tile_count) : 0,
    source: (row.source as string) || 'local',
  }
}

// 公开瓦片文件（地图图层需要无 CORS 认证头时用 token query）
mapTileRoutes.get('/tiles/:packId/:z/:x/:y.png', async (c) => {
  // 可选：?token= 校验，简化首期直接读文件（本地单机）
  const packId = c.req.param('packId')!
  const z = c.req.param('z')!
  const x = c.req.param('x')!
  const y = c.req.param('y')!
  const file = resolveTileFile(packId, z, x, y)
  if (!file) return c.body(null, 404)
  const buf = fs.readFileSync(file)
  return new Response(buf, {
    headers: {
      'Content-Type': 'image/png',
      'Cache-Control': 'public, max-age=86400',
    },
  })
})

const authed = new Hono<{ Variables: AuthVariables }>()
authed.use('*', requireAuth)

authed.get('/map-tiles', (c) => {
  const ownerId = c.get('userId')
  const items = listPacks(ownerId).map(mapPack)
  return c.json({ items, total: items.length })
})

authed.get('/map-tiles/active', (c) => {
  const ownerId = c.get('userId')
  const row = getEnabledPack(ownerId)
  if (!row) return c.json({ pack: null, mode: 'online' as const })
  return c.json({
    pack: mapPack(row),
    mode: 'offline' as const,
    tileUrlTemplate: `/api/tiles/${row.id}/{z}/{x}/{y}.png`,
  })
})

authed.post('/map-tiles/estimate', async (c) => {
  const body = z
    .object({
      west: z.number(),
      south: z.number(),
      east: z.number(),
      north: z.number(),
      minZoom: z.number().int().min(1).max(18).default(11),
      maxZoom: z.number().int().min(1).max(16).default(15),
    })
    .safeParse(await c.req.json())
  if (!body.success) throw badRequest('参数不正确')
  const { west, south, east, north, minZoom, maxZoom } = body.data
  if (west >= east || south >= north) throw badRequest('选区范围无效')
  const count = estimateTileCount({ west, south, east, north }, minZoom, maxZoom)
  return c.json({
    tileCount: count,
    minZoom,
    maxZoom,
    tooLarge: count > 8000,
    message:
      count > 8000
        ? '瓦片过多，请缩小范围或降低 maxZoom'
        : `预计约 ${count} 张瓦片`,
  })
})

authed.post('/map-tiles/download', async (c) => {
  const ownerId = c.get('userId')
  const body = z
    .object({
      name: z.string().min(1),
      west: z.number(),
      south: z.number(),
      east: z.number(),
      north: z.number(),
      minZoom: z.number().int().min(1).max(18).default(11),
      maxZoom: z.number().int().min(1).max(16).default(14),
      enable: z.boolean().optional(),
      notes: z.string().optional().nullable(),
    })
    .safeParse(await c.req.json())
  if (!body.success) throw badRequest('下载参数不正确')
  const d = body.data
  if (d.west >= d.east || d.south >= d.north) throw badRequest('选区范围无效')

  const id = newId('tile')
  const createdAt = nowIso()
  run(
    `INSERT INTO map_tile_packs (
      id, owner_id, name, path, enabled, notes, created_at,
      min_zoom, max_zoom, west, south, east, north, status, progress, tile_count, source
    ) VALUES (?, ?, ?, ?, 0, ?, ?, ?, ?, ?, ?, ?, ?, 'pending', 0, 0, 'amap')`,
    [
      id,
      ownerId,
      d.name,
      '',
      d.notes ?? null,
      createdAt,
      d.minZoom,
      d.maxZoom,
      d.west,
      d.south,
      d.east,
      d.north,
    ],
  )

  try {
    const result = await startTileDownload({
      packId: id,
      ownerId,
      bbox: { west: d.west, south: d.south, east: d.east, north: d.north },
      minZoom: d.minZoom,
      maxZoom: d.maxZoom,
    })

    if (d.enable) {
      run('UPDATE map_tile_packs SET enabled = 0 WHERE owner_id = ?', [ownerId])
      run('UPDATE map_tile_packs SET enabled = 1 WHERE id = ?', [id])
    }

    const row = get<Record<string, unknown>>('SELECT * FROM map_tile_packs WHERE id = ?', [id])!
    return c.json({ pack: mapPack(row), job: result }, 201)
  } catch (e) {
    run('DELETE FROM map_tile_packs WHERE id = ?', [id])
    throw badRequest(e instanceof Error ? e.message : '启动下载失败')
  }
})

authed.post('/map-tiles/:id/cancel', (c) => {
  const ownerId = c.get('userId')
  const id = c.req.param('id')
  const row = get('SELECT id FROM map_tile_packs WHERE id = ? AND owner_id = ?', [
    id,
    ownerId,
  ])
  if (!row) throw notFound('瓦片包不存在')
  cancelTileJob(id)
  run(`UPDATE map_tile_packs SET status = 'cancelled' WHERE id = ?`, [id])
  return c.json({ ok: true })
})

authed.put('/map-tiles/:id', async (c) => {
  const ownerId = c.get('userId')
  const id = c.req.param('id')
  const existing = get<Record<string, unknown>>(
    'SELECT * FROM map_tile_packs WHERE id = ? AND owner_id = ?',
    [id, ownerId],
  )
  if (!existing) throw notFound('瓦片包不存在')
  const body = z
    .object({
      enabled: z.boolean().optional(),
      name: z.string().optional(),
      notes: z.string().optional().nullable(),
    })
    .safeParse(await c.req.json())
  if (!body.success) throw badRequest('参数不正确')

  if (body.data.enabled) {
    run('UPDATE map_tile_packs SET enabled = 0 WHERE owner_id = ?', [ownerId])
  }

  run('UPDATE map_tile_packs SET name = ?, enabled = ?, notes = ? WHERE id = ?', [
    body.data.name ?? existing.name,
    body.data.enabled === undefined
      ? existing.enabled
      : body.data.enabled
        ? 1
        : 0,
    body.data.notes === undefined ? existing.notes : body.data.notes,
    id,
  ])
  const row = get<Record<string, unknown>>('SELECT * FROM map_tile_packs WHERE id = ?', [id])!
  return c.json(mapPack(row))
})

authed.delete('/map-tiles/:id', (c) => {
  const ownerId = c.get('userId')
  const id = c.req.param('id')
  const existing = get<Record<string, unknown>>(
    'SELECT * FROM map_tile_packs WHERE id = ? AND owner_id = ?',
    [id, ownerId],
  )
  if (!existing) throw notFound('瓦片包不存在')
  cancelTileJob(id)
  const p = existing.path as string
  if (p && fs.existsSync(p) && p.includes('tiles')) {
    try {
      fs.rmSync(p, { recursive: true, force: true })
    } catch {
      /* ignore */
    }
  }
  run('DELETE FROM map_tile_packs WHERE id = ?', [id])
  return c.body(null, 204)
})

// 挂载：/map-tiles/* 鉴权路由 + 根级瓦片静态
mapTileRoutes.route('/', authed)
