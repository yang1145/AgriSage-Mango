import { useMemo, useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { Badge, Calendar, Card, List, Tag } from 'antd'
import type { Dayjs } from 'dayjs'
import dayjs from 'dayjs'
import { FARM_WORK_TYPES, type FarmWorkTypeKey } from '@agri-sage/shared'
import { analyticsApi } from '@/api/modules'

const typeColor: Record<string, string> = {
  phenology: 'green',
  farm_work: 'blue',
  harvest_window: 'gold',
}

const typeLabel: Record<string, string> = {
  phenology: '物候',
  farm_work: '农事',
  harvest_window: '采收窗',
}

export function AnalyticsCalendarPage() {
  const [month, setMonth] = useState(dayjs().format('YYYY-MM'))
  const [selected, setSelected] = useState(dayjs().format('YYYY-MM-DD'))

  const query = useQuery({
    queryKey: ['analytics-calendar', month],
    queryFn: () => analyticsApi.calendar(month),
  })

  const byDate = useMemo(() => {
    const map = new Map<string, NonNullable<typeof query.data>['items']>()
    for (const e of query.data?.items ?? []) {
      const list = map.get(e.date) || []
      list.push(e)
      map.set(e.date, list)
    }
    return map
  }, [query.data])

  const cellRender = (date: Dayjs) => {
    const key = date.format('YYYY-MM-DD')
    const items = byDate.get(key) || []
    if (!items.length) return null
    return (
      <ul style={{ listStyle: 'none', margin: 0, padding: 0 }}>
        {items.slice(0, 2).map((e) => (
          <li key={e.id}>
            <Badge
              color={typeColor[e.type] || 'gray'}
              text={<span style={{ fontSize: 11 }}>{e.title}</span>}
            />
          </li>
        ))}
        {items.length > 2 && (
          <li style={{ fontSize: 11, color: '#9ca3af' }}>+{items.length - 2}</li>
        )}
      </ul>
    )
  }

  const dayItems = byDate.get(selected) || []

  return (
    <div>
      <div className="page-header">
        <div>
          <h1>物候日历</h1>
          <p>物候打卡 · 农事 · 采收窗（按月）</p>
        </div>
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 320px', gap: 16 }}>
        <div className="page-card" style={{ padding: 12 }}>
          <Calendar
            fullscreen
            cellRender={cellRender}
            onSelect={(d) => setSelected(d.format('YYYY-MM-DD'))}
            onPanelChange={(d) => setMonth(d.format('YYYY-MM'))}
          />
        </div>
        <Card title={`${selected} 事项`} style={{ borderRadius: 16 }}>
          <List
            loading={query.isLoading}
            dataSource={dayItems}
            locale={{ emptyText: '当日无记录' }}
            renderItem={(item) => (
              <List.Item>
                <List.Item.Meta
                  title={
                    <span>
                      <Tag color={typeColor[item.type]}>{typeLabel[item.type] || item.type}</Tag>
                      {item.type === 'farm_work' && item.title in FARM_WORK_TYPES
                        ? FARM_WORK_TYPES[item.title as FarmWorkTypeKey]
                        : item.title}
                    </span>
                  }
                  description={`${item.plotName || ''} ${item.meta || ''}`}
                />
              </List.Item>
            )}
          />
        </Card>
      </div>
    </div>
  )
}
