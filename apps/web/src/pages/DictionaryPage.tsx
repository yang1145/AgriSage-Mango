import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { Card, Col, Input, Row, Segmented, Tag, Empty } from 'antd'
import { MATURITY_CLASSES } from '@agri-sage/shared'
import { dictionaryApi } from '@/api/modules'

const categories = [
  { label: '全部', value: 'all' },
  { label: '品种', value: 'variety' },
  { label: '砧木', value: 'rootstock' },
  { label: '病虫', value: 'pest' },
  { label: '渠道', value: 'channel' },
  { label: '土壤', value: 'soil' },
]

const catLabel: Record<string, string> = {
  variety: '品种',
  rootstock: '砧木',
  pest: '病虫',
  channel: '渠道',
  soil: '土壤',
}

export function DictionaryPage() {
  const [category, setCategory] = useState<string>('all')
  const [keyword, setKeyword] = useState('')

  const query = useQuery({
    queryKey: ['dictionary', category],
    queryFn: () =>
      dictionaryApi.list(category === 'all' ? undefined : category),
  })

  const items = (query.data?.items ?? []).filter((item) => {
    if (!keyword) return true
    const kw = keyword.toLowerCase()
    return (
      item.name.toLowerCase().includes(kw) ||
      item.summary?.toLowerCase().includes(kw) ||
      item.detail?.toLowerCase().includes(kw)
    )
  })

  return (
    <div>
      <div className="page-header">
        <div>
          <h1>图鉴字典</h1>
          <p>芒果品种 · 病虫图鉴 · 砧木 · 渠道 · 土壤模板</p>
        </div>
      </div>

      <div className="page-card">
        <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap', marginBottom: 20 }}>
          <Segmented
            options={categories}
            value={category}
            onChange={(v) => setCategory(String(v))}
          />
          <Input.Search
            allowClear
            placeholder="搜索名称或要点"
            style={{ width: 260 }}
            onSearch={setKeyword}
            onChange={(e) => {
              if (!e.target.value) setKeyword('')
            }}
          />
        </div>

        {!query.isLoading && items.length === 0 ? (
          <Empty description="无匹配条目" />
        ) : (
          <Row gutter={[16, 16]}>
            {items.map((item) => (
              <Col xs={24} sm={12} lg={8} key={item.id}>
                <Card
                  title={item.name}
                  bordered={false}
                  style={{
                    borderRadius: 16,
                    border: '1px solid #e5e7eb',
                    height: '100%',
                  }}
                  extra={
                    <Tag color={item.category === 'pest' ? 'red' : 'green'}>
                      {catLabel[item.category] || item.category}
                    </Tag>
                  }
                >
                  <div style={{ color: '#6b7280', minHeight: 44 }}>{item.summary}</div>
                  {item.detail && (
                    <div style={{ marginTop: 10, fontSize: 13 }}>{item.detail}</div>
                  )}
                  <div style={{ marginTop: 12 }}>
                    {item.maturityClass && (
                      <Tag color="gold">
                        {MATURITY_CLASSES[item.maturityClass]}
                      </Tag>
                    )}
                    {item.tags?.map((t) => (
                      <Tag key={t}>{t}</Tag>
                    ))}
                  </div>
                </Card>
              </Col>
            ))}
          </Row>
        )}
      </div>
    </div>
  )
}
