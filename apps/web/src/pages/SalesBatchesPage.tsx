import { useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import {
  Button,
  DatePicker,
  Form,
  Input,
  InputNumber,
  Modal,
  Select,
  Space,
  Table,
  message,
} from 'antd'
import type { ColumnsType } from 'antd/es/table'
import {
  HARVEST_DESTINATIONS,
  MATURITY_GRADES,
  type SalesBatch,
} from '@agri-sage/shared'
import dayjs from 'dayjs'
import { plotApi, salesApi } from '@/api/modules'

export function SalesBatchesPage() {
  const qc = useQueryClient()
  const [open, setOpen] = useState(false)
  const [form] = Form.useForm()
  const plots = useQuery({ queryKey: ['plots'], queryFn: () => plotApi.list() })
  const query = useQuery({ queryKey: ['sales-batches'], queryFn: () => salesApi.listBatches() })

  const createMut = useMutation({
    mutationFn: salesApi.createBatch,
    onSuccess: () => {
      message.success('批次已创建')
      setOpen(false)
      form.resetFields()
      qc.invalidateQueries({ queryKey: ['sales-batches'] })
    },
  })

  const delMut = useMutation({
    mutationFn: salesApi.removeBatch,
    onSuccess: () => {
      message.success('已删除')
      qc.invalidateQueries({ queryKey: ['sales-batches'] })
    },
  })

  const columns: ColumnsType<SalesBatch> = [
    { title: '批次号', dataIndex: 'batchNo', width: 140 },
    { title: '采收日', dataIndex: 'harvestDate', width: 110 },
    { title: '品种', dataIndex: 'variety', width: 100 },
    { title: '等级', dataIndex: 'grade', width: 80 },
    {
      title: '成熟度',
      dataIndex: 'maturity',
      width: 90,
      render: (v?: string) =>
        v && v in MATURITY_GRADES
          ? MATURITY_GRADES[v as keyof typeof MATURITY_GRADES]
          : v || '—',
    },
    {
      title: '去向',
      dataIndex: 'destination',
      width: 90,
      render: (v?: string) =>
        v && v in HARVEST_DESTINATIONS
          ? HARVEST_DESTINATIONS[v as keyof typeof HARVEST_DESTINATIONS]
          : v || '—',
    },
    { title: '重量kg', dataIndex: 'weightKg', width: 90 },
    { title: '单价', dataIndex: 'unitPrice', width: 80 },
    { title: '金额', dataIndex: 'amount', width: 100 },
    { title: '后熟', dataIndex: 'postHarvest' },
    {
      title: '操作',
      width: 80,
      render: (_, r) => (
        <Button type="link" danger onClick={() => delMut.mutate(r.id)}>
          删除
        </Button>
      ),
    },
  ]

  return (
    <div>
      <div className="page-header">
        <div>
          <h1>采后批次</h1>
          <p>鲜果/加工分流 · 成熟度 · 后熟状态</p>
        </div>
        <Button type="primary" onClick={() => setOpen(true)}>
          新建批次
        </Button>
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
      <Modal
        title="新建采后批次"
        open={open}
        onCancel={() => setOpen(false)}
        onOk={() => form.submit()}
        confirmLoading={createMut.isPending}
        destroyOnClose
      >
        <Form
          form={form}
          layout="vertical"
          initialValues={{
            harvestDate: dayjs(),
            destination: 'fresh',
            maturity: 'half',
            weightKg: 0,
          }}
          onFinish={(v) =>
            createMut.mutate({
              ...v,
              harvestDate: v.harvestDate.format('YYYY-MM-DD'),
            })
          }
        >
          <Form.Item name="batchNo" label="批次号" rules={[{ required: true }]}>
            <Input placeholder="B20260608-01" />
          </Form.Item>
          <Form.Item name="plotId" label="来源地块">
            <Select
              allowClear
              options={(plots.data?.items ?? []).map((p) => ({
                value: p.id,
                label: p.name,
              }))}
            />
          </Form.Item>
          <Form.Item name="harvestDate" label="采收日" rules={[{ required: true }]}>
            <DatePicker style={{ width: '100%' }} />
          </Form.Item>
          <Space wrap>
            <Form.Item name="variety" label="品种">
              <Input style={{ width: 120 }} />
            </Form.Item>
            <Form.Item name="grade" label="等级">
              <Input style={{ width: 100 }} />
            </Form.Item>
            <Form.Item name="maturity" label="成熟度">
              <Select
                style={{ width: 110 }}
                options={Object.entries(MATURITY_GRADES).map(([value, label]) => ({
                  value,
                  label,
                }))}
              />
            </Form.Item>
            <Form.Item name="destination" label="去向">
              <Select
                style={{ width: 110 }}
                options={Object.entries(HARVEST_DESTINATIONS).map(([value, label]) => ({
                  value,
                  label,
                }))}
              />
            </Form.Item>
          </Space>
          <Space>
            <Form.Item name="weightKg" label="重量(kg)" rules={[{ required: true }]}>
              <InputNumber min={0} style={{ width: 120 }} />
            </Form.Item>
            <Form.Item name="unitPrice" label="单价">
              <InputNumber min={0} step={0.1} style={{ width: 120 }} />
            </Form.Item>
          </Space>
          <Form.Item name="postHarvest" label="后熟/催熟">
            <Input />
          </Form.Item>
          <Form.Item name="notes" label="备注">
            <Input.TextArea rows={2} />
          </Form.Item>
        </Form>
      </Modal>
    </div>
  )
}
