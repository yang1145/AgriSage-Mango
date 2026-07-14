import { useQuery } from '@tanstack/react-query'
import { Button, Descriptions, Empty, Skeleton, Space, Tag, message } from 'antd'
import { useNavigate, useParams } from 'react-router-dom'
import { MATURITY_CLASSES, PLOT_STATUS } from '@agri-sage/shared'
import { plotApi, treeApi } from '@/api/modules'

export function PlotDetailPage() {
  const { id = '' } = useParams()
  const navigate = useNavigate()
  const isNew = id === 'new'

  const plotQuery = useQuery({
    queryKey: ['plot', id],
    queryFn: () => plotApi.get(id),
    enabled: !isNew && Boolean(id),
  })

  const treesQuery = useQuery({
    queryKey: ['trees', id],
    queryFn: () => treeApi.listByPlot(id),
    enabled: !isNew && Boolean(id),
  })

  if (isNew) {
    navigate('/plots')
    return null
  }

  const plot = plotQuery.data

  if (!plotQuery.isLoading && !plot) {
    return (
      <div className="page-card">
        <Empty description="地块不存在" />
        <div style={{ textAlign: 'center', marginTop: 16 }}>
          <Button onClick={() => navigate('/plots')}>返回列表</Button>
        </div>
      </div>
    )
  }

  return (
    <div>
      <div className="page-header">
        <div>
          <h1>{plot?.name ?? '地块详情'}</h1>
          <p>地块信息 · 树体摘要 · 地图绘界（后续接入）</p>
        </div>
        <Space>
          <Button onClick={() => navigate('/plots')}>返回</Button>
          <Button type="primary" onClick={() => message.info('请在列表页点击编辑')}>
            编辑
          </Button>
        </Space>
      </div>

      <div className="page-card" style={{ marginBottom: 16 }}>
        {plotQuery.isLoading ? (
          <Skeleton active paragraph={{ rows: 4 }} />
        ) : (
          <Descriptions column={{ xs: 1, sm: 2, md: 3 }} bordered size="middle">
            <Descriptions.Item label="状态">
              {plot ? (
                <Tag color={plot.status === 'risk' ? 'red' : 'green'}>
                  {PLOT_STATUS[plot.status]}
                </Tag>
              ) : (
                '-'
              )}
            </Descriptions.Item>
            <Descriptions.Item label="面积">{plot?.areaMu ?? '-'} 亩</Descriptions.Item>
            <Descriptions.Item label="品种">{plot?.variety ?? '-'}</Descriptions.Item>
            <Descriptions.Item label="熟期">
              {plot?.maturityClass
                ? MATURITY_CLASSES[plot.maturityClass]
                : '-'}
            </Descriptions.Item>
            <Descriptions.Item label="乡镇">{plot?.township ?? '-'}</Descriptions.Item>
            <Descriptions.Item label="建园年">{plot?.plantYear ?? '-'}</Descriptions.Item>
            <Descriptions.Item label="株数">{plot?.treeCount ?? '-'}</Descriptions.Item>
            <Descriptions.Item label="株行距">{plot?.rowSpacing ?? '-'}</Descriptions.Item>
            <Descriptions.Item label="土壤">{plot?.soil ?? '-'}</Descriptions.Item>
            <Descriptions.Item label="灌溉">{plot?.irrigation ?? '-'}</Descriptions.Item>
            <Descriptions.Item label="排水">{plot?.drainage ?? '-'}</Descriptions.Item>
            <Descriptions.Item label="备注" span={3}>
              {plot?.notes ?? '-'}
            </Descriptions.Item>
          </Descriptions>
        )}
      </div>

      <div className="page-card" style={{ marginBottom: 16 }}>
        <div className="page-header" style={{ marginBottom: 8 }}>
          <div>
            <h1 style={{ fontSize: 18 }}>树体档案（本园）</h1>
            <p>共 {treesQuery.data?.total ?? 0} 条</p>
          </div>
          <Button onClick={() => navigate('/trees')}>全部树体</Button>
        </div>
        {(treesQuery.data?.items ?? []).map((t) => (
          <div
            key={t.id}
            style={{
              padding: '12px 0',
              borderBottom: '1px solid #e5e7eb',
              display: 'flex',
              justifyContent: 'space-between',
              gap: 12,
            }}
          >
            <div>
              <strong>{t.code || t.id}</strong>
              <span style={{ marginLeft: 12, color: '#6b7280' }}>
                {t.variety}
                {t.rootstock ? ` · ${t.rootstock}` : ''}
              </span>
            </div>
            <div style={{ color: '#6b7280' }}>
              {t.riskTags?.length ? t.riskTags.join('、') : '正常'}
            </div>
          </div>
        ))}
        {!treesQuery.isLoading && (treesQuery.data?.items.length ?? 0) === 0 && (
          <Empty description="暂无树体记录" />
        )}
      </div>

      <div className="page-card">
        <div className="page-header" style={{ marginBottom: 0 }}>
          <div>
            <h1 style={{ fontSize: 18 }}>地图边界</h1>
            <p>Leaflet 绘界将在 Phase 1-B 接入 · 面积误差目标 &lt; 2%</p>
          </div>
        </div>
        <Empty description="地图模块预留" />
      </div>
    </div>
  )
}
