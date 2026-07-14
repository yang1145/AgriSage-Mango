import type {
  DictionaryItem,
  FarmWork,
  FarmWorkTypeKey,
  MaturityClassKey,
  MediaAsset,
  PhenologyLog,
  Plot,
  PlotStatusKey,
  RoleKey,
  Season,
  TreeRecord,
  User,
} from '@agri-sage/shared'
import type {
  DictRow,
  FarmWorkRow,
  MediaRow,
  PhenoRow,
  PlotRow,
  SeasonRow,
  TreeRow,
  UserRow,
} from './types'

function parseJson<T>(raw: string | null | undefined, fallback: T): T {
  if (!raw) return fallback
  try {
    return JSON.parse(raw) as T
  } catch {
    return fallback
  }
}

export function mapUser(row: UserRow): User {
  return {
    id: row.id,
    username: row.username,
    name: row.name,
    phone: row.phone ?? undefined,
    role: row.role as RoleKey,
    orgId: row.org_id ?? undefined,
    orgName: row.org_name ?? undefined,
    createdAt: row.created_at,
  }
}

export function mapPlot(row: PlotRow): Plot {
  return {
    id: row.id,
    name: row.name,
    areaMu: row.area_mu,
    status: row.status as PlotStatusKey,
    variety: row.variety ?? undefined,
    maturityClass: (row.maturity_class as MaturityClassKey) || undefined,
    township: row.township ?? undefined,
    plantYear: row.plant_year ?? undefined,
    soil: row.soil ?? undefined,
    elevation: row.elevation ?? undefined,
    slope: row.slope ?? undefined,
    irrigation: row.irrigation ?? undefined,
    drainage: row.drainage ?? undefined,
    boundary: parseJson(row.boundary_json, undefined),
    treeCount: row.tree_count ?? undefined,
    rowSpacing: row.row_spacing ?? undefined,
    notes: row.notes ?? undefined,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  }
}

export function mapTree(row: TreeRow): TreeRecord {
  return {
    id: row.id,
    plotId: row.plot_id,
    code: row.code ?? undefined,
    variety: row.variety,
    rootstock: row.rootstock ?? undefined,
    isSeedling: Boolean(row.is_seedling),
    plantDate: row.plant_date ?? undefined,
    ageStage: row.age_stage ?? undefined,
    rowSpacing: row.row_spacing ?? undefined,
    treeVigor: row.tree_vigor ?? undefined,
    riskTags: parseJson(row.risk_tags_json, undefined),
    notes: row.notes ?? undefined,
  }
}

export function mapSeason(row: SeasonRow): Season {
  return {
    id: row.id,
    plotId: row.plot_id,
    name: row.name,
    startYear: row.start_year,
    endYear: row.end_year,
    targetYieldKg: row.target_yield_kg ?? undefined,
    maturityClass: (row.maturity_class as MaturityClassKey) || undefined,
    harvestWindowStart: row.harvest_window_start ?? undefined,
    harvestWindowEnd: row.harvest_window_end ?? undefined,
    notes: row.notes ?? undefined,
  }
}

export function mapPhenology(row: PhenoRow): PhenologyLog {
  return {
    id: row.id,
    seasonId: row.season_id,
    plotId: row.plot_id,
    stageKey: row.stage_key,
    date: row.date,
    flowerInduction: row.flower_induction ?? undefined,
    notes: row.notes ?? undefined,
  }
}

export function mapFarmWork(row: FarmWorkRow): FarmWork {
  return {
    id: row.id,
    plotId: row.plot_id,
    seasonId: row.season_id ?? undefined,
    type: row.type as FarmWorkTypeKey,
    date: row.date,
    payload: parseJson(row.payload_json, {}),
    notes: row.notes ?? undefined,
    createdAt: row.created_at,
  }
}

export function mapMedia(row: MediaRow): MediaAsset {
  return {
    id: row.id,
    plotId: row.plot_id ?? undefined,
    seasonId: row.season_id ?? undefined,
    phenologyId: row.phenology_id ?? undefined,
    title: row.title,
    takenAt: row.taken_at,
    annotations: parseJson(row.annotations_json, undefined),
    url: row.url ?? undefined,
    notes: row.notes ?? undefined,
  }
}

export function mapDictionary(row: DictRow): DictionaryItem {
  return {
    id: row.id,
    category: row.category as DictionaryItem['category'],
    name: row.name,
    summary: row.summary ?? undefined,
    detail: row.detail ?? undefined,
    tags: parseJson(row.tags_json, undefined),
    maturityClass: (row.maturity_class as MaturityClassKey) || undefined,
  }
}
