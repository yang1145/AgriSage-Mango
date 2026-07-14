import type {
  FarmWorkTypeKey,
  MaturityClassKey,
  PlotStatusKey,
  RoleKey,
  TreeAgeStageKey,
} from './constants'

export interface User {
  id: string
  username: string
  name: string
  phone?: string
  role: RoleKey
  orgId?: string
  orgName?: string
  groupIds?: string[]
  createdAt: string
}

export interface AuthSession {
  token: string
  user: User
}

export interface UserGroup {
  id: string
  name: string
  description?: string
  memberCount?: number
}

export interface Plot {
  id: string
  name: string
  areaMu: number
  status: PlotStatusKey
  variety?: string
  maturityClass?: MaturityClassKey
  township?: string
  plantYear?: number
  soil?: string
  elevation?: number
  slope?: string
  irrigation?: string
  drainage?: string
  boundary?: [number, number][]
  treeCount?: number
  rowSpacing?: string
  notes?: string
  createdAt: string
  updatedAt: string
}

export interface TreeRecord {
  id: string
  plotId: string
  code?: string
  variety: string
  rootstock?: string
  isSeedling?: boolean
  plantDate?: string
  ageStage?: TreeAgeStageKey | string
  rowSpacing?: string
  treeVigor?: string
  riskTags?: string[]
  notes?: string
}

export interface Season {
  id: string
  plotId: string
  name: string
  startYear: number
  endYear: number
  targetYieldKg?: number
  maturityClass?: MaturityClassKey
  harvestWindowStart?: string
  harvestWindowEnd?: string
  notes?: string
}

export interface PhenologyLog {
  id: string
  seasonId: string
  plotId: string
  stageKey: string
  date: string
  flowerInduction?: string
  notes?: string
}

export interface FarmWork {
  id: string
  plotId: string
  seasonId?: string
  type: FarmWorkTypeKey
  date: string
  payload: Record<string, unknown>
  notes?: string
  createdAt: string
}

export interface MediaAsset {
  id: string
  plotId?: string
  seasonId?: string
  phenologyId?: string
  title: string
  takenAt: string
  annotations?: string[]
  url?: string
  notes?: string
}

export interface DictionaryItem {
  id: string
  category: 'variety' | 'rootstock' | 'pest' | 'channel' | 'soil'
  name: string
  summary?: string
  detail?: string
  tags?: string[]
  maturityClass?: MaturityClassKey
}

export interface RiskEvent {
  id: string
  plotId: string
  plotName?: string
  level: 'info' | 'warning' | 'critical'
  ruleId: string
  title: string
  message: string
  createdAt: string
  status: 'open' | 'ignored' | 'resolved'
}

export interface AdviceItem {
  id: string
  stageKey: string
  stageLabel?: string
  title: string
  content: string
  tags?: string[]
}

export interface WeatherSummary {
  id: string
  region: string
  month: string
  summary: string
  riskHint?: string
  rainyDays?: number
  avgTemp?: number
}

export interface LiveWeatherNow {
  precipitation?: number
  temperature?: number
  pressure?: number
  humidity?: number
  windDirection?: string
  windSpeed?: number
  windScale?: string
  feelst?: number
}

export interface LiveWeatherDaily {
  date: string
  high: number
  low: number
  dayText: string
  dayCode: number
  dayWindDirection?: string
  dayWindScale?: string
  nightText: string
  nightCode: number
  nightWindDirection?: string
  nightWindScale?: string
}

export interface LiveWeather {
  location: {
    id: string
    name: string
    path?: string
    longitude?: number
    latitude?: number
  }
  now: LiveWeatherNow
  daily: LiveWeatherDaily[]
  lastUpdate?: string
  source: 'cma'
  stations?: { id: string; name: string; region: string }[]
}

export interface WeatherResponse {
  live: LiveWeather | null
  liveError?: string
  offline: WeatherSummary[]
  items: WeatherSummary[]
  total: number
  note?: string
}

export interface CalendarEvent {
  id: string
  date: string
  type: 'phenology' | 'farm_work' | 'harvest_window'
  title: string
  plotId?: string
  plotName?: string
  meta?: string
}

export interface SalesBatch {
  id: string
  plotId?: string
  batchNo: string
  harvestDate: string
  variety?: string
  grade?: string
  maturity?: string
  destination?: string
  weightKg: number
  unitPrice?: number
  amount?: number
  postHarvest?: string
  status: string
  notes?: string
  createdAt: string
}

export interface Customer {
  id: string
  name: string
  type?: string
  contact?: string
  phone?: string
  address?: string
  notes?: string
  createdAt: string
}

export interface SalesOrder {
  id: string
  orderNo: string
  customerId?: string
  customerName?: string
  batchId?: string
  status: 'pending' | 'shipped' | 'paid' | 'cancelled'
  amount: number
  paidAmount: number
  orderDate: string
  paidAt?: string
  notes?: string
  createdAt: string
}

export interface PriceQuote {
  id: string
  variety: string
  grade?: string
  channel?: string
  price: number
  unit: string
  quoteDate: string
  source?: string
  notes?: string
}

export interface SalesReport {
  totalWeightKg: number
  totalAmount: number
  batchCount: number
  orderCount: number
  paidAmount: number
  byDestination: { name: string; weightKg: number; amount: number }[]
  byVariety: { name: string; weightKg: number; amount: number }[]
  monthly: { month: string; weightKg: number; amount: number }[]
}

export interface PermissionMatrix {
  role: RoleKey
  permissions: string[]
}

export interface MapTilePack {
  id: string
  name: string
  path: string
  enabled: boolean
  notes?: string
  createdAt: string
  minZoom?: number
  maxZoom?: number
  west?: number
  south?: number
  east?: number
  north?: number
  status?: 'pending' | 'downloading' | 'ready' | 'error' | 'cancelled' | string
  progress?: number
  tileCount?: number
  source?: 'amap' | 'local' | string
}

export interface MapActiveConfig {
  mode: 'online' | 'offline'
  pack: MapTilePack | null
  tileUrlTemplate?: string
}

export interface ApiListResult<T> {
  items: T[]
  total: number
}

export interface ApiErrorBody {
  message: string
  code?: string
  details?: unknown
}
