import { useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Alert, Button, Form, Input, Modal, Switch, Table, message } from 'antd'
import type { ColumnsType } from 'antd/es/table'
import type { MapTilePack } from '@agri-sage/shared'
import { systemApi } from '@/api/modules'

export function MapTilesPage() {
  const qc = useQueryClient()
  const [open, setOpen] = useState(false)
  const [form] = Form.useForm()
  const query = useQuery({
    queryKey: ['map-tiles'],
    queryFn: () => systemApi.listMapTiles(),
  })

  const createMut = useMutation({
    mutationFn: systemApi.createMapTile,
    onSuccess: () => {
      message.success('已登记')
      setOpen(false)
      form.resetFields()
      qc.invalidateQueries({ queryKey: ['map-tiles'] })
    },
  })

  const updateMut = useMutation({
    mutationFn: ({ id, enabled }: { id: string; enabled: boolean }) =>
      systemApi.updateMapTile(id, { enabled }),
    onSuccess: () => {
      message.success('已更新')
      qc.invalidateQueries({ queryKey: ['map-tiles'] })
    },
  })

  const columns: ColumnsType<MapTilePack> = [
    { title: '名称', dataIndex: 'name' },
    { title: '本地路径', dataIndex: 'path' },
    {
      title: '启用',
      dataIndex: 'enabled',
      width: 100,
      render: (v: boolean, r) => (
        <Switch
          checked={v}
          onChange={(enabled) => updateMut.mutate({ id: r.id, enabled })}
        />
      ),
    },
    { title: '备注', dataIndex: 'notes' },
  ]

  return (
    <div>
      <div className="page-header">
        <div>
          <h1>离线地图瓦片</h1>
          <p>登记本地瓦片目录并启用（不提供在线下载）</p>
        </div>
        <Button type="primary" onClick={() => setOpen(true)}>
          登记瓦片包
        </Button>
      </div>
      <Alert
        type="info"
        showIcon
        style={{ marginBottom: 16, borderRadius: 12 }}
        message="请将 MBTiles/XYZ 瓦片放到本机目录后登记路径。地图绘界模块将优先使用已启用包；未启用时仅显示地块边界示意。"
      />
      <div className="page-card">
        <Table
          rowKey="id"
          loading={query.isLoading}
          columns={columns}
          dataSource={query.data?.items ?? []}
        />
      </div>
      <Modal
        title="登记瓦片包"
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
          <Form.Item name="path" label="本地路径" rules={[{ required: true }]}>
            <Input placeholder="D:\maps\baise-demo" />
          </Form.Item>
          <Form.Item name="notes" label="备注">
            <Input.TextArea rows={2} />
          </Form.Item>
        </Form>
      </Modal>
    </div>
  )
}
