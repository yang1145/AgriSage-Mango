import { useMemo, useState } from 'react'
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
import {
  FARM_WORK_TYPES,
  FERTILIZE_WINDOWS,
  FLOWER_FRUIT_ACTIONS,
  HARVEST_DESTINATIONS,
  MATURITY_GRADES,
  type FarmWork,
  type FarmWorkTypeKey,
} from '@agri-sage/shared'
import type { ColumnsType } from 'antd/es/table'
import { farmWorkApi, plotApi } from '@/api/modules'
import dayjs from 'dayjs'

const typeOptions = Object.entries(FARM_WORK_TYPES).map(([value, label]) => ({
  value,
  label,
}))

const typeColor: Record<string, string> = {
  fertilize: 'green',
  irrigate: 'blue',
  prune: 'purple',
  flower_fruit: 'gold',
  pest: 'red',
  harvest: 'orange',
}

function summarizePayload(type: FarmWorkTypeKey, payload: Record<string, unknown>, notes?: string) {
  if (notes) return notes
  const p = payload || {}
  switch (type) {
    case 'fertilize':
      return [p.window && FERTILIZE_WINDOWS[p.window as keyof typeof FERTILIZE_WINDOWS], p.npk, p.amountKg && `${p.amountKg}kg`, p.method]
        .filter(Boolean)
        .join(' · ')
    case 'flower_fruit':
      return [
        p.action && FLOWER_FRUIT_ACTIONS[p.action as keyof typeof FLOWER_FRUIT_ACTIONS],
        p.method,
      ]
        .filter(Boolean)
        .join(' · ')
    case 'pest':
      return [p.name, p.severity && `程度${p.severity}`, p.treatment].filter(Boolean).join(' · ')
    case 'harvest': {
      const dest =
        p.destination &&
        HARVEST_DESTINATIONS[p.destination as keyof typeof HARVEST_DESTINATIONS]
      const mat =
        p.maturity && MATURITY_GRADES[p.maturity as keyof typeof MATURITY_GRADES]
      return [
        p.yieldKg && `${p.yieldKg}kg`,
        mat,
        dest,
        p.brix && `糖度${p.brix}`,
        p.unitPrice && `¥${p.unitPrice}/kg`,
        p.outputValue && `产值¥${p.outputValue}`,
      ]
        .filter(Boolean)
        .join(' · ')
    }
    default:
      return Object.entries(p)
        .slice(0, 4)
        .map(([k, v]) => `${k}:${String(v)}`)
        .join(' · ')
  }
}

export function FarmWorksPage() {
  const qc = useQueryClient()
  const [type, setType] = useState<string | undefined>()
  const [open, setOpen] = useState(false)
  const [form] = Form.useForm()
  const workType = Form.useWatch('type', form) as FarmWorkTypeKey | undefined

  const plotsQuery = useQuery({ queryKey: ['plots'], queryFn: () => plotApi.list() })
  const worksQuery = useQuery({
    queryKey: ['farm-works', type],
    queryFn: () => farmWorkApi.list({ type }),
  })

  const plots = plotsQuery.data?.items ?? []

  const createMutation = useMutation({
    mutationFn: async (values: Record<string, unknown>) => {
      const t = values.type as FarmWorkTypeKey
      const date = (values.date as dayjs.Dayjs).format('YYYY-MM-DD')
      let payload: Record<string, unknown> = {}

      if (t === 'fertilize') {
        payload = {
          window: values.window,
          npk: values.npk,
          amountKg: values.amountKg,
          method: values.method,
        }
      } else if (t === 'irrigate') {
        payload = {
          method: values.method,
          amount: values.amount,
          source: values.source,
          rainfed: values.rainfed,
        }
      } else if (t === 'prune') {
        payload = { method: values.method }
      } else if (t === 'flower_fruit') {
        payload = { action: values.action, method: values.method }
      } else if (t === 'pest') {
        payload = {
          name: values.pestName,
          part: values.part,
          severity: values.severity,
          treatment: values.treatment,
          effect: values.effect,
        }
      } else if (t === 'harvest') {
        const yieldKg = Number(values.yieldKg || 0)
        const unitPrice = Number(values.unitPrice || 0)
        payload = {
          yieldKg,
          fruitWeightG: values.fruitWeightG,
          brix: values.brix,
          maturity: values.maturity,
          grade: values.grade,
          destination: values.destination,
          unitPrice,
          fee: values.fee,
          postHarvest: values.postHarvest,
          outputValue: yieldKg * unitPrice,
        }
      }

      return farmWorkApi.create({
        plotId: values.plotId as string,
        type: t,
        date,
        payload,
        notes: values.notes as string | undefined,
      })
    },
    onSuccess: () => {
      message.success('农事已记录')
      setOpen(false)
      form.resetFields()
      qc.invalidateQueries({ queryKey: ['farm-works'] })
    },
    onError: (e: Error) => message.error(e.message),
  })

  const columns: ColumnsType<FarmWork> = useMemo(
    () => [
      { title: '日期', dataIndex: 'date', width: 110 },
      {
        title: '类型',
        dataIndex: 'type',
        width: 100,
        render: (t: FarmWorkTypeKey) => (
          <Tag color={typeColor[t]}>{FARM_WORK_TYPES[t]}</Tag>
        ),
      },
      {
        title: '地块',
        dataIndex: 'plotId',
        width: 140,
        render: (id) => plots.find((p) => p.id === id)?.name ?? id,
      },
      {
        title: '内容',
        render: (_, row) => summarizePayload(row.type, row.payload, row.notes),
      },
    ],
    [plots],
  )

  return (
    <div>
      <div className="page-header">
        <div>
          <h1>农事记录</h1>
          <p>施肥窗口 · 催花控梢 · 病虫 · 采收成熟度/后熟/鲜果加工</p>
        </div>
        <Button
          type="primary"
          onClick={() => {
            form.resetFields()
            form.setFieldsValue({
              date: dayjs(),
              type: 'fertilize',
              window: 'fruit_expand',
              destination: 'fresh',
              maturity: 'half',
            })
            setOpen(true)
          }}
        >
          + 记一笔
        </Button>
      </div>

      <div className="page-card">
        <Space style={{ marginBottom: 16 }}>
          <Select
            allowClear
            placeholder="农事类型"
            style={{ width: 160 }}
            options={typeOptions}
            onChange={setType}
          />
        </Space>
        <Table
          rowKey="id"
          loading={worksQuery.isLoading}
          columns={columns}
          dataSource={[...(worksQuery.data?.items ?? [])].sort((a, b) =>
            b.date.localeCompare(a.date),
          )}
          pagination={{ pageSize: 10 }}
        />
      </div>

      <Modal
        title="记一笔农事"
        open={open}
        onCancel={() => setOpen(false)}
        onOk={() => form.submit()}
        confirmLoading={createMutation.isPending}
        width={560}
        destroyOnClose
        okText="保存"
      >
        <Form
          form={form}
          layout="vertical"
          onFinish={(v) => createMutation.mutate(v)}
        >
          <Form.Item name="plotId" label="地块" rules={[{ required: true }]}>
            <Select
              options={plots.map((p) => ({ value: p.id, label: p.name }))}
              placeholder="选择地块"
            />
          </Form.Item>
          <Form.Item name="type" label="类型" rules={[{ required: true }]}>
            <Select options={typeOptions} />
          </Form.Item>
          <Form.Item name="date" label="日期" rules={[{ required: true }]}>
            <DatePicker style={{ width: '100%' }} />
          </Form.Item>

          {workType === 'fertilize' && (
            <>
              <Form.Item name="window" label="施肥窗口">
                <Select
                  options={Object.entries(FERTILIZE_WINDOWS).map(([value, label]) => ({
                    value,
                    label,
                  }))}
                />
              </Form.Item>
              <Space>
                <Form.Item name="npk" label="N-P-K">
                  <Input placeholder="15-15-15" style={{ width: 140 }} />
                </Form.Item>
                <Form.Item name="amountKg" label="用量(kg)">
                  <InputNumber min={0} style={{ width: 120 }} />
                </Form.Item>
                <Form.Item name="method" label="方式">
                  <Input style={{ width: 120 }} />
                </Form.Item>
              </Space>
            </>
          )}

          {workType === 'irrigate' && (
            <>
              <Form.Item name="method" label="灌溉方式">
                <Input placeholder="滴灌/喷灌/漫灌" />
              </Form.Item>
              <Form.Item name="amount" label="水量">
                <Input placeholder="雨养可留空" />
              </Form.Item>
              <Form.Item name="source" label="水源">
                <Input />
              </Form.Item>
            </>
          )}

          {workType === 'prune' && (
            <Form.Item name="method" label="修剪类型">
              <Select
                options={[
                  '整形',
                  '疏枝',
                  '回缩',
                  '短截',
                  '抹芽控梢',
                  '采后修剪',
                ].map((v) => ({ value: v, label: v }))}
              />
            </Form.Item>
          )}

          {workType === 'flower_fruit' && (
            <>
              <Form.Item name="action" label="花果管理" rules={[{ required: true }]}>
                <Select
                  options={Object.entries(FLOWER_FRUIT_ACTIONS).map(([value, label]) => ({
                    value,
                    label,
                  }))}
                />
              </Form.Item>
              <Form.Item name="method" label="方法说明">
                <Input placeholder="如：药剂催花、控水" />
              </Form.Item>
            </>
          )}

          {workType === 'pest' && (
            <>
              <Form.Item name="pestName" label="病虫害" rules={[{ required: true }]}>
                <Select
                  showSearch
                  options={[
                    '炭疽病',
                    '白粉病',
                    '蓟马',
                    '果实蝇',
                    '流胶病',
                    '介壳虫',
                    '叶蝉',
                    '蚜虫',
                    '煤烟病',
                    '日灼',
                    '其他',
                  ].map((v) => ({ value: v, label: v }))}
                />
              </Form.Item>
              <Space>
                <Form.Item name="part" label="部位">
                  <Input style={{ width: 120 }} />
                </Form.Item>
                <Form.Item name="severity" label="程度">
                  <Select
                    style={{ width: 100 }}
                    options={['轻', '中', '重'].map((v) => ({ value: v, label: v }))}
                  />
                </Form.Item>
              </Space>
              <Form.Item name="treatment" label="防治措施">
                <Input />
              </Form.Item>
              <Form.Item name="effect" label="效果">
                <Input />
              </Form.Item>
            </>
          )}

          {workType === 'harvest' && (
            <>
              <Space wrap>
                <Form.Item name="yieldKg" label="产量(kg)" rules={[{ required: true }]}>
                  <InputNumber min={0} style={{ width: 120 }} />
                </Form.Item>
                <Form.Item name="fruitWeightG" label="单果重(g)">
                  <InputNumber min={0} style={{ width: 120 }} />
                </Form.Item>
                <Form.Item name="brix" label="糖度">
                  <InputNumber min={0} step={0.1} style={{ width: 100 }} />
                </Form.Item>
              </Space>
              <Space wrap>
                <Form.Item name="maturity" label="成熟度">
                  <Select
                    style={{ width: 120 }}
                    options={Object.entries(MATURITY_GRADES).map(([value, label]) => ({
                      value,
                      label,
                    }))}
                  />
                </Form.Item>
                <Form.Item name="grade" label="等级">
                  <Input style={{ width: 100 }} placeholder="一级" />
                </Form.Item>
                <Form.Item name="destination" label="去向">
                  <Select
                    style={{ width: 120 }}
                    options={Object.entries(HARVEST_DESTINATIONS).map(
                      ([value, label]) => ({ value, label }),
                    )}
                  />
                </Form.Item>
              </Space>
              <Space wrap>
                <Form.Item name="unitPrice" label="单价(元/kg)">
                  <InputNumber min={0} step={0.1} style={{ width: 120 }} />
                </Form.Item>
                <Form.Item name="fee" label="费用(元)">
                  <InputNumber min={0} style={{ width: 120 }} />
                </Form.Item>
              </Space>
              <Form.Item name="postHarvest" label="后熟/催熟备注">
                <Input placeholder="预冷、催熟方式等" />
              </Form.Item>
            </>
          )}

          <Form.Item name="notes" label="备注">
            <Input.TextArea rows={2} />
          </Form.Item>
        </Form>
      </Modal>
    </div>
  )
}
