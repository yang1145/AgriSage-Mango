import { useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import {
  Button,
  Form,
  Input,
  Modal,
  Select,
  Space,
  Switch,
  Table,
  Tag,
  message,
} from 'antd'
import {
  TREE_AGE_STAGES,
  type TreeAgeStageKey,
  type TreeRecord,
} from '@agri-sage/shared'
import type { ColumnsType } from 'antd/es/table'
import { plotApi, treeApi } from '@/api/modules'

const ageOptions = Object.entries(TREE_AGE_STAGES).map(([value, label]) => ({
  value,
  label,
}))

export function TreesPage() {
  const qc = useQueryClient()
  const [plotId, setPlotId] = useState<string | undefined>()
  const [open, setOpen] = useState(false)
  const [form] = Form.useForm()

  const plotsQuery = useQuery({ queryKey: ['plots'], queryFn: () => plotApi.list() })
  const treesQuery = useQuery({
    queryKey: ['trees', plotId ?? 'all'],
    queryFn: () => treeApi.listByPlot(plotId),
  })

  const createMutation = useMutation({
    mutationFn: (values: Partial<TreeRecord> & { riskTagsText?: string }) => {
      const { riskTagsText, ...rest } = values
      return treeApi.create({
        ...rest,
        riskTags: riskTagsText
          ? riskTagsText.split(/[,，、]/).map((s) => s.trim()).filter(Boolean)
          : undefined,
      })
    },
    onSuccess: () => {
      message.success('树体已登记')
      setOpen(false)
      form.resetFields()
      qc.invalidateQueries({ queryKey: ['trees'] })
    },
  })

  const columns: ColumnsType<TreeRecord> = [
    { title: '编号', dataIndex: 'code', width: 120, render: (v, r) => v || r.id },
    {
      title: '地块',
      dataIndex: 'plotId',
      width: 140,
      render: (id) => plotsQuery.data?.items.find((p) => p.id === id)?.name ?? id,
    },
    { title: '品种', dataIndex: 'variety', width: 110 },
    {
      title: '砧木/实生',
      width: 120,
      render: (_, r) => (r.isSeedling ? '实生' : r.rootstock || '—'),
    },
    { title: '定植日', dataIndex: 'plantDate', width: 120 },
    {
      title: '树龄阶段',
      dataIndex: 'ageStage',
      width: 100,
      render: (v?: string) =>
        v && v in TREE_AGE_STAGES
          ? TREE_AGE_STAGES[v as TreeAgeStageKey]
          : v || '—',
    },
    { title: '株行距', dataIndex: 'rowSpacing', width: 90 },
    { title: '树势', dataIndex: 'treeVigor', width: 70 },
    {
      title: '风险标记',
      dataIndex: 'riskTags',
      render: (tags?: string[]) =>
        tags?.length ? tags.map((t) => <Tag color="orange" key={t}>{t}</Tag>) : '—',
    },
  ]

  return (
    <div>
      <div className="page-header">
        <div>
          <h1>树体档案</h1>
          <p>地块级 / 株级 · 砧木实生 · 炭疽/果实蝇等风险标记</p>
        </div>
        <Button
          type="primary"
          onClick={() => {
            form.resetFields()
            form.setFieldsValue({
              plotId: plotId || plotsQuery.data?.items[0]?.id,
              variety: '桂七芒',
              ageStage: 'peak',
            })
            setOpen(true)
          }}
        >
          登记树体
        </Button>
      </div>

      <div className="page-card">
        <Space style={{ marginBottom: 16 }}>
          <span>所属地块</span>
          <Select
            allowClear
            placeholder="全部地块"
            style={{ width: 240 }}
            value={plotId}
            options={(plotsQuery.data?.items ?? []).map((p) => ({
              value: p.id,
              label: p.name,
            }))}
            onChange={setPlotId}
          />
        </Space>
        <Table
          rowKey="id"
          loading={treesQuery.isLoading}
          columns={columns}
          dataSource={treesQuery.data?.items ?? []}
          pagination={{ pageSize: 10 }}
        />
      </div>

      <Modal
        title="登记树体"
        open={open}
        onCancel={() => setOpen(false)}
        onOk={() => form.submit()}
        confirmLoading={createMutation.isPending}
        destroyOnClose
      >
        <Form
          form={form}
          layout="vertical"
          onFinish={(v) => createMutation.mutate(v)}
        >
          <Form.Item name="plotId" label="地块" rules={[{ required: true }]}>
            <Select
              options={(plotsQuery.data?.items ?? []).map((p) => ({
                value: p.id,
                label: p.name,
              }))}
            />
          </Form.Item>
          <Form.Item name="code" label="编号">
            <Input placeholder="如 E-01-012" />
          </Form.Item>
          <Form.Item name="variety" label="品种" rules={[{ required: true }]}>
            <Input />
          </Form.Item>
          <Form.Item name="isSeedling" label="实生苗" valuePropName="checked">
            <Switch />
          </Form.Item>
          <Form.Item name="rootstock" label="砧木">
            <Input placeholder="土芒砧等" />
          </Form.Item>
          <Form.Item name="plantDate" label="定植日">
            <Input placeholder="YYYY-MM-DD" />
          </Form.Item>
          <Form.Item name="ageStage" label="树龄阶段">
            <Select options={ageOptions} />
          </Form.Item>
          <Form.Item name="rowSpacing" label="株行距">
            <Input />
          </Form.Item>
          <Form.Item name="treeVigor" label="树势">
            <Select
              allowClear
              options={['强', '中', '弱'].map((v) => ({ value: v, label: v }))}
            />
          </Form.Item>
          <Form.Item name="riskTagsText" label="风险标记">
            <Input placeholder="多个用顿号分隔，如：炭疽病观察、果实蝇" />
          </Form.Item>
          <Form.Item name="notes" label="备注">
            <Input.TextArea rows={2} />
          </Form.Item>
        </Form>
      </Modal>
    </div>
  )
}
