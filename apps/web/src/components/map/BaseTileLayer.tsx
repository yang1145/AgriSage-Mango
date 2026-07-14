import { TileLayer } from 'react-leaflet'
import { useQuery } from '@tanstack/react-query'
import {
  AMAP_ATTRIBUTION,
  AMAP_TILE_SUBDOMAINS,
  AMAP_TILE_URL,
} from './mapConfig'
import { systemApi } from '@/api/modules'

/** 默认高德在线；若启用离线包则走本地瓦片服务 */
export function BaseTileLayer() {
  const active = useQuery({
    queryKey: ['map-active'],
    queryFn: () => systemApi.getActiveMap(),
    staleTime: 30_000,
  })

  const offline =
    active.data?.mode === 'offline' && active.data.tileUrlTemplate
      ? active.data.tileUrlTemplate
      : null

  if (offline) {
    return (
      <TileLayer
        attribution={`${AMAP_ATTRIBUTION} · 离线包`}
        url={offline}
        maxZoom={18}
        minZoom={3}
      />
    )
  }

  return (
    <TileLayer
      attribution={AMAP_ATTRIBUTION}
      url={AMAP_TILE_URL}
      subdomains={AMAP_TILE_SUBDOMAINS}
      maxZoom={18}
      minZoom={3}
    />
  )
}
