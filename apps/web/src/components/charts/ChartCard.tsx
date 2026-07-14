import type { ReactNode } from 'react'
import { Card, Empty, Spin } from 'antd'

interface ChartCardProps {
  title: string
  subtitle?: string
  loading?: boolean
  empty?: boolean
  extra?: ReactNode
  height?: number
  children: ReactNode
}

export function ChartCard({
  title,
  subtitle,
  loading,
  empty,
  extra,
  height = 300,
  children,
}: ChartCardProps) {
  return (
    <Card
      title={
        <div>
          <div style={{ fontWeight: 600 }}>{title}</div>
          {subtitle && (
            <div style={{ fontSize: 12, fontWeight: 400, color: '#6b7280', marginTop: 2 }}>
              {subtitle}
            </div>
          )}
        </div>
      }
      extra={extra}
      style={{ borderRadius: 16, border: '1px solid #e5e7eb', height: '100%' }}
      styles={{ body: { minHeight: height } }}
    >
      {loading ? (
        <div style={{ height, display: 'grid', placeItems: 'center' }}>
          <Spin tip="加载中…" />
        </div>
      ) : empty ? (
        <div style={{ height, display: 'grid', placeItems: 'center' }}>
          <Empty description="暂无数据" />
        </div>
      ) : (
        children
      )}
    </Card>
  )
}
