import type { DatabaseSync } from 'node:sqlite'

/** 简单 SQL 迁移，避免首期引入 drizzle-kit 复杂度 */
export function ensureSchema(sqlite: DatabaseSync) {
  sqlite.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id TEXT PRIMARY KEY,
      username TEXT NOT NULL UNIQUE,
      password_hash TEXT NOT NULL,
      name TEXT NOT NULL,
      phone TEXT,
      role TEXT NOT NULL DEFAULT 'owner',
      org_id TEXT,
      org_name TEXT,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS plots (
      id TEXT PRIMARY KEY,
      owner_id TEXT NOT NULL,
      name TEXT NOT NULL,
      area_mu REAL NOT NULL DEFAULT 0,
      status TEXT NOT NULL DEFAULT 'idle',
      variety TEXT,
      maturity_class TEXT,
      township TEXT,
      plant_year INTEGER,
      soil TEXT,
      elevation REAL,
      slope TEXT,
      irrigation TEXT,
      drainage TEXT,
      boundary_json TEXT,
      tree_count INTEGER,
      row_spacing TEXT,
      notes TEXT,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );
    CREATE INDEX IF NOT EXISTS idx_plots_owner ON plots(owner_id);

    CREATE TABLE IF NOT EXISTS trees (
      id TEXT PRIMARY KEY,
      owner_id TEXT NOT NULL,
      plot_id TEXT NOT NULL,
      code TEXT,
      variety TEXT NOT NULL,
      rootstock TEXT,
      is_seedling INTEGER DEFAULT 0,
      plant_date TEXT,
      age_stage TEXT,
      row_spacing TEXT,
      tree_vigor TEXT,
      risk_tags_json TEXT,
      notes TEXT
    );
    CREATE INDEX IF NOT EXISTS idx_trees_plot ON trees(plot_id);
    CREATE INDEX IF NOT EXISTS idx_trees_owner ON trees(owner_id);

    CREATE TABLE IF NOT EXISTS seasons (
      id TEXT PRIMARY KEY,
      owner_id TEXT NOT NULL,
      plot_id TEXT NOT NULL,
      name TEXT NOT NULL,
      start_year INTEGER NOT NULL,
      end_year INTEGER NOT NULL,
      target_yield_kg REAL,
      maturity_class TEXT,
      harvest_window_start TEXT,
      harvest_window_end TEXT,
      notes TEXT
    );
    CREATE INDEX IF NOT EXISTS idx_seasons_owner ON seasons(owner_id);

    CREATE TABLE IF NOT EXISTS phenology_logs (
      id TEXT PRIMARY KEY,
      owner_id TEXT NOT NULL,
      season_id TEXT NOT NULL,
      plot_id TEXT NOT NULL,
      stage_key TEXT NOT NULL,
      date TEXT NOT NULL,
      flower_induction TEXT,
      notes TEXT
    );
    CREATE INDEX IF NOT EXISTS idx_pheno_owner ON phenology_logs(owner_id);
    CREATE INDEX IF NOT EXISTS idx_pheno_season ON phenology_logs(season_id);

    CREATE TABLE IF NOT EXISTS farm_works (
      id TEXT PRIMARY KEY,
      owner_id TEXT NOT NULL,
      plot_id TEXT NOT NULL,
      season_id TEXT,
      type TEXT NOT NULL,
      date TEXT NOT NULL,
      payload_json TEXT NOT NULL DEFAULT '{}',
      notes TEXT,
      created_at TEXT NOT NULL
    );
    CREATE INDEX IF NOT EXISTS idx_fw_owner ON farm_works(owner_id);
    CREATE INDEX IF NOT EXISTS idx_fw_plot ON farm_works(plot_id);

    CREATE TABLE IF NOT EXISTS media_assets (
      id TEXT PRIMARY KEY,
      owner_id TEXT NOT NULL,
      plot_id TEXT,
      season_id TEXT,
      phenology_id TEXT,
      title TEXT NOT NULL,
      taken_at TEXT NOT NULL,
      annotations_json TEXT,
      url TEXT,
      notes TEXT
    );
    CREATE INDEX IF NOT EXISTS idx_media_owner ON media_assets(owner_id);

    CREATE TABLE IF NOT EXISTS dictionary_items (
      id TEXT PRIMARY KEY,
      category TEXT NOT NULL,
      name TEXT NOT NULL,
      summary TEXT,
      detail TEXT,
      tags_json TEXT,
      maturity_class TEXT
    );
    CREATE INDEX IF NOT EXISTS idx_dict_cat ON dictionary_items(category);

    CREATE TABLE IF NOT EXISTS risk_overrides (
      id TEXT PRIMARY KEY,
      owner_id TEXT NOT NULL,
      risk_key TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'ignored',
      updated_at TEXT NOT NULL
    );
    CREATE INDEX IF NOT EXISTS idx_risk_owner ON risk_overrides(owner_id);

    CREATE TABLE IF NOT EXISTS advice_templates (
      id TEXT PRIMARY KEY,
      stage_key TEXT NOT NULL,
      title TEXT NOT NULL,
      content TEXT NOT NULL,
      tags_json TEXT
    );

    CREATE TABLE IF NOT EXISTS weather_summaries (
      id TEXT PRIMARY KEY,
      region TEXT NOT NULL,
      month TEXT NOT NULL,
      summary TEXT NOT NULL,
      risk_hint TEXT,
      rainy_days INTEGER,
      avg_temp REAL
    );

    CREATE TABLE IF NOT EXISTS sales_batches (
      id TEXT PRIMARY KEY,
      owner_id TEXT NOT NULL,
      plot_id TEXT,
      batch_no TEXT NOT NULL,
      harvest_date TEXT NOT NULL,
      variety TEXT,
      grade TEXT,
      maturity TEXT,
      destination TEXT,
      weight_kg REAL NOT NULL DEFAULT 0,
      unit_price REAL,
      amount REAL,
      post_harvest TEXT,
      status TEXT NOT NULL DEFAULT 'stored',
      notes TEXT,
      created_at TEXT NOT NULL
    );
    CREATE INDEX IF NOT EXISTS idx_batch_owner ON sales_batches(owner_id);

    CREATE TABLE IF NOT EXISTS customers (
      id TEXT PRIMARY KEY,
      owner_id TEXT NOT NULL,
      name TEXT NOT NULL,
      type TEXT,
      contact TEXT,
      phone TEXT,
      address TEXT,
      notes TEXT,
      created_at TEXT NOT NULL
    );
    CREATE INDEX IF NOT EXISTS idx_cust_owner ON customers(owner_id);

    CREATE TABLE IF NOT EXISTS orders (
      id TEXT PRIMARY KEY,
      owner_id TEXT NOT NULL,
      order_no TEXT NOT NULL,
      customer_id TEXT,
      batch_id TEXT,
      status TEXT NOT NULL DEFAULT 'pending',
      amount REAL NOT NULL DEFAULT 0,
      paid_amount REAL NOT NULL DEFAULT 0,
      order_date TEXT NOT NULL,
      paid_at TEXT,
      notes TEXT,
      created_at TEXT NOT NULL
    );
    CREATE INDEX IF NOT EXISTS idx_order_owner ON orders(owner_id);

    CREATE TABLE IF NOT EXISTS price_quotes (
      id TEXT PRIMARY KEY,
      owner_id TEXT NOT NULL,
      variety TEXT NOT NULL,
      grade TEXT,
      channel TEXT,
      price REAL NOT NULL,
      unit TEXT NOT NULL DEFAULT '元/kg',
      quote_date TEXT NOT NULL,
      source TEXT,
      notes TEXT
    );
    CREATE INDEX IF NOT EXISTS idx_price_owner ON price_quotes(owner_id);

    CREATE TABLE IF NOT EXISTS user_groups (
      id TEXT PRIMARY KEY,
      owner_id TEXT NOT NULL,
      name TEXT NOT NULL,
      description TEXT,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS user_group_members (
      group_id TEXT NOT NULL,
      user_id TEXT NOT NULL,
      PRIMARY KEY (group_id, user_id)
    );

    CREATE TABLE IF NOT EXISTS role_permissions (
      role TEXT PRIMARY KEY,
      permissions_json TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS map_tile_packs (
      id TEXT PRIMARY KEY,
      owner_id TEXT NOT NULL,
      name TEXT NOT NULL,
      path TEXT NOT NULL,
      enabled INTEGER NOT NULL DEFAULT 0,
      notes TEXT,
      created_at TEXT NOT NULL,
      min_zoom INTEGER DEFAULT 10,
      max_zoom INTEGER DEFAULT 15,
      west REAL,
      south REAL,
      east REAL,
      north REAL,
      status TEXT DEFAULT 'ready',
      progress REAL DEFAULT 100,
      tile_count INTEGER DEFAULT 0,
      source TEXT DEFAULT 'local'
    );
  `)

  // 兼容旧库：补列
  const cols = (
    sqlite.prepare(`PRAGMA table_info(map_tile_packs)`).all() as { name: string }[]
  ).map((c) => c.name)
  const addCol = (name: string, def: string) => {
    if (!cols.includes(name)) {
      sqlite.exec(`ALTER TABLE map_tile_packs ADD COLUMN ${name} ${def}`)
    }
  }
  addCol('min_zoom', 'INTEGER DEFAULT 10')
  addCol('max_zoom', 'INTEGER DEFAULT 15')
  addCol('west', 'REAL')
  addCol('south', 'REAL')
  addCol('east', 'REAL')
  addCol('north', 'REAL')
  addCol('status', "TEXT DEFAULT 'ready'")
  addCol('progress', 'REAL DEFAULT 100')
  addCol('tile_count', 'INTEGER DEFAULT 0')
  addCol('source', "TEXT DEFAULT 'local'")
}
