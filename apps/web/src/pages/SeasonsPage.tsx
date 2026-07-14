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
  Steps,
  Table,
  Tag,
  message,
} from 'antd'
import {
  FLOWER_INDUCTION_METHODS,
  MATURITY_CLASSES,
  PHENOLOGY_STAGES,
  type MaturityClassKey,
  type PhenologyLog,
  type Season,
} from '@agri-sage/shared'
import type { ColumnsType } from 'antd/es/table'
import { phenologyApi, plotApi, seasonApi } from '@/api/modules'
import dayjs from 'dayjs'

const maturityOptions = Object.entries(MATURITY_CLASSES).map(([value, label]) => ({
  value,
  label,
}))

const stageOptions = PHENOLOGY_STAGES.map((s) => ({
  value: s.key,
  label: s.label,
}))

const inductionOptions = Object.entries(FLOWER_INDUCTION_METHODS).map(
  ([value, label]) => ({ value, label }),
)

export function SeasonsPage() {
  const qc = useQueryClient()
  const [seasonOpen, setSeasonOpen] = useState(false)
  const [phenoOpen, setPhenoOpen] = useState(false)
  const [seasonForm] = Form.useForm()
  const [phenoForm] = Form.useForm()

  const seasonsQuery = useQuery({ queryKey: ['seasons'], queryFn: () => seasonApi.list() })
  const phenoQuery = useQuery({ queryKey: ['phenology'], queryFn: () => phenologyApi.list() })
  const plotsQuery = useQuery({ queryKey: ['plots'], queryFn: () => plotApi.list() })

  const seasons = seasonsQuery.data?.items ?? []
  const plots = plotsQuery.data?.items ?? []
  const pheno = phenoQuery.data?.items ?? []

  const stageLabel = (key: string) =>
    PHENOLOGY_STAGES.find((s) => s.key === key)?.label ?? key

  const currentStageIndex = (() => {
    if (!pheno.length) return 0
    const last = [...pheno].sort((a, b) => b.date.localeCompare(a.date))[0]
    const idx = PHENOLOGY_STAGES.findIndex((s) => s.key === last.stageKey)
    return idx >= 0 ? idx : 0
  })()

  const seasonMutation = useMutation({
    mutationFn: (v: Partial<Season> & { window?: [dayjs.Dayjs, dayjs.Dayjs] }) => {
      const { window, ...rest } = v
      return seasonApi.create({
        ...rest,
        harvestWindowStart: window?.[0]?.format('YYYY-MM-DD'),
        harvestWindowEnd: window?.[1]?.format('YYYY-MM-DD'),
      })
    },
    onSuccess: () => {
      message.success('生产季已创建')
      setSeasonOpen(false)
      seasonForm.resetFields()
      qc.invalidateQueries({ queryKey: ['seasons'] })
    },
  })

  const phenoMutation = useMutation({
    mutationFn: (v: {
      seasonId: string
      stageKey: string
      date: dayjs.Dayjs
      flowerInduction?: string
      notes?: string
    }) => {
      const season = seasons.find((s) => s.id === v.seasonId)
      return phenologyApi.create({
        seasonId: v.seasonId,
        plotId: season?.plotId || '',
        stageKey: v.stageKey,
        date: v.date.format('YYYY-MM-DD'),
        flowerInduction: v.flowerInduction,
        notes: v.notes,
      })
    },
    onSuccess: () => {
      message.success('物候已打卡')
      setPhenoOpen(false)
      phenoForm.resetFields()
      qc.invalidateQueries({ queryKey: ['phenology'] })
    },
  })

  const seasonColumns: ColumnsType<Season> = [
    { title: '生产季', dataIndex: 'name' },
    {
      title: '地块',
      dataIndex: 'plotId',
      render: (id) => plots.find((p) => p.id === id)?.name ?? id,
    },
    {
      title: '年度',
      render: (_, r) => `${r.startYear}–${r.endYear}`,
      width: 110,
    },
    {
      title: '熟期',
      dataIndex: 'maturityClass',
      width: 80,
      render: (v?: MaturityClassKey) => (v ? MATURITY_CLASSES[v] : '—'),
    },
    {
      title: '采收窗',
      width: 200,
      render: (_, r) =>
        r.harvestWindowStart
          ? `${r.harvestWindowStart} ~ ${r.harvestWindowEnd || '—'}`
          : '—',
    },
    {
      title: '目标产量(kg)',
      dataIndex: 'targetYieldKg',
      width: 120,
    },
  ]

  const phenoColumns: ColumnsType<PhenologyLog> = [
    { title: '日期', dataIndex: 'date', width: 120 },
    {
      title: '物候',
      dataIndex: 'stageKey',
      width: 140,
      render: (k) => <Tag color="green">{stageLabel(k)}</Tag>,
    },
    {
      title: '催花方式',
      dataIndex: 'flowerInduction',
      width: 120,
      render: (k?: string) =>
        k && k in FLOWER_INDUCTION_METHODS
          ? FLOWER_INDUCTION_METHODS[k as keyof typeof FLOWER_INDUCTION_METHODS]
          : k || '—',
    },
    {
      title: '地块',
      dataIndex: 'plotId',
      render: (id) => plots.find((p) => p.id === id)?.name ?? id,
    },
    { title: '备注', dataIndex: 'notes' },
  ]

  return (
    <div>
      <div className="page-header">
        <div>
          <h1>生产季与物候</h1>
          <p>芒果物候打卡 · 早中晚熟采收窗 · 催花方式</p>
        </div>
        <Space>
          <Button onClick={() => setPhenoOpen(true)}>物候打卡</Button>
          <Button
            type="primary"
            onClick={() => {
              seasonForm.resetFields()
              seasonForm.setFieldsValue({
                startYear: 2025,
                endYear: 2026,
                name: '2025–2026 季',
                maturityClass: 'mid',
              })
              setSeasonOpen(true)
            }}
          >
            新建生产季
          </Button>
        </Space>
      </div>

      <div className="page-card" style={{ marginBottom: 16 }}>
        <div className="page-header" style={{ marginBottom: 16 }}>
          <div>
            <h1 style={{ fontSize: 18 }}>物候进度</h1>
            <p>根据最近打卡节点高亮</p>
          </div>
        </div>
        <Steps
          size="small"
          current={currentStageIndex}
          items={PHENOLOGY_STAGES.map((s) => ({ title: s.label }))}
          style={{ overflowX: 'auto', paddingBottom: 8 }}
        />
      </div>

      <div className="page-card" style={{ marginBottom: 16 }}>
        <h1 style={{ fontSize: 18, marginTop: 0 }}>生产季列表</h1>
        <Table
          rowKey="id"
          loading={seasonsQuery.isLoading}
          columns={seasonColumns}
          dataSource={seasons}
          pagination={false}
        />
      </div>

      <div className="page-card">
        <h1 style={{ fontSize: 18, marginTop: 0 }}>物候打卡记录</h1>
        <Table
          rowKey="id"
          loading={phenoQuery.isLoading}
          columns={phenoColumns}
          dataSource={[...pheno].sort((a, b) => b.date.localeCompare(a.date))}
          pagination={false}
        />
      </div>

      <Modal
        title="新建生产季"
        open={seasonOpen}
        onCancel={() => setSeasonOpen(false)}
        onOk={() => seasonForm.submit()}
        confirmLoading={seasonMutation.isPending}
        destroyOnClose
      >
        <Form
          form={seasonForm}
          layout="vertical"
          onFinish={(v) => seasonMutation.mutate(v)}
        >
          <Form.Item name="plotId" label="地块" rules={[{ required: true }]}>
            <Select
              options={plots.map((p) => ({ value: p.id, label: p.name }))}
            />
          </Form.Item>
          <Form.Item name="name" label="名称" rules={[{ required: true }]}>
            <Input />
          </Form.Item>
          <Space>
            <Form.Item name="startYear" label="起始年" rules={[{ required: true }]}>
              <InputNumber style={{ width: 120 }} />
            </Form.Item>
            <Form.Item name="endYear" label="结束年" rules={[{ required: true }]}>
              <InputNumber style={{ width: 120 }} />
            </Form.Item>
          </Space>
          <Form.Item name="maturityClass" label="熟期类型">
            <Select options={maturityOptions} />
          </Form.Item>
          <Form.Item name="window" label="采收窗口">
            <DatePicker.RangePicker style={{ width: '100%' }} />
          </Form.Item>
          <Form.Item name="targetYieldKg" label="目标产量(kg)">
            <InputNumber min={0} style={{ width: '100%' }} />
          </Form.Item>
          <Form.Item name="notes" label="备注">
            <Input.TextArea rows={2} />
          </Form.Item>
        </Form>
      </Modal>

      <Modal
        title="物候打卡"
        open={phenoOpen}
        onCancel={() => setPhenoOpen(false)}
        onOk={() => phenoForm.submit()}
        confirmLoading={phenoMutation.isPending}
        destroyOnClose
      >
        <Form
          form={phenoForm}
          layout="vertical"
          initialValues={{ date: dayjs(), stageKey: 'flower_bud' }}
          onFinish={(v) => phenoMutation.mutate(v)}
        >
          <Form.Item name="seasonId" label="生产季" rules={[{ required: true }]}>
            <Select
              options={seasons.map((s) => ({
                value: s.id,
                label: `${s.name} · ${plots.find((p) => p.id === s.plotId)?.name || s.plotId}`,
              }))}
            />
          </Form.Item>
          <Form.Item name="stageKey" label="物候期" rules={[{ required: true }]}>
            <Select options={stageOptions} />
          </Form.Item>
          <Form.Item name="date" label="日期" rules={[{ required: true }]}>
            <DatePicker style={{ width: '100%' }} />
          </Form.Item>
          <Form.Item name="flowerInduction" label="催花方式（可选）">
            <Select allowClear options={inductionOptions} />
          </Form.Item>
          <Form.Item name="notes" label="备注">
            <Input.TextArea rows={2} />
          </Form.Item>
        </Form>
      </Modal>
    </div>
  )
}
