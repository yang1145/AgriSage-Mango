import { useEffect, useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import {
  Alert,
  Button,
  Form,
  Input,
  InputNumber,
  Modal,
  Progress,
  Space,
  Switch,
  Table,
  Tag,
  message,
} from 'antd'
import type { ColumnsType } from 'antd/es/table'
import type { MapTilePack } from '@agri-sage/shared'
import { systemApi } from '@/api/modules'
import { RegionSelectMap, type RegionBBox } from '@/components/map/RegionSelectMap'

const statusMap: Record<string, { color: string; text: string }> = {
  pending: { color: 'default', text: '等待中' },
  downloading: { color: 'processing', text: '下载中' },
  ready: { color: 'success', text: '就绪' },
  error: { color: 'error', text: '失败' },
  cancelled: { color: 'warning', text: '已取消' },
}

export function MapTilesPage() {
  const qc = useQueryClient()
  const [open, setOpen] = useState(false)
  /** Modal 动画结束后再挂载地图，避免灰屏 */
  const [mapReady, setMapReady] = useState(false)
  const [bbox, setBbox] = useState<RegionBBox | null>(null)
  const [estimate, setEstimate] = useState<string>('')
  const [form] = Form.useForm()

  const query = useQuery({
    queryKey: ['map-tiles'],
    queryFn: () => systemApi.listMapTiles(),
    refetchInterval: (q) => {
      const items = q.state.data?.items ?? []
      return items.some((i) => i.status === 'downloading' || i.status === 'pending')
        ? 2000
        : false
    },
  })

  const estimateMut = useMutation({
    mutationFn: systemApi.estimateTiles,
    onSuccess: (res) => setEstimate(res.message),
    onError: (e: Error) => message.error(e.message),
  })

  const downloadMut = useMutation({
    mutationFn: systemApi.downloadTiles,
    onSuccess: (res) => {
      message.success(`已开始下载，预计约 ${res.job.estimated} 张瓦片`)
      setOpen(false)
      form.resetFields()
      setBbox(null)
      setEstimate('')
      qc.invalidateQueries({ queryKey: ['map-tiles'] })
      qc.invalidateQueries({ queryKey: ['map-active'] })
    },
    onError: (e: Error) => message.error(e.message),
  })

  const updateMut = useMutation({
    mutationFn: ({ id, enabled }: { id: string; enabled: boolean }) =>
      systemApi.updateMapTile(id, { enabled }),
    onSuccess: () => {
      message.success('已更新底图模式')
      qc.invalidateQueries({ queryKey: ['map-tiles'] })
      qc.invalidateQueries({ queryKey: ['map-active'] })
    },
  })

  const cancelMut = useMutation({
    mutationFn: systemApi.cancelTileDownload,
    onSuccess: () => {
      message.info('已请求取消')
      qc.invalidateQueries({ queryKey: ['map-tiles'] })
    },
  })

  const removeMut = useMutation({
    mutationFn: systemApi.removeMapTile,
    onSuccess: () => {
      message.success('已删除')
      qc.invalidateQueries({ queryKey: ['map-tiles'] })
      qc.invalidateQueries({ queryKey: ['map-active'] })
    },
  })

  useEffect(() => {
    if (!bbox) return
    const minZoom = form.getFieldValue('minZoom') ?? 11
    const maxZoom = form.getFieldValue('maxZoom') ?? 14
    estimateMut.mutate({ ...bbox, minZoom, maxZoom })
  }, [bbox]) // eslint-disable-line react-hooks/exhaustive-deps

  const columns: ColumnsType<MapTilePack> = [
    { title: '名称', dataIndex: 'name', width: 140 },
    {
      title: '来源',
      dataIndex: 'source',
      width: 80,
      render: (v) => (v === 'amap' ? '高德' : v || '本地'),
    },
    {
      title: '状态',
      dataIndex: 'status',
      width: 100,
      render: (s?: string) => {
        const m = statusMap[s || 'ready'] || statusMap.ready
        return <Tag color={m.color}>{m.text}</Tag>
      },
    },
    {
      title: '进度',
      dataIndex: 'progress',
      width: 140,
      render: (p: number | undefined, r: MapTilePack) =>
        r.status === 'downloading' || r.status === 'pending' ? (
          <Progress percent={Math.round(p || 0)} size="small" />
        ) : (
          `${Math.round(p || 100)}%`
        ),
    },
    { title: '瓦片数', dataIndex: 'tileCount', width: 90 },
    {
      title: '缩放',
      width: 90,
      render: (_, r) =>
        r.minZoom != null ? `${r.minZoom}-${r.maxZoom}` : '—',
    },
    {
      title: '启用离线',
      dataIndex: 'enabled',
      width: 100,
      render: (v: boolean, r) => (
        <Switch
          checked={v}
          disabled={r.status !== 'ready'}
          onChange={(enabled) => updateMut.mutate({ id: r.id, enabled })}
        />
      ),
    },
    {
      title: '操作',
      width: 160,
      render: (_, r) => (
        <Space>
          {(r.status === 'downloading' || r.status === 'pending') && (
            <Button size="small" onClick={() => cancelMut.mutate(r.id)}>
              取消
            </Button>
          )}
          <Button size="small" danger onClick={() => removeMut.mutate(r.id)}>
            删除
          </Button>
        </Space>
      ),
    },
  ]

  return (
    <div>
      <div className="page-header">
        <div>
          <h1>离线地图瓦片</h1>
          <p>默认高德在线底图 · 可框选区域下载离线包</p>
        </div>
        <Button type="primary" onClick={() => setOpen(true)}>
          选区下载
        </Button>
      </div>

      <Alert
        type="info"
        showIcon
        style={{ marginBottom: 16, borderRadius: 12 }}
        message="地图默认使用高德在线瓦片。按住 Shift 拖拽框选区域后下载到本地；启用离线包后总览/绘界将优先使用离线瓦片。单次建议 ≤8000 张，maxZoom 建议 13–15。"
      />

      <div className="page-card">
        <Table
          rowKey="id"
          loading={query.isLoading}
          columns={columns}
          dataSource={query.data?.items ?? []}
          pagination={false}
        />
      </div>

      <Modal
        title="选区下载离线瓦片（高德）"
        open={open}
        width={820}
        onCancel={() => {
          setOpen(false)
          setMapReady(false)
        }}
        onOk={() => form.submit()}
        confirmLoading={downloadMut.isPending}
        okText="开始下载"
        destroyOnClose
        afterOpenChange={(visible) => {
          if (visible) {
            // 等 Modal 布局完成再挂载 Leaflet
            window.setTimeout(() => setMapReady(true), 80)
          } else {
            setMapReady(false)
            setBbox(null)
            setEstimate('')
          }
        }}
      >
        <Alert
          type="warning"
          showIcon
          style={{ marginBottom: 12, borderRadius: 10 }}
          message="按住 Shift 键拖拽框选范围。请遵守高德地图服务条款，仅供本机离线管理使用。"
        />
        <RegionSelectMap
          value={bbox}
          onChange={setBbox}
          height={360}
          active={mapReady}
        />
        {estimate && (
          <div style={{ margin: '10px 0', color: '#374151' }}>预估：{estimate}</div>
        )}
        {bbox && (
          <div style={{ marginBottom: 8, fontSize: 12, color: '#6b7280' }}>
            已选：西{bbox.west.toFixed(4)} 南{bbox.south.toFixed(4)} 东
            {bbox.east.toFixed(4)} 北{bbox.north.toFixed(4)}
          </div>
        )}
        <Form
          form={form}
          layout="vertical"
          style={{ marginTop: 12 }}
          initialValues={{ minZoom: 11, maxZoom: 14, enable: true }}
          onFinish={(v) => {
            if (!bbox) {
              message.warning('请先框选区域（Shift + 拖拽）')
              return
            }
            downloadMut.mutate({
              name: v.name,
              ...bbox,
              minZoom: v.minZoom,
              maxZoom: v.maxZoom,
              enable: v.enable,
              notes: v.notes,
            })
          }}
        >
          <Form.Item name="name" label="包名称" rules={[{ required: true }]}>
            <Input placeholder="如：田阳示范区" />
          </Form.Item>
          <Space>
            <Form.Item name="minZoom" label="最小缩放">
              <InputNumber min={8} max={16} />
            </Form.Item>
            <Form.Item name="maxZoom" label="最大缩放">
              <InputNumber min={8} max={16} />
            </Form.Item>
            <Form.Item name="enable" label="下载后启用" valuePropName="checked">
              <Switch />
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
