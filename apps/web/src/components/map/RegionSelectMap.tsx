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
        west: sw.lng,
        south: sw.lat,
        east: ne.lng,
        north: ne.lat,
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

export function RegionSelectMap({ value, onChange, height = 420 }: RegionSelectMapProps) {
  const bounds =
    value &&
    ([
      [value.south, value.west],
      [value.north, value.east],
    ] as [[number, number], [number, number]])

  return (
    <div style={{ height, borderRadius: 12, overflow: 'hidden', border: '1px solid #e5e7eb' }}>
      <MapContainer
        center={DEFAULT_MAP_CENTER}
        zoom={DEFAULT_MAP_ZOOM}
        style={{ height: '100%', width: '100%' }}
        scrollWheelZoom
      >
        <TileLayer
          attribution={AMAP_ATTRIBUTION}
          url={AMAP_TILE_URL}
          subdomains={AMAP_TILE_SUBDOMAINS}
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
