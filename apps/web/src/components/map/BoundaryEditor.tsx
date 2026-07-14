import { useEffect, useRef } from 'react'
import { MapContainer, useMap } from 'react-leaflet'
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

function applyDrawChinese() {
  const drawLocal = (L as unknown as { drawLocal: Record<string, unknown> }).drawLocal
  if (!drawLocal) return

  Object.assign(drawLocal, {
    draw: {
      toolbar: {
        actions: {
          title: '取消绘制',
          text: '取消',
        },
        finish: {
          title: '完成绘制',
          text: '完成',
        },
        undo: {
          title: '删除上一个点',
          text: '撤销上一点',
        },
        buttons: {
          polyline: '绘制线',
          polygon: '绘制多边形',
          rectangle: '绘制矩形',
          circle: '绘制圆',
          marker: '放置标记',
          circlemarker: '圆形标记',
        },
      },
      handlers: {
        circle: {
          tooltip: { start: '点击并拖动绘制圆' },
          radius: '半径',
        },
        circlemarker: {
          tooltip: { start: '点击地图放置圆形标记' },
        },
        marker: {
          tooltip: { start: '点击地图放置标记' },
        },
        polygon: {
          tooltip: {
            start: '点击开始绘制地块边界',
            cont: '继续点击添加顶点',
            end: '点击起点闭合，或点击「完成」',
          },
        },
        polyline: {
          error: '<strong>错误:</strong> 边不能交叉',
          tooltip: {
            start: '点击开始绘制',
            cont: '继续点击添加顶点',
            end: '点击最后一个点结束',
          },
        },
        rectangle: {
          tooltip: { start: '点击并拖动绘制矩形' },
        },
        simpleshape: {
          tooltip: { end: '松开鼠标完成绘制' },
        },
      },
    },
    edit: {
      toolbar: {
        actions: {
          save: { title: '保存更改', text: '保存' },
          cancel: { title: '取消编辑，放弃更改', text: '取消' },
          clearAll: { title: '清除全部', text: '清除全部' },
        },
        buttons: {
          edit: '编辑图层',
          editDisabled: '没有可编辑图层',
          remove: '删除图层',
          removeDisabled: '没有可删除图层',
        },
      },
      handlers: {
        edit: {
          tooltip: {
            text: '拖动顶点或标记进行编辑',
            subtext: '点击「取消」撤销更改',
          },
        },
        remove: {
          tooltip: {
            text: '点击要删除的地块',
          },
        },
      },
    },
  })
}

function DrawControl({
  initialValue,
  onChange,
  readOnly,
}: {
  initialValue?: [number, number][]
  onChange?: (boundary: [number, number][], areaMu: number) => void
  readOnly?: boolean
}) {
  const map = useMap()
  const onChangeRef = useRef(onChange)
  onChangeRef.current = onChange
  // 只在挂载时用一次初始边界，避免绘制中因 value 变化重建控件
  const initialRef = useRef(initialValue)

  useEffect(() => {
    applyDrawChinese()

    const fg = new L.FeatureGroup()
    map.addLayer(fg)

    const seed = initialRef.current
    if (seed && seed.length >= 3) {
      const poly = L.polygon(seed, {
        color: '#2d8a4e',
        weight: 2,
        fillOpacity: 0.25,
      })
      fg.addLayer(poly)
      map.fitBounds(poly.getBounds(), { padding: [24, 24], maxZoom: 15 })
    }

    if (readOnly) {
      return () => {
        map.removeLayer(fg)
      }
    }

    type DrawCtor = new (o: unknown) => L.Control
    const Draw = (L as unknown as { Control: { Draw: DrawCtor } }).Control.Draw
    const DrawEvent = (
      L as unknown as {
        Draw: { Event: { CREATED: string; EDITED: string; DELETED: string } }
      }
    ).Draw.Event

    const drawControl = new Draw({
      position: 'topright',
      draw: {
        polygon: {
          allowIntersection: false,
          showArea: false,
          // 允许连续加点，不因外部 state 打断
          shapeOptions: { color: '#2d8a4e', weight: 2, fillOpacity: 0.25 },
          // 引导文案由 drawLocal 提供
          metric: true,
          feet: false,
          // 双击或点「完成」结束
          guidelineDistance: 20,
        },
        polyline: false,
        rectangle: true,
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

    const emitFromLayer = (layer: L.Polygon | L.Rectangle) => {
      const raw = layer.getLatLngs()
      const ring = (Array.isArray(raw[0]) ? raw[0] : raw) as L.LatLng[]
      const boundary = ring.map((ll) => [ll.lat, ll.lng] as [number, number])
      // 闭合：若首尾不同则不强制重复
      onChangeRef.current?.(boundary, polygonAreaMu(boundary))
    }

    const emit = () => {
      const layers = fg.getLayers()
      if (!layers.length) {
        onChangeRef.current?.([], 0)
        return
      }
      emitFromLayer(layers[layers.length - 1] as L.Polygon)
    }

    const onCreated = (e: L.LeafletEvent) => {
      const layer = (e as unknown as { layer: L.Layer }).layer
      fg.clearLayers()
      fg.addLayer(layer)
      emit()
    }

    const onEdited = () => emit()
    const onDeleted = () => onChangeRef.current?.([], 0)

    map.on(DrawEvent.CREATED, onCreated)
    map.on(DrawEvent.EDITED, onEdited)
    map.on(DrawEvent.DELETED, onDeleted)

    // 防止父级 Modal 抢走双击/点击
    const container = map.getContainer()
    container.style.touchAction = 'none'

    return () => {
      map.removeControl(drawControl)
      map.removeLayer(fg)
      map.off(DrawEvent.CREATED, onCreated)
      map.off(DrawEvent.EDITED, onEdited)
      map.off(DrawEvent.DELETED, onDeleted)
    }
    // 刻意不依赖 value/onChange，保证绘制过程不被打断
  }, [map, readOnly])

  return null
}

export function BoundaryEditor({
  value,
  onChange,
  height = 360,
  readOnly,
}: BoundaryEditorProps) {
  // 用 key 在外部「打开编辑 / 换地块」时重建地图，而不是每个点重建
  const mapKey = readOnly ? `ro-${value?.length ?? 0}` : 'edit'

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
        key={mapKey}
        center={value && value.length ? value[0] : DEFAULT_MAP_CENTER}
        zoom={DEFAULT_MAP_ZOOM}
        style={{ height: '100%', width: '100%', minHeight: height }}
        scrollWheelZoom
        doubleClickZoom={false}
      >
        <InvalidateSize deps={[height, readOnly]} />
        <BaseTileLayer />
        <DrawControl
          initialValue={value}
          onChange={onChange}
          readOnly={readOnly}
        />
      </MapContainer>
    </div>
  )
}
