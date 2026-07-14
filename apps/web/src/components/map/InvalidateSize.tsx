import { useEffect } from 'react'
import { useMap } from 'react-leaflet'

/** Modal / 折叠面板内地图必须在布局稳定后 invalidateSize，否则整片灰屏 */
export function InvalidateSize({ deps = [] as unknown[] }: { deps?: unknown[] }) {
  const map = useMap()

  useEffect(() => {
    const run = () => {
      map.invalidateSize({ animate: false })
    }
    run()
    const t1 = window.setTimeout(run, 50)
    const t2 = window.setTimeout(run, 200)
    const t3 = window.setTimeout(run, 400)
    window.addEventListener('resize', run)
    return () => {
      window.clearTimeout(t1)
      window.clearTimeout(t2)
      window.clearTimeout(t3)
      window.removeEventListener('resize', run)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [map, ...deps])

  return null
}
