import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { Card, Col, Empty, Row, Select, Tag } from 'antd'
import { PHENOLOGY_STAGES } from '@agri-sage/shared'
import { analyticsApi } from '@/api/modules'

export function AnalyticsAdvicePage() {
  const [stageKey, setStageKey] = useState<string | undefined>()
  const query = useQuery({
    queryKey: ['analytics-advice', stageKey],
    queryFn: () => analyticsApi.advice(stageKey),
  })

  return (
    <div>
      <div className="page-header">
        <div>
          <h1>农技建议</h1>
          <p>按物候窗口的本地模板建议（可扩展编辑库）</p>
        </div>
        <Select
          allowClear
          placeholder="筛选物候期"
          style={{ width: 200 }}
          options={PHENOLOGY_STAGES.map((s) => ({ value: s.key, label: s.label }))}
          onChange={setStageKey}
        />
      </div>
      {!query.isLoading && !(query.data?.items.length) ? (
        <div className="page-card">
          <Empty description="暂无建议模板" />
        </div>
      ) : (
        <Row gutter={[16, 16]}>
          {(query.data?.items ?? []).map((item) => (
            <Col xs={24} md={12} key={item.id}>
              <Card title={item.title} style={{ borderRadius: 16, height: '100%' }}>
                <div style={{ marginBottom: 8 }}>
                  <Tag color="green">{item.stageLabel || item.stageKey}</Tag>
                  {item.tags?.map((t) => (
                    <Tag key={t}>{t}</Tag>
                  ))}
                </div>
                <div style={{ color: '#374151', lineHeight: 1.7 }}>{item.content}</div>
              </Card>
            </Col>
          ))}
        </Row>
      )}
    </div>
  )
}
