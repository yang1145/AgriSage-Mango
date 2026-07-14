import { useQuery } from '@tanstack/react-query'
import { Col, Row, Statistic } from 'antd'
import ReactECharts from 'echarts-for-react'
import { salesApi } from '@/api/modules'
import { ChartCard } from '@/components/charts/ChartCard'
import { barOption, dualLineOption, pieOption } from '@/utils/analytics'

export function SalesReportsPage() {
  const query = useQuery({ queryKey: ['sales-report'], queryFn: () => salesApi.report() })
  const r = query.data

  const destData = (r?.byDestination ?? []).map((d) => ({
    name: d.name,
    value: d.weightKg,
  }))
  const varData = (r?.byVariety ?? []).map((d) => ({
    name: d.name,
    value: d.amount,
  }))
  const monthly = (r?.monthly ?? []).map((m) => ({
    month: m.month,
    kg: m.weightKg,
    value: m.amount,
  }))

  return (
    <div>
      <div className="page-header">
        <div>
          <h1>经营报表</h1>
          <p>批次产量产值 · 回款 · 品种/去向结构</p>
        </div>
      </div>
      <div className="stat-grid" style={{ marginBottom: 20 }}>
        <div className="stat-tile">
          <Statistic title="批次重量(kg)" value={r?.totalWeightKg ?? 0} loading={query.isLoading} />
        </div>
        <div className="stat-tile">
          <Statistic title="批次产值(元)" value={r?.totalAmount ?? 0} loading={query.isLoading} />
        </div>
        <div className="stat-tile">
          <Statistic title="批次数" value={r?.batchCount ?? 0} loading={query.isLoading} />
        </div>
        <div className="stat-tile">
          <Statistic title="订单数" value={r?.orderCount ?? 0} loading={query.isLoading} />
        </div>
        <div className="stat-tile">
          <Statistic
            title="已回款(元)"
            value={r?.paidAmount ?? 0}
            loading={query.isLoading}
            valueStyle={{ color: '#2d8a4e' }}
          />
        </div>
      </div>
      <Row gutter={[16, 16]}>
        <Col xs={24} lg={12}>
          <ChartCard title="去向产量" loading={query.isLoading} empty={!destData.length} height={300}>
            <ReactECharts option={pieOption(destData)} style={{ height: 300 }} />
          </ChartCard>
        </Col>
        <Col xs={24} lg={12}>
          <ChartCard title="品种产值" loading={query.isLoading} empty={!varData.length} height={300}>
            <ReactECharts
              option={barOption(varData, { unit: '元', color: '#f5a623' })}
              style={{ height: 300 }}
            />
          </ChartCard>
        </Col>
        <Col xs={24}>
          <ChartCard title="月度产量产值" loading={query.isLoading} empty={!monthly.length} height={320}>
            <ReactECharts option={dualLineOption(monthly)} style={{ height: 320 }} />
          </ChartCard>
        </Col>
      </Row>
    </div>
  )
}
