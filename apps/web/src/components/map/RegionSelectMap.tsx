import { useEffect, useRef } from 'react'
import { MapContainer, Rectangle, TileLayer, useMap, useMapEvents } from 'react-leaflet'
import L from 'leaflet'
import 'leaflet/dist/leaflet.css'
import {
  AMAP_ATTRIBUTION,
  AMAP_TILE_SUBDOMAINS,
  AMAP_TILE_URL,
  DEFAULT_MAP_CENTER,
  DEFAULT_MAP_ZOOM,
} from './mapConfig'
import { InvalidateSize } from './InvalidateSize'

export interface RegionBBox {
  west: number
  south: number
  east: number
  north: number
}

interface RegionSelectMapProps {
  value?: RegionBBox | null
  onChange?: (bbox: RegionBBox) => void
  height?: number
  /** Modal 打开动画结束后再传 true，触发重新计算尺寸 */
  active?: boolean
}

function SelectHandler({
  onChange,
}: {
  onChange?: (bbox: RegionBBox) => void
}) {
  const map = useMap()
  const start = useRef<L.LatLng | null>(null)
  const rect = useRef<L.Rectangle | null>(null)

  useMapEvents({
    mousedown(e) {
      if (!e.originalEvent.shiftKey) return
      e.originalEvent.preventDefault()
      start.current = e.latlng
      if (rect.current) {
        map.removeLayer(rect.current)
        rect.current = null
      }
      map.dragging.disable()
    },
    mousemove(e) {
      if (!start.current) return
      const bounds = L.latLngBounds(start.current, e.latlng)
      if (!rect.current) {
        rect.current = L.rectangle(bounds, {
          color: '#f5a623',
          weight: 2,
          fillOpacity: 0.15,
        }).addTo(map)
      } else {
        rect.current.setBounds(bounds)
      }
    },
    mouseup(e) {
      if (!start.current) return
      const bounds = L.latLngBounds(start.current, e.latlng)
      start.current = null
      map.dragging.enable()
      if (rect.current) {
        map.removeLayer(rect.current)
        rect.current = null
      }
      const sw = bounds.getSouthWest()
      const ne = bounds.getNorthEast()
      if (Math.abs(sw.lat - ne.lat) < 0.001 || Math.abs(sw.lng - ne.lng) < 0.001) return
      onChange?.({
        west: Number(sw.lng.toFixed(6)),
        south: Number(sw.lat.toFixed(6)),
        east: Number(ne.lng.toFixed(6)),
        north: Number(ne.lat.toFixed(6)),
      })
    },
  })

  useEffect(() => {
    return () => {
      map.dragging.enable()
    }
  }, [map])

  return null
}

export function RegionSelectMap({
  value,
  onChange,
  height = 420,
  active = true,
}: RegionSelectMapProps) {
  const bounds =
    value &&
    ([
      [value.south, value.west],
      [value.north, value.east],
    ] as [[number, number], [number, number]])

  if (!active) {
    return (
      <div
        style={{
          height,
          borderRadius: 12,
          border: '1px solid #e5e7eb',
          background: '#f3f4f6',
          display: 'grid',
          placeItems: 'center',
          color: '#6b7280',
        }}
      >
        地图加载中…
      </div>
    )
  }

  return (
    <div
      style={{
        height,
        width: '100%',
        borderRadius: 12,
        overflow: 'hidden',
        border: '1px solid #e5e7eb',
        position: 'relative',
        zIndex: 0,
      }}
    >
      <MapContainer
        center={DEFAULT_MAP_CENTER}
        zoom={DEFAULT_MAP_ZOOM}
        style={{ height: '100%', width: '100%', minHeight: height }}
        scrollWheelZoom
      >
        <InvalidateSize deps={[active, height]} />
        <TileLayer
          attribution={AMAP_ATTRIBUTION}
          url={AMAP_TILE_URL}
          subdomains={AMAP_TILE_SUBDOMAINS}
          maxZoom={18}
          minZoom={3}
        />
        <SelectHandler onChange={onChange} />
        {bounds && (
          <Rectangle
            bounds={bounds}
            pathOptions={{ color: '#f5a623', weight: 2, fillOpacity: 0.15 }}
          />
        )}
      </MapContainer>
    </div>
  )
}
