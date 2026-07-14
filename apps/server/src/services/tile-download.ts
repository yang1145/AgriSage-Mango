import fs from 'node:fs'
import path from 'node:path'
import { getTilesRoot } from '../lib/paths'
import { all, get, run } from '../db'

export interface BBox {
  west: number
  south: number
  east: number
  north: number
}

/** 高德矢量路网（WGS84 近似，国内可用；注意服务条款） */
const AMAP_TILE_URL =
  process.env.AMAP_TILE_URL ||
  'https://webrd0{s}.is.autonavi.com/appmaptile?lang=zh_cn&size=1&scale=1&style=8&x={x}&y={y}&z={z}'

const SUBS = ['1', '2', '3', '4']

function lon2tile(lon: number, z: number) {
  return Math.floor(((lon + 180) / 360) * Math.pow(2, z))
}

function lat2tile(lat: number, z: number) {
  const rad = (lat * Math.PI) / 180
  return Math.floor(
    ((1 - Math.log(Math.tan(rad) + 1 / Math.cos(rad)) / Math.PI) / 2) *
      Math.pow(2, z),
  )
}

function clampTile(n: number, z: number) {
  const max = Math.pow(2, z) - 1
  return Math.max(0, Math.min(max, n))
}

export function estimateTileCount(bbox: BBox, minZoom: number, maxZoom: number) {
  let total = 0
  for (let z = minZoom; z <= maxZoom; z++) {
    const x0 = clampTile(lon2tile(bbox.west, z), z)
    const x1 = clampTile(lon2tile(bbox.east, z), z)
    const y0 = clampTile(lat2tile(bbox.north, z), z)
    const y1 = clampTile(lat2tile(bbox.south, z), z)
    const minX = Math.min(x0, x1)
    const maxX = Math.max(x0, x1)
    const minY = Math.min(y0, y1)
    const maxY = Math.max(y0, y1)
    total += (maxX - minX + 1) * (maxY - minY + 1)
  }
  return total
}

function tileUrl(z: number, x: number, y: number) {
  const s = SUBS[(x + y) % SUBS.length]
  return AMAP_TILE_URL.replace('{s}', s)
    .replace('{z}', String(z))
    .replace('{x}', String(x))
    .replace('{y}', String(y))
}

async function downloadOne(url: string, filePath: string) {
  fs.mkdirSync(path.dirname(filePath), { recursive: true })
  if (fs.existsSync(filePath) && fs.statSync(filePath).size > 0) return true
  const res = await fetch(url, {
    headers: {
      'User-Agent': 'AgriSage-Mango/0.1 (local offline tiles)',
      Referer: 'https://www.amap.com/',
    },
  })
  if (!res.ok) return false
  const buf = Buffer.from(await res.arrayBuffer())
  fs.writeFileSync(filePath, buf)
  return true
}

const jobs = new Map<string, { cancelled: boolean }>()

export function cancelTileJob(packId: string) {
  const j = jobs.get(packId)
  if (j) j.cancelled = true
}

/** 后台下载选区瓦片到 data/tiles/{packId}/{z}/{x}/{y}.png */
export async function startTileDownload(opts: {
  packId: string
  ownerId: string
  bbox: BBox
  minZoom: number
  maxZoom: number
}) {
  const { packId, bbox } = opts
  let minZoom = Math.max(1, Math.min(18, opts.minZoom))
  let maxZoom = Math.max(minZoom, Math.min(16, opts.maxZoom))

  // 硬限制：防止误选过大区域
  let count = estimateTileCount(bbox, minZoom, maxZoom)
  while (count > 8000 && maxZoom > minZoom) {
    maxZoom -= 1
    count = estimateTileCount(bbox, minZoom, maxZoom)
  }
  if (count > 8000) {
    throw new Error('选区瓦片过多（>8000），请缩小范围或降低最大缩放级别')
  }

  const root = path.join(getTilesRoot(), packId)
  fs.mkdirSync(root, { recursive: true })

  run(
    `UPDATE map_tile_packs SET path = ?, min_zoom = ?, max_zoom = ?, west = ?, south = ?, east = ?, north = ?,
     status = 'downloading', progress = 0, tile_count = ?, source = 'amap' WHERE id = ?`,
    [
      root,
      minZoom,
      maxZoom,
      bbox.west,
      bbox.south,
      bbox.east,
      bbox.north,
      count,
      packId,
    ],
  )

  const job = { cancelled: false }
  jobs.set(packId, job)

  // 异步执行，不阻塞请求
  void (async () => {
    let done = 0
    let failed = 0
    try {
      for (let z = minZoom; z <= maxZoom; z++) {
        if (job.cancelled) break
        const x0 = clampTile(lon2tile(bbox.west, z), z)
        const x1 = clampTile(lon2tile(bbox.east, z), z)
        const y0 = clampTile(lat2tile(bbox.north, z), z)
        const y1 = clampTile(lat2tile(bbox.south, z), z)
        const minX = Math.min(x0, x1)
        const maxX = Math.max(x0, x1)
        const minY = Math.min(y0, y1)
        const maxY = Math.max(y0, y1)

        for (let x = minX; x <= maxX; x++) {
          for (let y = minY; y <= maxY; y++) {
            if (job.cancelled) break
            const file = path.join(root, String(z), String(x), `${y}.png`)
            const ok = await downloadOne(tileUrl(z, x, y), file)
            if (ok) done++
            else failed++
            if ((done + failed) % 20 === 0) {
              const progress = Math.min(99, ((done + failed) / count) * 100)
              run('UPDATE map_tile_packs SET progress = ?, tile_count = ? WHERE id = ?', [
                progress,
                done,
                packId,
              ])
            }
            // 轻微限速，降低被封风险
            await new Promise((r) => setTimeout(r, 40))
          }
        }
      }

      if (job.cancelled) {
        run(
          `UPDATE map_tile_packs SET status = 'cancelled', progress = ?, tile_count = ? WHERE id = ?`,
          [((done + failed) / count) * 100, done, packId],
        )
      } else {
        run(
          `UPDATE map_tile_packs SET status = 'ready', progress = 100, tile_count = ? WHERE id = ?`,
          [done, packId],
        )
      }
    } catch (e) {
      console.error('[tile-download]', e)
      run(
        `UPDATE map_tile_packs SET status = 'error', notes = ? WHERE id = ?`,
        [e instanceof Error ? e.message : '下载失败', packId],
      )
    } finally {
      jobs.delete(packId)
    }
  })()

  return { packId, estimated: count, minZoom, maxZoom, root }
}

export function resolveTileFile(packId: string, z: string, x: string, y: string) {
  const pack = get<{ path: string; status: string }>(
    'SELECT path, status FROM map_tile_packs WHERE id = ?',
    [packId],
  )
  if (!pack?.path) return null
  const file = path.join(pack.path, z, x, `${y}.png`)
  if (!fs.existsSync(file)) return null
  return file
}

export function getEnabledPack(ownerId: string) {
  return get<Record<string, unknown>>(
    `SELECT * FROM map_tile_packs WHERE owner_id = ? AND enabled = 1 ORDER BY created_at DESC LIMIT 1`,
    [ownerId],
  )
}

export function listPacks(ownerId: string) {
  return all<Record<string, unknown>>(
    'SELECT * FROM map_tile_packs WHERE owner_id = ? ORDER BY created_at DESC',
    [ownerId],
  )
}
