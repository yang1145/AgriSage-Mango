import { useMemo, useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import {
  Alert,
  Card,
  Col,
  Empty,
  Row,
  Select,
  Space,
  Spin,
  Statistic,
  Table,
  Tag,
  Typography,
} from 'antd'
import type { ColumnsType } from 'antd/es/table'
import type { LiveWeatherDaily, WeatherSummary } from '@agri-sage/shared'
import { analyticsApi } from '@/api/modules'

const ICON = (code: number) =>
  `https://weather.cma.cn/static/img/w/icon/w${code}.png`

export function AnalyticsWeatherPage() {
  const [stationId, setStationId] = useState('59211')
  const [searchOpts, setSearchOpts] = useState<
    { value: string; label: string }[]
  >([])

  const stationsQ = useQuery({
    queryKey: ['weather-stations'],
    queryFn: () => analyticsApi.weatherStations(),
  })

  const weatherQ = useQuery({
    queryKey: ['analytics-weather', stationId],
    queryFn: () => analyticsApi.weather({ stationId }),
    refetchInterval: 15 * 60 * 1000,
  })

  const stationOptions = useMemo(() => {
    const base = (stationsQ.data?.items ?? weatherQ.data?.live?.stations ?? []).map(
      (s) => ({
        value: s.id,
        label: `${s.name}（${s.region}）`,
      }),
    )
    const map = new Map(base.map((o) => [o.value, o]))
    for (const o of searchOpts) map.set(o.value, o)
    return [...map.values()]
  }, [stationsQ.data, weatherQ.data, searchOpts])

  const live = weatherQ.data?.live
  const offline = weatherQ.data?.offline ?? weatherQ.data?.items ?? []

  const dailyColumns: ColumnsType<LiveWeatherDaily> = [
    { title: '日期', dataIndex: 'date', width: 110 },
    {
      title: '白天',
      width: 140,
      render: (_, r) => (
        <Space>
          <img src={ICON(r.dayCode)} alt="" width={28} height={28} />
          <span>{r.dayText}</span>
        </Space>
      ),
    },
    {
      title: '夜间',
      width: 140,
      render: (_, r) => (
        <Space>
          <img src={ICON(r.nightCode)} alt="" width={28} height={28} />
          <span>{r.nightText}</span>
        </Space>
      ),
    },
    {
      title: '气温',
      width: 120,
      render: (_, r) => (
        <span>
          <span style={{ color: '#ef4444' }}>{r.high}°</span>
          {' / '}
          <span style={{ color: '#3b82f6' }}>{r.low}°</span>
        </span>
      ),
    },
    {
      title: '白天风',
      render: (_, r) =>
        `${r.dayWindDirection || '—'} ${r.dayWindScale || ''}`.trim(),
    },
    {
      title: '夜间风',
      render: (_, r) =>
        `${r.nightWindDirection || '—'} ${r.nightWindScale || ''}`.trim(),
    },
  ]

  const offlineColumns: ColumnsType<WeatherSummary> = [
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

  const onSearch = async (q: string) => {
    if (!q || q.length < 1) return
    try {
      const res = await analyticsApi.weatherSearch(q)
      setSearchOpts(
        res.items.map((i) => ({
          value: i.id,
          label: `${i.name}${i.country ? ` · ${i.country}` : ''}（${i.id}）`,
        })),
      )
    } catch {
      /* ignore */
    }
  }

  return (
    <div>
      <div className="page-header">
        <div>
          <h1>气象辅助</h1>
          <p>中国气象局实况与预报 · 离线产区摘要兜底</p>
        </div>
        <Select
          showSearch
          value={stationId}
          style={{ minWidth: 260 }}
          options={stationOptions}
          filterOption={false}
          onSearch={onSearch}
          onChange={setStationId}
          placeholder="选择或搜索监测站"
        />
      </div>

      <Alert
        type={live ? 'success' : 'warning'}
        showIcon
        style={{ marginBottom: 16, borderRadius: 12 }}
        message={weatherQ.data?.note || '加载中…'}
        description={
          live?.lastUpdate
            ? `数据更新：${live.lastUpdate} · 来源 weather.cma.cn · 本地缓存约 15 分钟`
            : weatherQ.data?.liveError
        }
      />

      <Spin spinning={weatherQ.isLoading}>
        {live ? (
          <>
            <Row gutter={[16, 16]} style={{ marginBottom: 16 }}>
              <Col xs={24} md={10}>
                <Card
                  style={{ borderRadius: 16, height: '100%' }}
                  title={
                    <Space>
                      <span>{live.location.name}</span>
                      <Typography.Text type="secondary" style={{ fontSize: 13 }}>
                        {live.location.path}
                      </Typography.Text>
                    </Space>
                  }
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: 20 }}>
                    {live.daily[0] && (
                      <img
                        src={ICON(live.daily[0].dayCode)}
                        alt=""
                        width={64}
                        height={64}
                      />
                    )}
                    <div>
                      <div style={{ fontSize: 40, fontWeight: 700, lineHeight: 1.1 }}>
                        {live.now.temperature ?? '—'}
                        <span style={{ fontSize: 18, fontWeight: 500 }}>℃</span>
                      </div>
                      <div style={{ color: '#6b7280', marginTop: 6 }}>
                        {live.daily[0]?.dayText || '—'}
                        {live.now.feelst != null && ` · 体感 ${live.now.feelst}℃`}
                      </div>
                    </div>
                  </div>
                  <Row gutter={12} style={{ marginTop: 20 }}>
                    <Col span={8}>
                      <Statistic title="湿度" value={live.now.humidity ?? '—'} suffix="%" />
                    </Col>
                    <Col span={8}>
                      <Statistic
                        title="降水"
                        value={live.now.precipitation ?? '—'}
                        suffix="mm"
                      />
                    </Col>
                    <Col span={8}>
                      <Statistic title="气压" value={live.now.pressure ?? '—'} suffix="hPa" />
                    </Col>
                    <Col span={12} style={{ marginTop: 12 }}>
                      <Statistic
                        title="风向风力"
                        value={`${live.now.windDirection || '—'} ${live.now.windScale || ''}`.trim()}
                        valueStyle={{ fontSize: 16 }}
                      />
                    </Col>
                    <Col span={12} style={{ marginTop: 12 }}>
                      <Statistic
                        title="风速"
                        value={live.now.windSpeed ?? '—'}
                        suffix="m/s"
                      />
                    </Col>
                  </Row>
                </Card>
              </Col>
              <Col xs={24} md={14}>
                <Card title="未来预报" style={{ borderRadius: 16, height: '100%' }}>
                  <Table
                    rowKey="date"
                    size="small"
                    pagination={false}
                    columns={dailyColumns}
                    dataSource={live.daily}
                    scroll={{ x: true }}
                  />
                </Card>
              </Col>
            </Row>
          </>
        ) : (
          !weatherQ.isLoading && (
            <Empty
              style={{ margin: '24px 0' }}
              description={weatherQ.data?.liveError || '暂无在线气象数据'}
            />
          )
        )}
      </Spin>

      <div className="page-card" style={{ marginTop: 8 }}>
        <div className="page-header" style={{ marginBottom: 12 }}>
          <div>
            <h1 style={{ fontSize: 18 }}>离线产区气象摘要</h1>
            <p>断网或接口失败时仍可参考 · 服务花期/膨果规则</p>
          </div>
        </div>
        <Table
          rowKey="id"
          loading={weatherQ.isLoading}
          columns={offlineColumns}
          dataSource={offline}
          pagination={false}
        />
      </div>
    </div>
  )
}
