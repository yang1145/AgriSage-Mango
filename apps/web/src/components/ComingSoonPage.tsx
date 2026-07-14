import { Button, Card, Tag, Typography } from 'antd'
import { useNavigate } from 'react-router-dom'
import { PHASE_LABELS, type PhaseKey } from '@agri-sage/shared'

interface ComingSoonPageProps {
  title: string
  phase: PhaseKey
  description: string
  highlights?: string[]
  apiHint?: string
}

export function ComingSoonPage({
  title,
  phase,
  description,
  highlights = [],
  apiHint,
}: ComingSoonPageProps) {
  const navigate = useNavigate()

  return (
    <div>
      <div className="page-header">
        <div>
          <h1>{title}</h1>
          <p>{description}</p>
        </div>
        <Tag color="orange">{PHASE_LABELS[phase]}</Tag>
      </div>

      <Card style={{ borderRadius: 16 }}>
        <Typography.Title level={5} style={{ marginTop: 0 }}>
          规划中 · 数据与接口已预留
        </Typography.Title>
        <Typography.Paragraph type="secondary">
          本页与沙糖桔版菜单对齐，芒果版将按作物模型实现。当前可先使用果园总览与农事等 Phase 1
          功能录入数据，后续分析/产销将自动基于已有记录。
        </Typography.Paragraph>

        {highlights.length > 0 && (
          <ul style={{ margin: '12px 0 20px', paddingLeft: 20, color: '#374151' }}>
            {highlights.map((h) => (
              <li key={h} style={{ marginBottom: 6 }}>
                {h}
              </li>
            ))}
          </ul>
        )}

        {apiHint && (
          <Typography.Text code style={{ display: 'block', marginBottom: 16 }}>
            API 预留：{apiHint}
          </Typography.Text>
        )}

        <Button type="primary" onClick={() => navigate('/')}>
          返回果园总览
        </Button>
      </Card>
    </div>
  )
}
