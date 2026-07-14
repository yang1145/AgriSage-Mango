import { useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Button, Form, Input, Modal, Table, message } from 'antd'
import type { ColumnsType } from 'antd/es/table'
import type { Customer } from '@agri-sage/shared'
import { salesApi } from '@/api/modules'

export function SalesChannelsPage() {
  const qc = useQueryClient()
  const [open, setOpen] = useState(false)
  const [form] = Form.useForm()
  const query = useQuery({
    queryKey: ['sales-customers'],
    queryFn: () => salesApi.listCustomers(),
  })
  const createMut = useMutation({
    mutationFn: salesApi.createCustomer,
    onSuccess: () => {
      message.success('已添加')
      setOpen(false)
      form.resetFields()
      qc.invalidateQueries({ queryKey: ['sales-customers'] })
    },
  })
  const delMut = useMutation({
    mutationFn: salesApi.removeCustomer,
    onSuccess: () => {
      message.success('已删除')
      qc.invalidateQueries({ queryKey: ['sales-customers'] })
    },
  })

  const columns: ColumnsType<Customer> = [
    { title: '名称', dataIndex: 'name' },
    { title: '类型', dataIndex: 'type', width: 100 },
    { title: '联系人', dataIndex: 'contact', width: 100 },
    { title: '电话', dataIndex: 'phone', width: 130 },
    { title: '地址', dataIndex: 'address' },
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
          <h1>客户渠道</h1>
          <p>批发 / 商超 / 加工厂等本地通讯录</p>
        </div>
        <Button type="primary" onClick={() => setOpen(true)}>
          新建客户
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
        title="新建客户"
        open={open}
        onCancel={() => setOpen(false)}
        onOk={() => form.submit()}
        confirmLoading={createMut.isPending}
        destroyOnClose
      >
        <Form form={form} layout="vertical" onFinish={(v) => createMut.mutate(v)}>
          <Form.Item name="name" label="名称" rules={[{ required: true }]}>
            <Input />
          </Form.Item>
          <Form.Item name="type" label="类型">
            <Input placeholder="批发/加工/商超" />
          </Form.Item>
          <Form.Item name="contact" label="联系人">
            <Input />
          </Form.Item>
          <Form.Item name="phone" label="电话">
            <Input />
          </Form.Item>
          <Form.Item name="address" label="地址">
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
