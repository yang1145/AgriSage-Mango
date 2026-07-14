import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Button, Space, Table, Tag, message } from 'antd'
import type { ColumnsType } from 'antd/es/table'
import type { RiskEvent } from '@agri-sage/shared'
import { RISK_LEVELS } from '@agri-sage/shared'
import { analyticsApi } from '@/api/modules'

const levelColor = { info: 'blue', warning: 'orange', critical: 'red' } as const

export function AnalyticsRisksPage() {
  const qc = useQueryClient()
  const query = useQuery({
    queryKey: ['analytics-risks'],
    queryFn: () => analyticsApi.risks('open'),
  })

  const mut = useMutation({
    mutationFn: ({ id, status }: { id: string; status: string }) =>
      analyticsApi.setRiskStatus(id, status),
    onSuccess: () => {
      message.success('已更新')
      qc.invalidateQueries({ queryKey: ['analytics-risks'] })
    },
  })

  const columns: ColumnsType<RiskEvent> = [
    {
      title: '级别',
      dataIndex: 'level',
      width: 90,
      render: (l: RiskEvent['level']) => (
        <Tag color={levelColor[l]}>{RISK_LEVELS[l]}</Tag>
      ),
    },
    { title: '规则', dataIndex: 'ruleId', width: 110 },
    { title: '地块', dataIndex: 'plotName', width: 140 },
    { title: '标题', dataIndex: 'title', width: 200 },
    { title: '说明', dataIndex: 'message' },
    {
      title: '操作',
      width: 180,
      render: (_, row) => (
        <Space>
          <Button size="small" onClick={() => mut.mutate({ id: row.id, status: 'ignored' })}>
            忽略
          </Button>
          <Button
            size="small"
            type="primary"
            onClick={() => mut.mutate({ id: row.id, status: 'resolved' })}
          >
            已处理
          </Button>
        </Space>
      ),
    },
  ]

  return (
    <div>
      <div className="page-header">
        <div>
          <h1>风险提醒</h1>
          <p>芒果规则引擎：炭疽 / 蓟马 / 果实蝇 / 风险地块（非 AI）</p>
        </div>
        <Button onClick={() => query.refetch()}>重新评估</Button>
      </div>
      <div className="page-card">
        <Table
          rowKey="id"
          loading={query.isLoading}
          columns={columns}
          dataSource={query.data?.items ?? []}
          pagination={{ pageSize: 10 }}
        />
      </div>
    </div>
  )
}
