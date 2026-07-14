import { useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Button, Form, Input, Modal, Select, Table, Tag, message } from 'antd'
import type { ColumnsType } from 'antd/es/table'
import { ROLES, type RoleKey, type User } from '@agri-sage/shared'
import { systemApi } from '@/api/modules'

export function UsersPage() {
  const qc = useQueryClient()
  const [open, setOpen] = useState(false)
  const [form] = Form.useForm()
  const query = useQuery({ queryKey: ['system-users'], queryFn: () => systemApi.listUsers() })
  const createMut = useMutation({
    mutationFn: systemApi.createUser,
    onSuccess: () => {
      message.success('用户已创建')
      setOpen(false)
      form.resetFields()
      qc.invalidateQueries({ queryKey: ['system-users'] })
    },
    onError: (e: Error) => message.error(e.message),
  })

  const columns: ColumnsType<User> = [
    { title: '用户名', dataIndex: 'username', width: 120 },
    { title: '姓名', dataIndex: 'name', width: 120 },
    { title: '电话', dataIndex: 'phone', width: 130 },
    {
      title: '角色',
      dataIndex: 'role',
      width: 120,
      render: (r: RoleKey) => <Tag color="green">{ROLES[r]}</Tag>,
    },
    { title: '组织', dataIndex: 'orgName' },
    { title: '创建时间', dataIndex: 'createdAt', width: 180 },
  ]

  return (
    <div>
      <div className="page-header">
        <div>
          <h1>用户管理</h1>
          <p>本地多用户账号（仅户主可管理）</p>
        </div>
        <Button type="primary" onClick={() => setOpen(true)}>
          新建用户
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
        title="新建用户"
        open={open}
        onCancel={() => setOpen(false)}
        onOk={() => form.submit()}
        confirmLoading={createMut.isPending}
        destroyOnClose
      >
        <Form
          form={form}
          layout="vertical"
          initialValues={{ role: 'member' }}
          onFinish={(v) => createMut.mutate(v)}
        >
          <Form.Item name="name" label="姓名" rules={[{ required: true }]}>
            <Input />
          </Form.Item>
          <Form.Item name="username" label="用户名" rules={[{ required: true }]}>
            <Input />
          </Form.Item>
          <Form.Item name="password" label="密码" rules={[{ required: true, min: 6 }]}>
            <Input.Password />
          </Form.Item>
          <Form.Item name="role" label="角色" rules={[{ required: true }]}>
            <Select
              options={Object.entries(ROLES).map(([value, label]) => ({ value, label }))}
            />
          </Form.Item>
          <Form.Item name="phone" label="电话">
            <Input />
          </Form.Item>
          <Form.Item name="orgName" label="组织">
            <Input />
          </Form.Item>
        </Form>
      </Modal>
    </div>
  )
}
