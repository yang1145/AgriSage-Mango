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
  Tag,
  message,
} from 'antd'
import type { ColumnsType } from 'antd/es/table'
import { ORDER_STATUS, type SalesOrder } from '@agri-sage/shared'
import dayjs from 'dayjs'
import { salesApi } from '@/api/modules'

const statusColor = {
  pending: 'default',
  shipped: 'blue',
  paid: 'green',
  cancelled: 'red',
} as const

export function SalesOrdersPage() {
  const qc = useQueryClient()
  const [open, setOpen] = useState(false)
  const [form] = Form.useForm()
  const customers = useQuery({
    queryKey: ['sales-customers'],
    queryFn: () => salesApi.listCustomers(),
  })
  const batches = useQuery({
    queryKey: ['sales-batches'],
    queryFn: () => salesApi.listBatches(),
  })
  const query = useQuery({ queryKey: ['sales-orders'], queryFn: () => salesApi.listOrders() })

  const createMut = useMutation({
    mutationFn: salesApi.createOrder,
    onSuccess: () => {
      message.success('订单已创建')
      setOpen(false)
      form.resetFields()
      qc.invalidateQueries({ queryKey: ['sales-orders'] })
    },
  })

  const updateMut = useMutation({
    mutationFn: ({ id, status }: { id: string; status: SalesOrder['status'] }) =>
      salesApi.updateOrder(id, { status }),
    onSuccess: () => {
      message.success('状态已更新')
      qc.invalidateQueries({ queryKey: ['sales-orders'] })
    },
  })

  const columns: ColumnsType<SalesOrder> = [
    { title: '订单号', dataIndex: 'orderNo', width: 150 },
    { title: '客户', dataIndex: 'customerName', width: 140 },
    { title: '日期', dataIndex: 'orderDate', width: 110 },
    { title: '金额', dataIndex: 'amount', width: 100 },
    { title: '已回款', dataIndex: 'paidAmount', width: 100 },
    {
      title: '状态',
      dataIndex: 'status',
      width: 100,
      render: (s: SalesOrder['status']) => (
        <Tag color={statusColor[s]}>{ORDER_STATUS[s]}</Tag>
      ),
    },
    {
      title: '操作',
      width: 200,
      render: (_, r) => (
        <Space>
          {r.status === 'pending' && (
            <Button size="small" onClick={() => updateMut.mutate({ id: r.id, status: 'shipped' })}>
              出库
            </Button>
          )}
          {r.status !== 'paid' && r.status !== 'cancelled' && (
            <Button
              size="small"
              type="primary"
              onClick={() => updateMut.mutate({ id: r.id, status: 'paid' })}
            >
              回款
            </Button>
          )}
        </Space>
      ),
    },
  ]

  return (
    <div>
      <div className="page-header">
        <div>
          <h1>订单回款</h1>
          <p>待出库 → 在途 → 已回款</p>
        </div>
        <Button type="primary" onClick={() => setOpen(true)}>
          新建订单
        </Button>
      </div>
      <div className="page-card">
        <Table
          rowKey="id"
          loading={query.isLoading}
          columns={columns}
          dataSource={query.data?.items ?? []}
        />
      </div>
      <Modal
        title="新建订单"
        open={open}
        onCancel={() => setOpen(false)}
        onOk={() => form.submit()}
        confirmLoading={createMut.isPending}
        destroyOnClose
      >
        <Form
          form={form}
          layout="vertical"
          initialValues={{ orderDate: dayjs(), status: 'pending', amount: 0 }}
          onFinish={(v) =>
            createMut.mutate({
              ...v,
              orderDate: v.orderDate.format('YYYY-MM-DD'),
            })
          }
        >
          <Form.Item name="orderNo" label="订单号" rules={[{ required: true }]}>
            <Input />
          </Form.Item>
          <Form.Item name="customerId" label="客户">
            <Select
              allowClear
              options={(customers.data?.items ?? []).map((c) => ({
                value: c.id,
                label: c.name,
              }))}
            />
          </Form.Item>
          <Form.Item name="batchId" label="关联批次">
            <Select
              allowClear
              options={(batches.data?.items ?? []).map((b) => ({
                value: b.id,
                label: b.batchNo,
              }))}
            />
          </Form.Item>
          <Form.Item name="amount" label="金额" rules={[{ required: true }]}>
            <InputNumber min={0} style={{ width: '100%' }} />
          </Form.Item>
          <Form.Item name="orderDate" label="日期" rules={[{ required: true }]}>
            <DatePicker style={{ width: '100%' }} />
          </Form.Item>
          <Form.Item name="notes" label="备注">
            <Input.TextArea rows={2} />
          </Form.Item>
        </Form>
      </Modal>
    </div>
  )
}
