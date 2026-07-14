import { useMemo } from 'react'
import { useQuery } from '@tanstack/react-query'
import { Button, Col, Row, Space, Table, Tag } from 'antd'
import ReactECharts from 'echarts-for-react'
import { useNavigate } from 'react-router-dom'
import {
  FARM_WORK_TYPES,
  HARVEST_DESTINATIONS,
  MATURITY_CLASSES,
  PLOT_STATUS,
  type FarmWork,
  type MaturityClassKey,
  type Plot,
} from '@agri-sage/shared'
import type { ColumnsType } from 'antd/es/table'
import { farmWorkApi, plotApi } from '@/api/modules'
import { ChartCard } from '@/components/charts/ChartCard'
import { PlotsMap } from '@/components/map/PlotsMap'
import {
  barOption,
  dualLineOption,
  farmWorkTypeCounts,
  harvestByDestination,
  harvestOutputTrend,
  pieOption,
  plotStatusDistribution,
} from '@/utils/analytics'

const statusColor: Record<string, string> = {
  idle: 'default',
  young: 'blue',
  fruiting: 'green',
  harvesting: 'gold',
  fallow: 'default',
  risk: 'red',
}

export function OverviewPage() {
  const navigate = useNavigate()
  const plotsQuery = useQuery({ queryKey: ['plots'], queryFn: () => plotApi.list() })
  const worksQuery = useQuery({ queryKey: ['farm-works'], queryFn: () => farmWorkApi.list() })

  const plots = plotsQuery.data?.items ?? []
  const works = worksQuery.data?.items ?? []
  const totalMu = plots.reduce((s, p) => s + p.areaMu, 0)
  const riskCount = plots.filter((p) => p.status === 'risk').length
  const harvesting = plots.filter((p) => p.status === 'harvesting').length

  const harvestWorks = works.filter((w) => w.type === 'harvest')
  const freshKg = harvestWorks
    .filter((w) => w.payload?.destination === 'fresh')
    .reduce((s, w) => s + Number(w.payload?.yieldKg || 0), 0)
  const processKg = harvestWorks
    .filter((w) => w.payload?.destination === 'process')
    .reduce((s, w) => s + Number(w.payload?.yieldKg || 0), 0)

  const statusPie = useMemo(() => plotStatusDistribution(plots), [plots])
  const workBars = useMemo(() => farmWorkTypeCounts(works), [works])
  const destPie = useMemo(() => harvestByDestination(works), [works])
  const trend = useMemo(() => harvestOutputTrend(works), [works])

  const workColumns: ColumnsType<FarmWork> = [
    { title: '日期', dataIndex: 'date', width: 110 },
    {
      title: '类型',
      dataIndex: 'type',
      width: 100,
      render: (t: FarmWork['type']) => FARM_WORK_TYPES[t],
    },
    {
      title: '地块',
      dataIndex: 'plotId',
      render: (id: string) => plots.find((p) => p.id === id)?.name ?? id,
    },
    {
      title: '摘要',
      render: (_, row) => {
        if (row.type === 'harvest') {
          const dest = row.payload?.destination as keyof typeof HARVEST_DESTINATIONS | undefined
          return [
            row.payload?.yieldKg && `${row.payload.yieldKg}kg`,
            dest && HARVEST_DESTINATIONS[dest],
            row.payload?.brix && `糖度${row.payload.brix}`,
          ]
            .filter(Boolean)
            .join(' · ')
        }
        return (
          row.notes ||
          Object.entries(row.payload || {})
            .slice(0, 3)
            .map(([k, v]) => `${k}:${String(v)}`)
            .join(' · ')
        )
      },
    },
  ]

  const plotColumns: ColumnsType<Plot> = [
    { title: '地块', dataIndex: 'name' },
    { title: '面积(亩)', dataIndex: 'areaMu', width: 90 },
    { title: '品种', dataIndex: 'variety', width: 100 },
    {
      title: '熟期',
      dataIndex: 'maturityClass',
      width: 80,
      render: (v?: MaturityClassKey) => (v ? MATURITY_CLASSES[v] : '—'),
    },
    {
      title: '状态',
      dataIndex: 'status',
      width: 90,
      render: (s: Plot['status']) => (
        <Tag color={statusColor[s]}>{PLOT_STATUS[s]}</Tag>
      ),
    },
    {
      title: '操作',
      width: 80,
      render: (_, row) => (
        <Button type="link" onClick={() => navigate(`/plots/${row.id}`)}>
          详情
        </Button>
      ),
    },
  ]

  const loading = plotsQuery.isLoading || worksQuery.isLoading

  return (
    <div>
      <div className="page-header">
        <div>
          <h1>果园总览</h1>
          <p>实时对接本地后端 · ECharts 可视化</p>
        </div>
        <Space>
          <Button onClick={() => navigate('/analytics/dashboard')}>统计看板</Button>
          <Button onClick={() => navigate('/farm-works')}>记一笔农事</Button>
          <Button type="primary" onClick={() => navigate('/plots')}>
            地块建档
          </Button>
        </Space>
      </div>

      <div className="page-card" style={{ marginBottom: 20 }}>
        <div className="page-header" style={{ marginBottom: 12 }}>
          <div>
            <h1 style={{ fontSize: 18 }}>果园地图</h1>
            <p>高德底图 · 已绘界地块着色显示（风险地块红色）</p>
          </div>
        </div>
        <PlotsMap
          plots={plots}
          height={380}
          onSelect={(p) => navigate(`/plots/${p.id}`)}
        />
      </div>

      <div className="stat-grid" style={{ marginBottom: 20 }}>
        <div className="stat-tile">
          <div className="label">地块数量</div>
          <div className="value">{plots.length}</div>
          <div className="hint">含全部状态</div>
        </div>
        <div className="stat-tile">
          <div className="label">合计面积</div>
          <div className="value">{totalMu.toFixed(1)}</div>
          <div className="hint">亩</div>
        </div>
        <div className="stat-tile">
          <div className="label">采收中</div>
          <div className="value" style={{ color: '#f5a623' }}>
            {harvesting}
          </div>
          <div className="hint">块地块</div>
        </div>
        <div className="stat-tile">
          <div className="label">风险观察</div>
          <div className="value" style={{ color: '#ef4444' }}>
            {riskCount}
          </div>
          <div className="hint">需重点关注</div>
        </div>
        <div className="stat-tile">
          <div className="label">鲜果采收</div>
          <div className="value" style={{ color: '#2d8a4e' }}>
            {freshKg.toFixed(0)}
          </div>
          <div className="hint">kg（已录）</div>
        </div>
        <div className="stat-tile">
          <div className="label">加工去向</div>
          <div className="value">{processKg.toFixed(0)}</div>
          <div className="hint">kg（已录）</div>
        </div>
      </div>

      <Row gutter={[16, 16]} style={{ marginBottom: 20 }}>
        <Col xs={24} lg={8}>
          <ChartCard
            title="地块状态结构"
            subtitle="按状态计数"
            loading={loading}
            empty={statusPie.length === 0}
            height={280}
          >
            <ReactECharts option={pieOption(statusPie, '状态')} style={{ height: 280 }} />
          </ChartCard>
        </Col>
        <Col xs={24} lg={8}>
          <ChartCard
            title="农事类型分布"
            subtitle="历史记录次数"
            loading={loading}
            empty={works.length === 0}
            height={280}
          >
            <ReactECharts
              option={barOption(workBars, { color: '#2d8a4e' })}
              style={{ height: 280 }}
            />
          </ChartCard>
        </Col>
        <Col xs={24} lg={8}>
          <ChartCard
            title="采收去向"
            subtitle="鲜果 / 加工等产量"
            loading={loading}
            empty={destPie.length === 0}
            height={280}
          >
            <ReactECharts option={pieOption(destPie, '去向')} style={{ height: 280 }} />
          </ChartCard>
        </Col>
        <Col xs={24}>
          <ChartCard
            title="采收产量与产值趋势"
            subtitle="按月汇总（有采收记录时显示）"
            loading={loading}
            empty={trend.length === 0}
            height={320}
          >
            <ReactECharts option={dualLineOption(trend)} style={{ height: 320 }} />
          </ChartCard>
        </Col>
      </Row>

      <div className="page-card" style={{ marginBottom: 20 }}>
        <div className="page-header" style={{ marginBottom: 12 }}>
          <div>
            <h1 style={{ fontSize: 18 }}>地块一览</h1>
            <p>数据来自本地 API</p>
          </div>
        </div>
        <Table
          rowKey="id"
          loading={plotsQuery.isLoading}
          columns={plotColumns}
          dataSource={plots}
          pagination={false}
          size="middle"
        />
      </div>

      <div className="page-card">
        <div className="page-header" style={{ marginBottom: 12 }}>
          <div>
            <h1 style={{ fontSize: 18 }}>最近农事</h1>
            <p>含催花、病虫与采收摘要</p>
          </div>
        </div>
        <Table
          rowKey="id"
          loading={worksQuery.isLoading}
          columns={workColumns}
          dataSource={[...works].sort((a, b) => b.date.localeCompare(a.date)).slice(0, 8)}
          pagination={false}
          size="middle"
        />
      </div>
    </div>
  )
}
