import { useEffect, useMemo } from 'react'
import { MapContainer, Polygon, Popup, useMap } from 'react-leaflet'
import type { Plot } from '@agri-sage/shared'
import { PLOT_STATUS } from '@agri-sage/shared'
import { BaseTileLayer } from './BaseTileLayer'
import { InvalidateSize } from './InvalidateSize'
import {
  DEFAULT_MAP_CENTER,
  DEFAULT_MAP_ZOOM,
  PLOT_STATUS_COLORS,
  boundsFromPlots,
} from './mapConfig'
import 'leaflet/dist/leaflet.css'

function FitBounds({ plots }: { plots: Plot[] }) {
  const map = useMap()
  const bounds = useMemo(() => boundsFromPlots(plots), [plots])
  useEffect(() => {
    if (bounds) {
      map.fitBounds(bounds, { padding: [28, 28], maxZoom: 15 })
    }
  }, [map, bounds])
  return null
}

interface PlotsMapProps {
  plots: Plot[]
  height?: number | string
  onSelect?: (plot: Plot) => void
}

export function PlotsMap({ plots, height = 360, onSelect }: PlotsMapProps) {
  const withBoundary = plots.filter((p) => p.boundary && p.boundary.length >= 3)

  return (
    <div
      style={{
        height,
        width: '100%',
        borderRadius: 16,
        overflow: 'hidden',
        border: '1px solid #e5e7eb',
        position: 'relative',
        zIndex: 0,
      }}
    >
      <MapContainer
        center={DEFAULT_MAP_CENTER}
        zoom={DEFAULT_MAP_ZOOM}
        style={{ height: '100%', width: '100%', minHeight: typeof height === 'number' ? height : 360 }}
        scrollWheelZoom
      >
        <InvalidateSize deps={[plots.length]} />
        <BaseTileLayer />
        <FitBounds plots={withBoundary} />
        {withBoundary.map((p) => (
          <Polygon
            key={p.id}
            positions={p.boundary!}
            pathOptions={{
              color: PLOT_STATUS_COLORS[p.status] || '#2d8a4e',
              weight: 2,
              fillOpacity: 0.28,
            }}
            eventHandlers={{
              click: () => onSelect?.(p),
            }}
          >
            <Popup>
              <div style={{ minWidth: 140 }}>
                <strong>{p.name}</strong>
                <div style={{ fontSize: 12, marginTop: 4 }}>
                  {PLOT_STATUS[p.status]} · {p.areaMu} 亩
                  {p.variety ? ` · ${p.variety}` : ''}
                </div>
              </div>
            </Popup>
          </Polygon>
        ))}
      </MapContainer>
    </div>
  )
}
