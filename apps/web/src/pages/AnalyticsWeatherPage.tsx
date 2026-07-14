import { useQuery } from '@tanstack/react-query'
import { Alert, Table, Tag } from 'antd'
import type { ColumnsType } from 'antd/es/table'
import type { WeatherSummary } from '@agri-sage/shared'
import { analyticsApi } from '@/api/modules'

export function AnalyticsWeatherPage() {
  const query = useQuery({
    queryKey: ['analytics-weather'],
    queryFn: () => analyticsApi.weather(),
  })

  const columns: ColumnsType<WeatherSummary> = [
    { title: '产区', dataIndex: 'region', width: 140 },
    { title: '月份', dataIndex: 'month', width: 80 },
    { title: '摘要', dataIndex: 'summary' },
    {
      title: '风险提示',
      dataIndex: 'riskHint',
      render: (v?: string) => (v ? <Tag color="orange">{v}</Tag> : '—'),
    },
    { title: '雨日', dataIndex: 'rainyDays', width: 70 },
    { title: '均温℃', dataIndex: 'avgTemp', width: 80 },
  ]

  return (
    <div>
      <div className="page-header">
        <div>
          <h1>气象辅助</h1>
          <p>主产区离线气象摘要 · 服务花期/膨果规则</p>
        </div>
      </div>
      <Alert
        type="info"
        showIcon
        style={{ marginBottom: 16, borderRadius: 12 }}
        message={query.data?.note || '断网可查；有网时可后续扩展在线接口'}
      />
      <div className="page-card">
        <Table
          rowKey="id"
          loading={query.isLoading}
          columns={columns}
          dataSource={query.data?.items ?? []}
          pagination={false}
        />
      </div>
    </div>
  )
}
