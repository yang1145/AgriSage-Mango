import { useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import {
  Button,
  Card,
  Col,
  DatePicker,
  Empty,
  Form,
  Input,
  Modal,
  Row,
  Select,
  Tag,
  message,
} from 'antd'
import { MEDIA_ANNOTATIONS, type MediaAsset } from '@agri-sage/shared'
import { mediaApi, plotApi } from '@/api/modules'
import dayjs from 'dayjs'

const annotationOptions = Object.entries(MEDIA_ANNOTATIONS).map(([value, label]) => ({
  value,
  label,
}))

export function MediaPage() {
  const qc = useQueryClient()
  const [plotId, setPlotId] = useState<string | undefined>()
  const [open, setOpen] = useState(false)
  const [form] = Form.useForm()

  const plotsQuery = useQuery({ queryKey: ['plots'], queryFn: () => plotApi.list() })
  const mediaQuery = useQuery({
    queryKey: ['media', plotId],
    queryFn: () => mediaApi.list({ plotId }),
  })

  const createMutation = useMutation({
    mutationFn: (v: {
      plotId?: string
      title: string
      takenAt: dayjs.Dayjs
      annotations?: string[]
      notes?: string
    }) =>
      mediaApi.create({
        plotId: v.plotId,
        title: v.title,
        takenAt: v.takenAt.format('YYYY-MM-DD'),
        annotations: v.annotations,
        notes: v.notes,
      }),
    onSuccess: () => {
      message.success('影像记录已添加（文件上传接口 P1-B）')
      setOpen(false)
      form.resetFields()
      qc.invalidateQueries({ queryKey: ['media'] })
    },
  })

  const items = mediaQuery.data?.items ?? []
  const plots = plotsQuery.data?.items ?? []

  return (
    <div>
      <div className="page-header">
        <div>
          <h1>影像库</h1>
          <p>关联地块 · 标注病斑/落果/裂果/日灼 · 时间轴浏览</p>
        </div>
        <Button type="primary" onClick={() => setOpen(true)}>
          登记影像
        </Button>
      </div>

      <div className="page-card" style={{ marginBottom: 16 }}>
        <Select
          allowClear
          placeholder="按地块筛选"
          style={{ width: 240 }}
          options={plots.map((p) => ({ value: p.id, label: p.name }))}
          onChange={setPlotId}
        />
      </div>

      {items.length === 0 && !mediaQuery.isLoading ? (
        <div className="page-card">
          <Empty description="暂无影像记录" />
        </div>
      ) : (
        <Row gutter={[16, 16]}>
          {items.map((item: MediaAsset) => (
            <Col xs={24} sm={12} lg={8} key={item.id}>
              <Card
                title={item.title}
                style={{ borderRadius: 16, border: '1px solid #e5e7eb' }}
                extra={<span style={{ color: '#6b7280', fontSize: 12 }}>{item.takenAt}</span>}
              >
                <div style={{ color: '#6b7280', marginBottom: 8 }}>
                  {plots.find((p) => p.id === item.plotId)?.name || '未关联地块'}
                </div>
                <div style={{ marginBottom: 8 }}>
                  {item.annotations?.map((a) => (
                    <Tag key={a} color={a === 'sunburn' ? 'orange' : 'red'}>
                      {MEDIA_ANNOTATIONS[a as keyof typeof MEDIA_ANNOTATIONS] || a}
                    </Tag>
                  ))}
                </div>
                <div style={{ fontSize: 13 }}>{item.notes || '—'}</div>
              </Card>
            </Col>
          ))}
        </Row>
      )}

      <Modal
        title="登记影像元数据"
        open={open}
        onCancel={() => setOpen(false)}
        onOk={() => form.submit()}
        confirmLoading={createMutation.isPending}
        destroyOnClose
      >
        <Form
          form={form}
          layout="vertical"
          initialValues={{ takenAt: dayjs(), annotations: [] }}
          onFinish={(v) => createMutation.mutate(v)}
        >
          <Form.Item name="title" label="标题" rules={[{ required: true }]}>
            <Input />
          </Form.Item>
          <Form.Item name="plotId" label="关联地块">
            <Select
              allowClear
              options={plots.map((p) => ({ value: p.id, label: p.name }))}
            />
          </Form.Item>
          <Form.Item name="takenAt" label="拍摄日期" rules={[{ required: true }]}>
            <DatePicker style={{ width: '100%' }} />
          </Form.Item>
          <Form.Item name="annotations" label="标注">
            <Select mode="multiple" options={annotationOptions} />
          </Form.Item>
          <Form.Item name="notes" label="备注">
            <Input.TextArea rows={2} />
          </Form.Item>
          <div style={{ color: '#6b7280', fontSize: 12 }}>
            文件上传 API 预留：POST /api/media（multipart）
          </div>
        </Form>
      </Modal>
    </div>
  )
}
