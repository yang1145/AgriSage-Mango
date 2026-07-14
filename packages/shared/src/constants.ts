export const APP_NAME = '桂收 · 芒果专用版'
export const APP_NAME_EN = 'AgriSage-Mango'
export const APP_VERSION = '0.1.0'

export const ROLES = {
  owner: '户主',
  member: '家庭成员/工人',
  coop_admin: '合作社管理员',
  technician: '农技员',
  sales: '产销员',
} as const

export type RoleKey = keyof typeof ROLES

export const PLOT_STATUS = {
  idle: '闲置',
  young: '幼树',
  fruiting: '挂果',
  harvesting: '采收中',
  fallow: '休园更新',
  risk: '风险',
} as const

export type PlotStatusKey = keyof typeof PLOT_STATUS

export const TREE_AGE_STAGES = {
  new: '新植',
  young: '幼树',
  early: '初产',
  peak: '盛产',
  aging: '衰老更新',
} as const

export type TreeAgeStageKey = keyof typeof TREE_AGE_STAGES

export const MATURITY_CLASSES = {
  early: '早熟',
  mid: '中熟',
  late: '晚熟',
} as const

export type MaturityClassKey = keyof typeof MATURITY_CLASSES

export const PHENOLOGY_STAGES = [
  { key: 'dormant', label: '休眠/相对休眠' },
  { key: 'flower_bud', label: '花芽分化' },
  { key: 'flowering', label: '抽穗开花' },
  { key: 'fruit_set', label: '坐果' },
  { key: 'drop', label: '生理落果' },
  { key: 'expanding', label: '果实膨大' },
  { key: 'coloring', label: '转色成熟' },
  { key: 'harvest', label: '采收' },
  { key: 'cleanup', label: '清园修剪' },
] as const

export type PhenologyStageKey = (typeof PHENOLOGY_STAGES)[number]['key']

export const FLOWER_INDUCTION_METHODS = {
  chemical: '药剂催花',
  root_prune: '断根',
  girdling: '环割',
  water_stress: '控水',
  tip_control: '控梢',
  other: '其他',
} as const

export const FARM_WORK_TYPES = {
  fertilize: '施肥',
  irrigate: '灌溉',
  prune: '修剪',
  flower_fruit: '花果管理',
  pest: '病虫害',
  harvest: '采收',
} as const

export type FarmWorkTypeKey = keyof typeof FARM_WORK_TYPES

export const FERTILIZE_WINDOWS = {
  pre_bloom: '花前肥',
  fruit_expand: '膨果肥',
  post_harvest: '采后肥',
  other: '其他',
} as const

export const FLOWER_FRUIT_ACTIONS = {
  flower_induction: '催花控梢',
  protect_flower: '保花保果',
  thin: '疏花疏果',
  bagging: '套袋',
  unbagging: '解袋',
} as const

export const HARVEST_DESTINATIONS = {
  fresh: '鲜果',
  process: '加工',
  self: '自用',
  other: '其他',
} as const

export const MATURITY_GRADES = {
  green: '青熟',
  half: '半熟',
  ripe: '完熟',
} as const

export const MEDIA_ANNOTATIONS = {
  lesion: '病斑',
  drop: '落果',
  crack: '裂果',
  sunburn: '日灼',
  pest: '虫伤',
  other: '其他',
} as const

export const RISK_LEVELS = {
  info: '信息',
  warning: '警告',
  critical: '严重',
} as const

export const PHASE_LABELS = {
  P1: 'Phase 1 数据底座',
  'P1-B': 'Phase 1-B 完备',
  P2: 'Phase 2 分析辅助',
  P3: 'Phase 3 产销经营',
} as const

export type PhaseKey = keyof typeof PHASE_LABELS

export const API_PREFIX = '/api'

/** 菜单/路由注册（前端导航与占位共用） */
export const NAV_GROUPS = [
  {
    key: 'orchard',
    label: '果园总览',
    children: [
      { path: '/', label: '果园总览', phase: 'P1' as PhaseKey, ready: true },
      { path: '/plots', label: '地块建档', phase: 'P1' as PhaseKey, ready: true },
      { path: '/trees', label: '树体档案', phase: 'P1' as PhaseKey, ready: true },
      { path: '/seasons', label: '生产季与物候', phase: 'P1' as PhaseKey, ready: true },
      { path: '/farm-works', label: '农事记录', phase: 'P1' as PhaseKey, ready: true },
      { path: '/media', label: '影像库', phase: 'P1-B' as PhaseKey, ready: true },
      { path: '/dictionary', label: '图鉴字典', phase: 'P1' as PhaseKey, ready: true },
    ],
  },
  {
    key: 'analytics',
    label: '分析与辅助',
    children: [
      { path: '/analytics/dashboard', label: '统计看板', phase: 'P2' as PhaseKey, ready: true },
      { path: '/analytics/risks', label: '风险提醒', phase: 'P2' as PhaseKey, ready: true },
      { path: '/analytics/calendar', label: '物候日历', phase: 'P2' as PhaseKey, ready: true },
      { path: '/analytics/advice', label: '农技建议', phase: 'P2' as PhaseKey, ready: true },
      { path: '/analytics/weather', label: '气象辅助', phase: 'P2' as PhaseKey, ready: true },
    ],
  },
  {
    key: 'sales',
    label: '产销经营',
    children: [
      { path: '/sales/batches', label: '采后批次', phase: 'P3' as PhaseKey, ready: true },
      { path: '/sales/channels', label: '客户渠道', phase: 'P3' as PhaseKey, ready: true },
      { path: '/sales/orders', label: '订单回款', phase: 'P3' as PhaseKey, ready: true },
      { path: '/sales/prices', label: '价格行情', phase: 'P3' as PhaseKey, ready: true },
      { path: '/sales/reports', label: '经营报表', phase: 'P3' as PhaseKey, ready: true },
    ],
  },
  {
    key: 'system',
    label: '系统管理',
    children: [
      { path: '/system/import-export', label: '导入导出', phase: 'P1' as PhaseKey, ready: true },
      { path: '/system/map-tiles', label: '离线地图瓦片', phase: 'P1-B' as PhaseKey, ready: true },
      { path: '/system/users', label: '用户管理', phase: 'P1-B' as PhaseKey, ready: true },
      { path: '/system/groups', label: '用户组管理', phase: 'P1-B' as PhaseKey, ready: true },
      { path: '/system/permissions', label: '用户权限管理', phase: 'P1-B' as PhaseKey, ready: true },
      { path: '/system/settings', label: '设置', phase: 'P1' as PhaseKey, ready: true },
    ],
  },
] as const

export const PERMISSION_KEYS = [
  { key: 'orchard.read', label: '果园查看' },
  { key: 'orchard.write', label: '果园录入' },
  { key: 'analytics.read', label: '分析查看' },
  { key: 'sales.read', label: '产销查看' },
  { key: 'sales.write', label: '产销录入' },
  { key: 'system.admin', label: '系统管理' },
] as const

export const DEFAULT_ROLE_PERMISSIONS: Record<RoleKey, string[]> = {
  owner: PERMISSION_KEYS.map((p) => p.key),
  member: ['orchard.read', 'orchard.write', 'analytics.read'],
  coop_admin: ['orchard.read', 'analytics.read', 'sales.read', 'sales.write'],
  technician: ['orchard.read', 'analytics.read'],
  sales: ['orchard.read', 'sales.read', 'sales.write'],
}

export const ORDER_STATUS = {
  pending: '待出库',
  shipped: '在途',
  paid: '已回款',
  cancelled: '已取消',
} as const

/** 默认地图中心：百色芒果产区 */
export const DEFAULT_MAP_CENTER: [number, number] = [23.9, 106.62]
export const DEFAULT_MAP_ZOOM = 11

/** 高德在线瓦片（矢量路网，国内） */
export const AMAP_TILE_URL =
  'https://webrd0{s}.is.autonavi.com/appmaptile?lang=zh_cn&size=1&scale=1&style=8&x={x}&y={y}&z={z}'
export const AMAP_TILE_SUBDOMAINS = ['1', '2', '3', '4']
export const AMAP_ATTRIBUTION = '© 高德地图'
