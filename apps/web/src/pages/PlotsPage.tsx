import { useMemo, useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import {
  Button,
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
import { useNavigate } from 'react-router-dom'
import {
  MATURITY_CLASSES,
  PLOT_STATUS,
  type MaturityClassKey,
  type Plot,
  type PlotStatusKey,
} from '@agri-sage/shared'
import type { ColumnsType } from 'antd/es/table'
import { plotApi } from '@/api/modules'
import { BoundaryEditor } from '@/components/map/BoundaryEditor'

const statusOptions = Object.entries(PLOT_STATUS).map(([value, label]) => ({
  value,
  label,
}))

const maturityOptions = Object.entries(MATURITY_CLASSES).map(([value, label]) => ({
  value,
  label,
}))

const statusColor: Record<string, string> = {
  idle: 'default',
  young: 'blue',
  fruiting: 'green',
  harvesting: 'gold',
  fallow: 'default',
  risk: 'red',
}

export function PlotsPage() {
  const navigate = useNavigate()
  const qc = useQueryClient()
  const [keyword, setKeyword] = useState('')
  const [status, setStatus] = useState<string | undefined>()
  const [open, setOpen] = useState(false)
  const [editing, setEditing] = useState<Plot | null>(null)
  const [boundary, setBoundary] = useState<[number, number][] | undefined>()
  const [form] = Form.useForm()

  const query = useQuery({
    queryKey: ['plots', keyword, status],
    queryFn: () => plotApi.list({ keyword: keyword || undefined, status }),
  })

  const saveMutation = useMutation({
    mutationFn: async (values: Partial<Plot>) => {
      const payload = { ...values, boundary }
      if (editing) return plotApi.update(editing.id, payload)
      return plotApi.create(payload)
    },
    onSuccess: () => {
      message.success(editing ? '地块已更新' : '地块已创建')
      setOpen(false)
      setEditing(null)
      setBoundary(undefined)
      form.resetFields()
      qc.invalidateQueries({ queryKey: ['plots'] })
    },
    onError: (e: Error) => message.error(e.message),
  })

  const columns: ColumnsType<Plot> = useMemo(
    () => [
      { title: '名称', dataIndex: 'name' },
      { title: '乡镇', dataIndex: 'township', width: 150 },
      { title: '品种', dataIndex: 'variety', width: 110 },
      {
        title: '熟期',
        dataIndex: 'maturityClass',
        width: 80,
        render: (v?: MaturityClassKey) => (v ? MATURITY_CLASSES[v] : '—'),
      },
      { title: '面积(亩)', dataIndex: 'areaMu', width: 90 },
      { title: '株数', dataIndex: 'treeCount', width: 80 },
      {
        title: '状态',
        dataIndex: 'status',
        width: 100,
        render: (s: PlotStatusKey) => (
          <Tag color={statusColor[s]}>{PLOT_STATUS[s]}</Tag>
        ),
      },
      {
        title: '操作',
        width: 160,
        render: (_, row) => (
          <Space>
            <Button type="link" onClick={() => navigate(`/plots/${row.id}`)}>
              详情
            </Button>
            <Button
              type="link"
              onClick={() => {
                setEditing(row)
                form.setFieldsValue(row)
                setBoundary(row.boundary)
                setOpen(true)
              }}
            >
              编辑
            </Button>
          </Space>
        ),
      },
    ],
    [navigate, form],
  )

  return (
    <div>
      <div className="page-header">
        <div>
          <h1>地块建档</h1>
          <p>芒果园地块建档 · 熟期与品种信息</p>
        </div>
        <Button
          type="primary"
          onClick={() => {
            setEditing(null)
            form.resetFields()
            form.setFieldsValue({ status: 'young', areaMu: 1 })
            setBoundary(undefined)
            setOpen(true)
          }}
        >
          新建地块
        </Button>
      </div>

      <div className="page-card">
        <Space wrap style={{ marginBottom: 16 }}>
          <Input.Search
            allowClear
            placeholder="搜索名称 / 品种 / 乡镇"
            style={{ width: 260 }}
            onSearch={setKeyword}
            onChange={(e) => {
              if (!e.target.value) setKeyword('')
            }}
          />
          <Select
            allowClear
            placeholder="状态"
            style={{ width: 140 }}
            options={statusOptions}
            onChange={setStatus}
          />
        </Space>

        <Table
          rowKey="id"
          loading={query.isLoading}
          columns={columns}
          dataSource={query.data?.items ?? []}
          pagination={{ pageSize: 10 }}
        />
      </div>

      <Modal
        title={editing ? '编辑地块' : '新建地块'}
        open={open}
        onCancel={() => setOpen(false)}
        onOk={() => form.submit()}
        confirmLoading={saveMutation.isPending}
        width={860}
        destroyOnClose
      >
        <Form
          form={form}
          layout="vertical"
          onFinish={(values) => saveMutation.mutate(values)}
        >
          <Form.Item name="name" label="地块名称" rules={[{ required: true }]}>
            <Input placeholder="如：东坡一号园" />
          </Form.Item>
          <div style={{ marginBottom: 12 }}>
            <div style={{ marginBottom: 8, fontWeight: 500 }}>地图绘界（可选）</div>
            <BoundaryEditor
              value={boundary}
              onChange={(b, area) => {
                setBoundary(b)
                if (area > 0) form.setFieldValue('areaMu', area)
              }}
              height={300}
            />
            <div style={{ marginTop: 6, fontSize: 12, color: '#6b7280' }}>
              使用右上角多边形工具绘制；面积将自动估算填入
            </div>
          </div>
          <Space wrap size="middle" style={{ display: 'flex' }}>
            <Form.Item name="areaMu" label="面积(亩)" rules={[{ required: true }]}>
              <InputNumber min={0.1} step={0.1} style={{ width: 140 }} />
            </Form.Item>
            <Form.Item name="status" label="状态" rules={[{ required: true }]}>
              <Select options={statusOptions} style={{ width: 140 }} />
            </Form.Item>
            <Form.Item name="maturityClass" label="熟期类型">
              <Select allowClear options={maturityOptions} style={{ width: 140 }} />
            </Form.Item>
          </Space>
          <Space wrap size="middle" style={{ display: 'flex' }}>
            <Form.Item name="variety" label="主栽品种">
              <Input placeholder="桂七芒 / 台农…" style={{ width: 160 }} />
            </Form.Item>
            <Form.Item name="plantYear" label="建园年">
              <InputNumber min={1980} max={2100} style={{ width: 120 }} />
            </Form.Item>
            <Form.Item name="treeCount" label="株数">
              <InputNumber min={0} style={{ width: 120 }} />
            </Form.Item>
          </Space>
          <Form.Item name="township" label="乡镇/产区">
            <Input placeholder="如：田阳区那坡镇" />
          </Form.Item>
          <Space wrap size="middle" style={{ display: 'flex' }}>
            <Form.Item name="soil" label="土壤">
              <Input style={{ width: 140 }} />
            </Form.Item>
            <Form.Item name="irrigation" label="灌溉">
              <Input style={{ width: 140 }} />
            </Form.Item>
            <Form.Item name="drainage" label="排水">
              <Input style={{ width: 140 }} />
            </Form.Item>
            <Form.Item name="rowSpacing" label="株行距">
              <Input placeholder="4×5m" style={{ width: 120 }} />
            </Form.Item>
          </Space>
          <Form.Item name="notes" label="备注">
            <Input.TextArea rows={2} />
          </Form.Item>
        </Form>
      </Modal>
    </div>
  )
}
