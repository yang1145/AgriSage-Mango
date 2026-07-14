import {
  AMAP_ATTRIBUTION,
  AMAP_TILE_SUBDOMAINS,
  AMAP_TILE_URL,
  DEFAULT_MAP_CENTER,
  DEFAULT_MAP_ZOOM,
} from '@agri-sage/shared'

export { DEFAULT_MAP_CENTER, DEFAULT_MAP_ZOOM, AMAP_TILE_URL, AMAP_TILE_SUBDOMAINS, AMAP_ATTRIBUTION }

export const PLOT_STATUS_COLORS: Record<string, string> = {
  idle: '#9ca3af',
  young: '#3b82f6',
  fruiting: '#2d8a4e',
  harvesting: '#f5a623',
  fallow: '#94a3b8',
  risk: '#ef4444',
}

/** 球面多边形面积（亩），边界点 [lat, lng] */
export function polygonAreaMu(latlngs: [number, number][]): number {
  if (latlngs.length < 3) return 0
  const R = 6378137
  const toRad = (d: number) => (d * Math.PI) / 180
  let sum = 0
  for (let i = 0; i < latlngs.length; i++) {
    const [lat1, lon1] = latlngs[i]
    const [lat2, lon2] = latlngs[(i + 1) % latlngs.length]
    sum += toRad(lon2 - lon1) * (2 + Math.sin(toRad(lat1)) + Math.sin(toRad(lat2)))
  }
  const areaM2 = Math.abs((sum * R * R) / 2)
  // 1 亩 ≈ 666.67 m²
  return Number((areaM2 / 666.6667).toFixed(2))
}

export function boundsFromPlots(
  plots: { boundary?: [number, number][] }[],
): [[number, number], [number, number]] | null {
  const pts = plots.flatMap((p) => p.boundary || [])
  if (!pts.length) return null
  let minLat = pts[0][0]
  let maxLat = pts[0][0]
  let minLng = pts[0][1]
  let maxLng = pts[0][1]
  for (const [lat, lng] of pts) {
    minLat = Math.min(minLat, lat)
    maxLat = Math.max(maxLat, lat)
    minLng = Math.min(minLng, lng)
    maxLng = Math.max(maxLng, lng)
  }
  return [
    [minLat, minLng],
    [maxLat, maxLng],
  ]
}
