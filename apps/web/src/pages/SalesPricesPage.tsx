import { useMemo, useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import {
  Button,
  Col,
  DatePicker,
  Form,
  Input,
  InputNumber,
  Modal,
  Row,
  Table,
  message,
} from 'antd'
import ReactECharts from 'echarts-for-react'
import type { ColumnsType } from 'antd/es/table'
import type { PriceQuote } from '@agri-sage/shared'
import dayjs from 'dayjs'
import { salesApi } from '@/api/modules'
import { ChartCard } from '@/components/charts/ChartCard'
import { barOption } from '@/utils/analytics'

export function SalesPricesPage() {
  const qc = useQueryClient()
  const [open, setOpen] = useState(false)
  const [form] = Form.useForm()
  const query = useQuery({ queryKey: ['sales-prices'], queryFn: () => salesApi.listPrices() })

  const createMut = useMutation({
    mutationFn: salesApi.createPrice,
    onSuccess: () => {
      message.success('行情已录入')
      setOpen(false)
      form.resetFields()
      qc.invalidateQueries({ queryKey: ['sales-prices'] })
    },
  })

  const chartData = useMemo(() => {
    const latest = new Map<string, number>()
    for (const p of query.data?.items ?? []) {
      if (!latest.has(p.variety)) latest.set(p.variety, p.price)
    }
    return [...latest.entries()].map(([name, value]) => ({ name, value }))
  }, [query.data])

  const columns: ColumnsType<PriceQuote> = [
    { title: '日期', dataIndex: 'quoteDate', width: 110 },
    { title: '品种', dataIndex: 'variety', width: 120 },
    { title: '等级', dataIndex: 'grade', width: 80 },
    { title: '渠道', dataIndex: 'channel', width: 100 },
    { title: '价格', dataIndex: 'price', width: 90 },
    { title: '单位', dataIndex: 'unit', width: 80 },
    { title: '来源', dataIndex: 'source' },
  ]

  return (
    <div>
      <div className="page-header">
        <div>
          <h1>价格行情</h1>
          <p>本地录入行情 · 品种对比</p>
        </div>
        <Button type="primary" onClick={() => setOpen(true)}>
          录入行情
        </Button>
      </div>
      <Row gutter={[16, 16]} style={{ marginBottom: 16 }}>
        <Col span={24}>
          <ChartCard title="最新品种价格" empty={!chartData.length} height={280}>
            <ReactECharts
              option={barOption(chartData, { unit: '元', color: '#f5a623' })}
              style={{ height: 280 }}
            />
          </ChartCard>
        </Col>
      </Row>
      <div className="page-card">
        <Table
          rowKey="id"
          loading={query.isLoading}
          columns={columns}
          dataSource={query.data?.items ?? []}
        />
      </div>
      <Modal
        title="录入行情"
        open={open}
        onCancel={() => setOpen(false)}
        onOk={() => form.submit()}
        confirmLoading={createMut.isPending}
        destroyOnClose
      >
        <Form
          form={form}
          layout="vertical"
          initialValues={{ quoteDate: dayjs(), unit: '元/kg' }}
          onFinish={(v) =>
            createMut.mutate({
              ...v,
              quoteDate: v.quoteDate.format('YYYY-MM-DD'),
            })
          }
        >
          <Form.Item name="variety" label="品种" rules={[{ required: true }]}>
            <Input />
          </Form.Item>
          <Form.Item name="grade" label="等级">
            <Input />
          </Form.Item>
          <Form.Item name="channel" label="渠道">
            <Input />
          </Form.Item>
          <Form.Item name="price" label="价格" rules={[{ required: true }]}>
            <InputNumber min={0} step={0.1} style={{ width: '100%' }} />
          </Form.Item>
          <Form.Item name="unit" label="单位">
            <Input />
          </Form.Item>
          <Form.Item name="quoteDate" label="日期" rules={[{ required: true }]}>
            <DatePicker style={{ width: '100%' }} />
          </Form.Item>
          <Form.Item name="source" label="来源">
            <Input />
          </Form.Item>
        </Form>
      </Modal>
    </div>
  )
}
