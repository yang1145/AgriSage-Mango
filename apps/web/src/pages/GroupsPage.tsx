import { useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Button, Form, Input, Modal, Table, message } from 'antd'
import type { ColumnsType } from 'antd/es/table'
import type { UserGroup } from '@agri-sage/shared'
import { systemApi } from '@/api/modules'

export function GroupsPage() {
  const qc = useQueryClient()
  const [open, setOpen] = useState(false)
  const [form] = Form.useForm()
  const query = useQuery({ queryKey: ['system-groups'], queryFn: () => systemApi.listGroups() })
  const createMut = useMutation({
    mutationFn: systemApi.createGroup,
    onSuccess: () => {
      message.success('用户组已创建')
      setOpen(false)
      form.resetFields()
      qc.invalidateQueries({ queryKey: ['system-groups'] })
    },
  })

  const columns: ColumnsType<UserGroup> = [
    { title: '名称', dataIndex: 'name' },
    { title: '说明', dataIndex: 'description' },
    { title: '成员数', dataIndex: 'memberCount', width: 100 },
  ]

  return (
    <div>
      <div className="page-header">
        <div>
          <h1>用户组管理</h1>
          <p>家庭 / 班组 / 合作社分组</p>
        </div>
        <Button type="primary" onClick={() => setOpen(true)}>
          新建用户组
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
        title="新建用户组"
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
          <Form.Item name="description" label="说明">
            <Input.TextArea rows={2} />
          </Form.Item>
        </Form>
      </Modal>
    </div>
  )
}
