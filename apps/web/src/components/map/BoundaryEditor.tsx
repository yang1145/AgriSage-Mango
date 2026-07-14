import { useEffect, useRef } from 'react'
import { MapContainer, Polygon, useMap } from 'react-leaflet'
import L from 'leaflet'
import 'leaflet/dist/leaflet.css'
import 'leaflet-draw/dist/leaflet.draw.css'
import 'leaflet-draw'
import { BaseTileLayer } from './BaseTileLayer'
import { InvalidateSize } from './InvalidateSize'
import { DEFAULT_MAP_CENTER, DEFAULT_MAP_ZOOM, polygonAreaMu } from './mapConfig'

interface BoundaryEditorProps {
  value?: [number, number][]
  onChange?: (boundary: [number, number][], areaMu: number) => void
  height?: number
  readOnly?: boolean
}

function DrawControl({
  value,
  onChange,
  readOnly,
}: {
  value?: [number, number][]
  onChange?: (boundary: [number, number][], areaMu: number) => void
  readOnly?: boolean
}) {
  const map = useMap()
  const drawn = useRef<L.FeatureGroup | null>(null)
  const onChangeRef = useRef(onChange)
  onChangeRef.current = onChange

  useEffect(() => {
    const fg = new L.FeatureGroup()
    drawn.current = fg
    map.addLayer(fg)

    if (value && value.length >= 3) {
      const poly = L.polygon(value, {
        color: '#2d8a4e',
        weight: 2,
        fillOpacity: 0.25,
      })
      fg.addLayer(poly)
      map.fitBounds(poly.getBounds(), { padding: [24, 24] })
    }

    if (readOnly) {
      return () => {
        map.removeLayer(fg)
      }
    }

    // leaflet-draw
    const Draw = (L as unknown as { Control: { Draw: new (o: unknown) => L.Control } }).Control.Draw
    const DrawEvent = (L as unknown as { Draw: { Event: { CREATED: string; EDITED: string; DELETED: string } } }).Draw.Event

    const drawControl = new Draw({
      position: 'topright',
      draw: {
        polygon: {
          allowIntersection: false,
          showArea: true,
          shapeOptions: { color: '#2d8a4e', weight: 2 },
        },
        polyline: false,
        rectangle: false,
        circle: false,
        marker: false,
        circlemarker: false,
      },
      edit: {
        featureGroup: fg,
        remove: true,
      },
    })
    map.addControl(drawControl)

    const emit = () => {
      const layers = fg.getLayers()
      if (!layers.length) {
        onChangeRef.current?.([], 0)
        return
      }
      const layer = layers[layers.length - 1] as L.Polygon
      const latlngs = (layer.getLatLngs()[0] as L.LatLng[]) || []
      const boundary = latlngs.map((ll) => [ll.lat, ll.lng] as [number, number])
      onChangeRef.current?.(boundary, polygonAreaMu(boundary))
    }

    const onCreated = (e: L.LeafletEvent) => {
      const layer = (e as unknown as { layer: L.Layer }).layer
      fg.clearLayers()
      fg.addLayer(layer)
      emit()
    }

    map.on(DrawEvent.CREATED, onCreated)
    map.on(DrawEvent.EDITED, emit)
    map.on(DrawEvent.DELETED, () => onChangeRef.current?.([], 0))

    return () => {
      map.removeControl(drawControl)
      map.removeLayer(fg)
      map.off(DrawEvent.CREATED, onCreated)
      map.off(DrawEvent.EDITED, emit)
      map.off(DrawEvent.DELETED)
    }
  }, [map, readOnly, value])

  return null
}

export function BoundaryEditor({
  value,
  onChange,
  height = 360,
  readOnly,
}: BoundaryEditorProps) {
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
        center={value && value.length ? value[0] : DEFAULT_MAP_CENTER}
        zoom={DEFAULT_MAP_ZOOM}
        style={{ height: '100%', width: '100%', minHeight: height }}
        scrollWheelZoom
      >
        <InvalidateSize deps={[height, readOnly, value?.length]} />
        <BaseTileLayer />
        <DrawControl value={value} onChange={onChange} readOnly={readOnly} />
        {readOnly && value && value.length >= 3 && (
          <Polygon
            positions={value}
            pathOptions={{ color: '#2d8a4e', weight: 2, fillOpacity: 0.25 }}
          />
        )}
      </MapContainer>
    </div>
  )
}
