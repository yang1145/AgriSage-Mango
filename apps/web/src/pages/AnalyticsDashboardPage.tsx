import { useMemo } from 'react'
import { useQuery } from '@tanstack/react-query'
import { Col, Row, Statistic } from 'antd'
import ReactECharts from 'echarts-for-react'
import { farmWorkApi, plotApi } from '@/api/modules'
import { ChartCard } from '@/components/charts/ChartCard'
import {
  barOption,
  dualLineOption,
  farmWorkTypeCounts,
  harvestByDestination,
  harvestOutputTrend,
  maturityClassDistribution,
  pieOption,
  plotAreaByVariety,
  plotAreaRanking,
  plotStatusDistribution,
} from '@/utils/analytics'

export function AnalyticsDashboardPage() {
  const plotsQuery = useQuery({ queryKey: ['plots'], queryFn: () => plotApi.list() })
  const worksQuery = useQuery({ queryKey: ['farm-works'], queryFn: () => farmWorkApi.list() })

  const plots = plotsQuery.data?.items ?? []
  const works = worksQuery.data?.items ?? []
  const loading = plotsQuery.isLoading || worksQuery.isLoading

  const totalMu = plots.reduce((s, p) => s + p.areaMu, 0)
  const harvestWorks = works.filter((w) => w.type === 'harvest')
  const totalKg = harvestWorks.reduce((s, w) => s + Number(w.payload?.yieldKg || 0), 0)
  const totalValue = harvestWorks.reduce((s, w) => {
    if (w.payload?.outputValue) return s + Number(w.payload.outputValue)
    return s + Number(w.payload?.yieldKg || 0) * Number(w.payload?.unitPrice || 0)
  }, 0)
  const pestCount = works.filter((w) => w.type === 'pest').length
  const flowerCount = works.filter(
    (w) => w.type === 'flower_fruit' && w.payload?.action === 'flower_induction',
  ).length

  const charts = useMemo(
    () => ({
      status: plotStatusDistribution(plots),
      varietyArea: plotAreaByVariety(plots),
      maturity: maturityClassDistribution(plots),
      workTypes: farmWorkTypeCounts(works),
      dest: harvestByDestination(works),
      trend: harvestOutputTrend(works),
      ranking: plotAreaRanking(plots),
    }),
    [plots, works],
  )

  return (
    <div>
      <div className="page-header">
        <div>
          <h1>统计看板</h1>
          <p>基于本地已录数据的规则统计 · ECharts 可视化（非 AI）</p>
        </div>
      </div>

      <div className="stat-grid" style={{ marginBottom: 20 }}>
        <div className="stat-tile">
          <Statistic title="地块数" value={plots.length} loading={loading} />
        </div>
        <div className="stat-tile">
          <Statistic title="总面积(亩)" value={totalMu} precision={1} loading={loading} />
        </div>
        <div className="stat-tile">
          <Statistic title="采收产量(kg)" value={totalKg} precision={0} loading={loading} />
        </div>
        <div className="stat-tile">
          <Statistic
            title="采收产值(元)"
            value={totalValue}
            precision={0}
            loading={loading}
            valueStyle={{ color: '#f5a623' }}
          />
        </div>
        <div className="stat-tile">
          <Statistic title="病虫记录" value={pestCount} loading={loading} valueStyle={{ color: '#ef4444' }} />
        </div>
        <div className="stat-tile">
          <Statistic title="催花控梢" value={flowerCount} loading={loading} valueStyle={{ color: '#2d8a4e' }} />
        </div>
      </div>

      <Row gutter={[16, 16]}>
        <Col xs={24} lg={12}>
          <ChartCard title="地块状态占比" loading={loading} empty={!charts.status.length} height={300}>
            <ReactECharts option={pieOption(charts.status)} style={{ height: 300 }} />
          </ChartCard>
        </Col>
        <Col xs={24} lg={12}>
          <ChartCard title="熟期类型结构" subtitle="早 / 中 / 晚熟" loading={loading} empty={!charts.maturity.length} height={300}>
            <ReactECharts option={pieOption(charts.maturity)} style={{ height: 300 }} />
          </ChartCard>
        </Col>
        <Col xs={24} lg={12}>
          <ChartCard title="品种面积分布" subtitle="亩" loading={loading} empty={!charts.varietyArea.length} height={320}>
            <ReactECharts
              option={barOption(charts.varietyArea, { unit: '亩', color: '#2d8a4e' })}
              style={{ height: 320 }}
            />
          </ChartCard>
        </Col>
        <Col xs={24} lg={12}>
          <ChartCard title="地块面积排行" loading={loading} empty={!charts.ranking.length} height={320}>
            <ReactECharts
              option={barOption(charts.ranking, { unit: '亩', color: '#f5a623', horizontal: true })}
              style={{ height: 320 }}
            />
          </ChartCard>
        </Col>
        <Col xs={24} lg={12}>
          <ChartCard title="农事类型频次" loading={loading} empty={!works.length} height={300}>
            <ReactECharts option={barOption(charts.workTypes)} style={{ height: 300 }} />
          </ChartCard>
        </Col>
        <Col xs={24} lg={12}>
          <ChartCard title="鲜果 / 加工产量" loading={loading} empty={!charts.dest.length} height={300}>
            <ReactECharts option={pieOption(charts.dest, '去向')} style={{ height: 300 }} />
          </ChartCard>
        </Col>
        <Col xs={24}>
          <ChartCard
            title="采收产量与产值趋势"
            subtitle="按月"
            loading={loading}
            empty={!charts.trend.length}
            height={340}
          >
            <ReactECharts option={dualLineOption(charts.trend)} style={{ height: 340 }} />
          </ChartCard>
        </Col>
      </Row>
    </div>
  )
}
