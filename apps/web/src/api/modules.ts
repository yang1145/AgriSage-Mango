import type {
  AdviceItem,
  ApiListResult,
  AuthSession,
  CalendarEvent,
  Customer,
  DictionaryItem,
  FarmWork,
  MapActiveConfig,
  MapTilePack,
  MediaAsset,
  PermissionMatrix,
  PhenologyLog,
  Plot,
  PriceQuote,
  RiskEvent,
  SalesBatch,
  SalesOrder,
  SalesReport,
  Season,
  TreeRecord,
  User,
  UserGroup,
  WeatherResponse,
} from '@agri-sage/shared'
import { apiDelete, apiGet, apiPost, apiPut } from './client'
import {
  mockDictionary,
  mockStore,
  mockUser,
} from './mock'

/** false = 走真实后端 /api（需 pnpm dev:server） */
const USE_MOCK = false

async function withMock<T>(mock: () => T, real: () => Promise<T>): Promise<T> {
  if (USE_MOCK) {
    await new Promise((r) => setTimeout(r, 160))
    return mock()
  }
  return real()
}

// —— Auth ——
export const authApi = {
  login: (username: string, _password: string) =>
    withMock<AuthSession>(
      () => ({
        token: 'mock-jwt-token',
        user: { ...mockUser, username },
      }),
      () => apiPost<AuthSession>('/auth/login', { username, password: _password }),
    ),
  register: (payload: {
    username: string
    password: string
    name: string
    phone?: string
  }) =>
    withMock<AuthSession>(
      () => ({
        token: 'mock-jwt-token',
        user: {
          ...mockUser,
          username: payload.username,
          name: payload.name,
          phone: payload.phone,
        },
      }),
      () => apiPost<AuthSession>('/auth/register', payload),
    ),
  me: () =>
    withMock<User>(
      () => mockUser,
      () => apiGet<User>('/auth/me'),
    ),
  logout: () =>
    withMock(
      () => undefined,
      () => apiPost<void>('/auth/logout'),
    ),
}

// —— Plots ——
export const plotApi = {
  list: (params?: { keyword?: string; status?: string }) =>
    withMock<ApiListResult<Plot>>(
      () => {
        let items = [...mockStore.plots]
        if (params?.keyword) {
          const kw = params.keyword.toLowerCase()
          items = items.filter(
            (p) =>
              p.name.toLowerCase().includes(kw) ||
              p.variety?.toLowerCase().includes(kw) ||
              p.township?.toLowerCase().includes(kw),
          )
        }
        if (params?.status) {
          items = items.filter((p) => p.status === params.status)
        }
        return { items, total: items.length }
      },
      () => apiGet<ApiListResult<Plot>>('/plots', { params }),
    ),
  get: (id: string) =>
    withMock<Plot | undefined>(
      () => mockStore.plots.find((p) => p.id === id),
      () => apiGet<Plot>(`/plots/${id}`),
    ),
  create: (payload: Partial<Plot>) =>
    withMock<Plot>(() => {
      const now = new Date().toISOString()
      const row: Plot = {
        id: `plot_${Date.now()}`,
        name: payload.name || '新地块',
        areaMu: payload.areaMu ?? 0,
        status: payload.status ?? 'idle',
        createdAt: now,
        updatedAt: now,
        ...payload,
      } as Plot
      mockStore.plots = [row, ...mockStore.plots]
      return row
    }, () => apiPost<Plot>('/plots', payload)),
  update: (id: string, payload: Partial<Plot>) =>
    withMock<Plot>(() => {
      const idx = mockStore.plots.findIndex((p) => p.id === id)
      const base = idx >= 0 ? mockStore.plots[idx] : mockStore.plots[0]
      const row = {
        ...base,
        ...payload,
        id,
        updatedAt: new Date().toISOString(),
      }
      if (idx >= 0) mockStore.plots[idx] = row
      return row
    }, () => apiPut<Plot>(`/plots/${id}`, payload)),
  remove: (id: string) =>
    withMock(() => {
      mockStore.plots = mockStore.plots.filter((p) => p.id !== id)
    }, () => apiDelete<void>(`/plots/${id}`)),
}

// —— Trees ——
export const treeApi = {
  listByPlot: (plotId?: string) =>
    withMock<ApiListResult<TreeRecord>>(
      () => {
        const items = plotId
          ? mockStore.trees.filter((t) => t.plotId === plotId)
          : [...mockStore.trees]
        return { items, total: items.length }
      },
      () => apiGet<ApiListResult<TreeRecord>>('/trees', { params: { plotId } }),
    ),
  create: (payload: Partial<TreeRecord>) =>
    withMock<TreeRecord>(() => {
      const row: TreeRecord = {
        id: `tree_${Date.now()}`,
        plotId: payload.plotId || '',
        variety: payload.variety || '桂七芒',
        ...payload,
      } as TreeRecord
      mockStore.trees = [row, ...mockStore.trees]
      return row
    }, () => apiPost<TreeRecord>('/trees', payload)),
  update: (id: string, payload: Partial<TreeRecord>) =>
    withMock<TreeRecord>(() => {
      const idx = mockStore.trees.findIndex((t) => t.id === id)
      const base = mockStore.trees[idx] || mockStore.trees[0]
      const row = { ...base, ...payload, id }
      if (idx >= 0) mockStore.trees[idx] = row
      return row
    }, () => apiPut<TreeRecord>(`/trees/${id}`, payload)),
}

// —— Seasons & Phenology ——
export const seasonApi = {
  list: (plotId?: string) =>
    withMock<ApiListResult<Season>>(
      () => {
        const items = plotId
          ? mockStore.seasons.filter((s) => s.plotId === plotId)
          : [...mockStore.seasons]
        return { items, total: items.length }
      },
      () => apiGet<ApiListResult<Season>>('/seasons', { params: { plotId } }),
    ),
  create: (payload: Partial<Season>) =>
    withMock<Season>(() => {
      const row: Season = {
        id: `season_${Date.now()}`,
        plotId: payload.plotId || '',
        name: payload.name || '新生产季',
        startYear: payload.startYear || new Date().getFullYear(),
        endYear: payload.endYear || new Date().getFullYear() + 1,
        ...payload,
      } as Season
      mockStore.seasons = [row, ...mockStore.seasons]
      return row
    }, () => apiPost<Season>('/seasons', payload)),
}

export const phenologyApi = {
  list: (seasonId?: string) =>
    withMock<ApiListResult<PhenologyLog>>(
      () => {
        const items = seasonId
          ? mockStore.phenology.filter((p) => p.seasonId === seasonId)
          : [...mockStore.phenology]
        return { items, total: items.length }
      },
      () =>
        apiGet<ApiListResult<PhenologyLog>>('/phenology', {
          params: { seasonId },
        }),
    ),
  create: (payload: Partial<PhenologyLog>) =>
    withMock<PhenologyLog>(() => {
      const row: PhenologyLog = {
        id: `ph_${Date.now()}`,
        seasonId: payload.seasonId || '',
        plotId: payload.plotId || '',
        stageKey: payload.stageKey || 'dormant',
        date: payload.date || new Date().toISOString().slice(0, 10),
        ...payload,
      } as PhenologyLog
      mockStore.phenology = [row, ...mockStore.phenology]
      return row
    }, () => apiPost<PhenologyLog>('/phenology', payload)),
}

// —— Farm works ——
export const farmWorkApi = {
  list: (params?: { plotId?: string; type?: string }) =>
    withMock<ApiListResult<FarmWork>>(
      () => {
        let items = [...mockStore.farmWorks]
        if (params?.plotId) items = items.filter((w) => w.plotId === params.plotId)
        if (params?.type) items = items.filter((w) => w.type === params.type)
        return { items, total: items.length }
      },
      () => apiGet<ApiListResult<FarmWork>>('/farm-works', { params }),
    ),
  create: (payload: Partial<FarmWork>) =>
    withMock<FarmWork>(() => {
      const row: FarmWork = {
        id: `fw_${Date.now()}`,
        plotId: payload.plotId || '',
        type: payload.type || 'fertilize',
        date: payload.date || new Date().toISOString().slice(0, 10),
        payload: payload.payload || {},
        createdAt: new Date().toISOString(),
        ...payload,
      } as FarmWork
      mockStore.farmWorks = [row, ...mockStore.farmWorks]
      return row
    }, () => apiPost<FarmWork>('/farm-works', payload)),
}

// —— Media ——
export const mediaApi = {
  list: (params?: { plotId?: string }) =>
    withMock<ApiListResult<MediaAsset>>(
      () => {
        let items = [...mockStore.media]
        if (params?.plotId) items = items.filter((m) => m.plotId === params.plotId)
        return { items, total: items.length }
      },
      () => apiGet<ApiListResult<MediaAsset>>('/media', { params }),
    ),
  create: (payload: Partial<MediaAsset>) =>
    withMock<MediaAsset>(() => {
      const row: MediaAsset = {
        id: `media_${Date.now()}`,
        title: payload.title || '未命名影像',
        takenAt: payload.takenAt || new Date().toISOString().slice(0, 10),
        ...payload,
      } as MediaAsset
      mockStore.media = [row, ...mockStore.media]
      return row
    }, () => apiPost<MediaAsset>('/media', payload)),
}

// —— Dictionary ——
export const dictionaryApi = {
  list: (category?: string) =>
    withMock<ApiListResult<DictionaryItem>>(
      () => {
        const items = category
          ? mockDictionary.filter((d) => d.category === category)
          : mockDictionary
        return { items, total: items.length }
      },
      () =>
        apiGet<ApiListResult<DictionaryItem>>('/dictionary', {
          params: { category },
        }),
    ),
}

// —— Import / Export / Backup ——
export const ioApi = {
  exportExcel: () =>
    withMock(
      () => ({ ok: true, message: '导出任务已创建（Mock）' }),
      () => apiPost<{ ok: boolean; message: string }>('/export/excel'),
    ),
  exportPdf: (plotId: string) =>
    withMock(
      () => ({ ok: true, message: `地块 ${plotId} PDF 已生成（Mock）` }),
      () => apiPost<{ ok: boolean; message: string }>(`/export/pdf/${plotId}`),
    ),
  backup: () =>
    withMock(
      () => ({ ok: true, message: '备份文件已生成（Mock）' }),
      () => apiPost<{ ok: boolean; message: string }>('/backup'),
    ),
  restore: (fileName: string) =>
    withMock(
      () => ({ ok: true, message: `已恢复 ${fileName}（Mock）` }),
      () => apiPost<{ ok: boolean; message: string }>('/backup/restore', { fileName }),
    ),
}

// —— Analytics ——
export const analyticsApi = {
  risks: (status?: string) =>
    apiGet<ApiListResult<RiskEvent>>('/analytics/risks', { params: { status } }),
  setRiskStatus: (id: string, status: string) =>
    apiPost<{ ok: boolean }>(`/analytics/risks/${id}/status`, { status }),
  calendar: (month?: string) =>
    apiGet<ApiListResult<CalendarEvent>>('/analytics/calendar', { params: { month } }),
  advice: (stageKey?: string) =>
    apiGet<ApiListResult<AdviceItem>>('/analytics/advice', { params: { stageKey } }),
  weather: (params?: { region?: string; stationId?: string }) =>
    apiGet<WeatherResponse>('/analytics/weather', { params }),
  weatherSearch: (q: string) =>
    apiGet<{ items: { id: string; name: string; en?: string; country?: string }[]; total: number }>(
      '/analytics/weather/search',
      { params: { q } },
    ),
  weatherStations: () =>
    apiGet<{ items: { id: string; name: string; region: string }[]; total: number }>(
      '/analytics/weather/stations',
    ),
}

// —— Sales ——
export const salesApi = {
  listBatches: () => apiGet<ApiListResult<SalesBatch>>('/sales/batches'),
  createBatch: (payload: Partial<SalesBatch>) =>
    apiPost<SalesBatch>('/sales/batches', payload),
  removeBatch: (id: string) => apiDelete<void>(`/sales/batches/${id}`),
  listCustomers: () => apiGet<ApiListResult<Customer>>('/sales/customers'),
  createCustomer: (payload: Partial<Customer>) =>
    apiPost<Customer>('/sales/customers', payload),
  removeCustomer: (id: string) => apiDelete<void>(`/sales/customers/${id}`),
  listOrders: () => apiGet<ApiListResult<SalesOrder>>('/sales/orders'),
  createOrder: (payload: Partial<SalesOrder>) =>
    apiPost<SalesOrder>('/sales/orders', payload),
  updateOrder: (id: string, payload: Partial<SalesOrder>) =>
    apiPut<SalesOrder>(`/sales/orders/${id}`, payload),
  listPrices: () => apiGet<ApiListResult<PriceQuote>>('/sales/prices'),
  createPrice: (payload: Partial<PriceQuote>) =>
    apiPost<PriceQuote>('/sales/prices', payload),
  report: () => apiGet<SalesReport>('/sales/reports'),
}

// —— System ——
export const systemApi = {
  listUsers: () => apiGet<ApiListResult<User>>('/system/users'),
  createUser: (payload: {
    username: string
    password: string
    name: string
    phone?: string
    role: string
    orgName?: string
  }) => apiPost<User>('/system/users', payload),
  updateUser: (id: string, payload: Record<string, unknown>) =>
    apiPut<User>(`/system/users/${id}`, payload),
  listGroups: () => apiGet<ApiListResult<UserGroup>>('/system/groups'),
  createGroup: (payload: { name: string; description?: string }) =>
    apiPost<UserGroup>('/system/groups', payload),
  addGroupMember: (groupId: string, userId: string) =>
    apiPost<{ ok: boolean }>(`/system/groups/${groupId}/members`, { userId }),
  listPermissions: () => apiGet<ApiListResult<PermissionMatrix>>('/system/permissions'),
  updatePermissions: (role: string, permissions: string[]) =>
    apiPut<PermissionMatrix>(`/system/permissions/${role}`, { permissions }),
  listMapTiles: () => apiGet<ApiListResult<MapTilePack>>('/map-tiles'),
  getActiveMap: () => apiGet<MapActiveConfig>('/map-tiles/active'),
  estimateTiles: (payload: {
    west: number
    south: number
    east: number
    north: number
    minZoom?: number
    maxZoom?: number
  }) =>
    apiPost<{ tileCount: number; tooLarge: boolean; message: string; minZoom: number; maxZoom: number }>(
      '/map-tiles/estimate',
      payload,
    ),
  downloadTiles: (payload: {
    name: string
    west: number
    south: number
    east: number
    north: number
    minZoom?: number
    maxZoom?: number
    enable?: boolean
    notes?: string
  }) =>
    apiPost<{ pack: MapTilePack; job: { estimated: number } }>('/map-tiles/download', payload),
  cancelTileDownload: (id: string) => apiPost<{ ok: boolean }>(`/map-tiles/${id}/cancel`),
  updateMapTile: (id: string, payload: Partial<MapTilePack>) =>
    apiPut<MapTilePack>(`/map-tiles/${id}`, payload),
  removeMapTile: (id: string) => apiDelete<void>(`/map-tiles/${id}`),
}
