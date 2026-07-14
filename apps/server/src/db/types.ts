export interface UserRow {
  id: string
  username: string
  password_hash: string
  name: string
  phone: string | null
  role: string
  org_id: string | null
  org_name: string | null
  created_at: string
}

export interface PlotRow {
  id: string
  owner_id: string
  name: string
  area_mu: number
  status: string
  variety: string | null
  maturity_class: string | null
  township: string | null
  plant_year: number | null
  soil: string | null
  elevation: number | null
  slope: string | null
  irrigation: string | null
  drainage: string | null
  boundary_json: string | null
  tree_count: number | null
  row_spacing: string | null
  notes: string | null
  created_at: string
  updated_at: string
}

export interface TreeRow {
  id: string
  owner_id: string
  plot_id: string
  code: string | null
  variety: string
  rootstock: string | null
  is_seedling: number | null
  plant_date: string | null
  age_stage: string | null
  row_spacing: string | null
  tree_vigor: string | null
  risk_tags_json: string | null
  notes: string | null
}

export interface SeasonRow {
  id: string
  owner_id: string
  plot_id: string
  name: string
  start_year: number
  end_year: number
  target_yield_kg: number | null
  maturity_class: string | null
  harvest_window_start: string | null
  harvest_window_end: string | null
  notes: string | null
}

export interface PhenoRow {
  id: string
  owner_id: string
  season_id: string
  plot_id: string
  stage_key: string
  date: string
  flower_induction: string | null
  notes: string | null
}

export interface FarmWorkRow {
  id: string
  owner_id: string
  plot_id: string
  season_id: string | null
  type: string
  date: string
  payload_json: string
  notes: string | null
  created_at: string
}

export interface MediaRow {
  id: string
  owner_id: string
  plot_id: string | null
  season_id: string | null
  phenology_id: string | null
  title: string
  taken_at: string
  annotations_json: string | null
  url: string | null
  notes: string | null
}

export interface DictRow {
  id: string
  category: string
  name: string
  summary: string | null
  detail: string | null
  tags_json: string | null
  maturity_class: string | null
}
