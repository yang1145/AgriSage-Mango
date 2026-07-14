import bcrypt from 'bcryptjs'
import type { DatabaseSync } from 'node:sqlite'
import { DEFAULT_ROLE_PERMISSIONS } from '@agri-sage/shared'
import { nowIso } from '../lib/id'

const DICT_SEED: Array<{
  id: string
  category: string
  name: string
  summary?: string
  detail?: string
  tags?: string[]
  maturityClass?: string
}> = [
  { id: 'var_1', category: 'variety', name: '桂七芒', summary: '广西主栽优质品种，风味浓郁', tags: ['中晚熟', '鲜食'], maturityClass: 'mid' },
  { id: 'var_2', category: 'variety', name: '台农一号', summary: '早熟、丰产，适合早市', tags: ['早熟'], maturityClass: 'early' },
  { id: 'var_3', category: 'variety', name: '金煌芒', summary: '果大、肉厚，加工与鲜食兼用', tags: ['晚熟', '大果'], maturityClass: 'late' },
  { id: 'var_4', category: 'variety', name: '贵妃芒', summary: '外观艳丽，商品性好', tags: ['中熟'], maturityClass: 'mid' },
  { id: 'var_5', category: 'variety', name: '象牙芒', summary: '果形长，耐贮运', tags: ['晚熟'], maturityClass: 'late' },
  { id: 'var_6', category: 'variety', name: '凯特芒', summary: '大果型，耐贮', tags: ['晚熟'], maturityClass: 'late' },
  { id: 'var_7', category: 'variety', name: '澳芒', summary: '色泽好，市场接受度高', tags: ['中熟'], maturityClass: 'mid' },
  { id: 'var_8', category: 'variety', name: '海顿芒', summary: '早中熟，丰产稳产', tags: ['早中熟'], maturityClass: 'early' },
  { id: 'rs_1', category: 'rootstock', name: '土芒砧', summary: '本地常用砧木，亲和性好' },
  { id: 'rs_2', category: 'rootstock', name: '实生苗', summary: '实生繁殖，树势较强' },
  { id: 'pest_1', category: 'pest', name: '炭疽病', summary: '花果期高发，可致落果与果斑', detail: '加强清园、雨前雨后药剂保护，避免偏施氮肥。', tags: ['病害', '重点'] },
  { id: 'pest_2', category: 'pest', name: '白粉病', summary: '花穗与嫩叶易感', tags: ['病害'] },
  { id: 'pest_3', category: 'pest', name: '蓟马', summary: '危害花果，影响果面品质', tags: ['虫害'] },
  { id: 'pest_4', category: 'pest', name: '果实蝇', summary: '蛀果，影响鲜果与检疫', tags: ['虫害', '重点'] },
  { id: 'pest_5', category: 'pest', name: '流胶病', summary: '枝干流胶，树势下降', tags: ['病害'] },
  { id: 'pest_6', category: 'pest', name: '介壳虫', summary: '刺吸枝叶，诱发煤烟', tags: ['虫害'] },
  { id: 'pest_7', category: 'pest', name: '叶蝉', summary: '嫩梢受害，影响抽梢', tags: ['虫害'] },
  { id: 'pest_8', category: 'pest', name: '蚜虫', summary: '嫩叶花穗聚集危害', tags: ['虫害'] },
  { id: 'pest_9', category: 'pest', name: '煤烟病', summary: '常随介壳虫、蚜虫发生', tags: ['病害'] },
  { id: 'pest_10', category: 'pest', name: '日灼', summary: '强光高温致果面灼伤（生理性）', detail: '注意树冠管理与套袋，避免西晒暴晒。', tags: ['生理', '重点'] },
  { id: 'ch_1', category: 'channel', name: '百色芒果批发市场', summary: '本地主要鲜果集散' },
  { id: 'ch_2', category: 'channel', name: '合作社冷库', summary: '短时预冷与周转' },
  { id: 'ch_3', category: 'channel', name: '果汁加工厂', summary: '加工原料收购' },
  { id: 'soil_1', category: 'soil', name: '红壤（田阳默认）', summary: '主产区常见，注意保水培肥' },
]

function count(db: DatabaseSync, table: string) {
  const row = db.prepare(`SELECT COUNT(*) AS c FROM ${table}`).get() as { c: number }
  return row.c
}

function seedDictionary(db: DatabaseSync) {
  const insert = db.prepare(`
    INSERT INTO dictionary_items (id, category, name, summary, detail, tags_json, maturity_class)
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `)
  for (const d of DICT_SEED) {
    insert.run(
      d.id,
      d.category,
      d.name,
      d.summary ?? null,
      d.detail ?? null,
      d.tags ? JSON.stringify(d.tags) : null,
      d.maturityClass ?? null,
    )
  }
}

function seedReferenceData(db: DatabaseSync) {
  if (count(db, 'advice_templates') === 0) {
    const ins = db.prepare(
      `INSERT INTO advice_templates (id, stage_key, title, content, tags_json) VALUES (?, ?, ?, ?, ?)`,
    )
    const advice = [
      ['adv_1', 'flower_bud', '花芽分化期控梢催花', '保持树势中庸，及时抹除晚秋梢；可结合控水或药剂催花，避免偏施氮肥。', ['催花', '控梢']],
      ['adv_2', 'flowering', '开花期蓟马与炭疽防控', '盛花期重点巡查蓟马；遇连续阴雨加强炭疽保护性药剂，避免花期大水漫灌。', ['蓟马', '炭疽']],
      ['adv_3', 'expanding', '膨果期肥水与日灼', '膨果肥以钾肥为主；西晒果面注意树冠遮阴或套袋，减少日灼。', ['膨果', '日灼']],
      ['adv_4', 'coloring', '转色期果实蝇与套袋', '转色前完成套袋或加强果实蝇诱杀，避免过早催熟影响品质。', ['果实蝇', '套袋']],
      ['adv_5', 'harvest', '采收与后熟管理', '按成熟度分批采收；鲜果注意预冷，加工果可适当提高成熟度。', ['采收', '后熟']],
      ['adv_6', 'cleanup', '采后清园修剪', '回缩衰弱枝，清园病枝落叶，施采后肥恢复树势，为下季花芽打基础。', ['修剪', '清园']],
    ] as const
    for (const a of advice) {
      ins.run(a[0], a[1], a[2], a[3], JSON.stringify(a[4]))
    }
  }

  if (count(db, 'weather_summaries') === 0) {
    const ins = db.prepare(
      `INSERT INTO weather_summaries (id, region, month, summary, risk_hint, rainy_days, avg_temp) VALUES (?, ?, ?, ?, ?, ?, ?)`,
    )
    const rows = [
      ['w1', '百色·田阳', '01', '干凉，利于控梢与花芽分化观察', '注意霜冻与干旱补灌', 3, 16.5],
      ['w2', '百色·田阳', '02', '回暖开花窗口，偶有阴雨', '花期阴雨关注炭疽与蓟马', 6, 18.2],
      ['w3', '百色·田阳', '04', '升温快，膨果需水增加', '注意日灼与裂果', 8, 24.1],
      ['w4', '百色·田阳', '06', '雨热同期，采收高峰', '采前避雨、注意果实蝇', 12, 27.8],
      ['w5', '百色·右江', '02', '河谷升温较早，早熟品种开花偏早', '台农等早熟注意花期病虫', 5, 19.0],
      ['w6', '百色·田东', '05', '转色至采前关键期', '套袋与病虫联防', 10, 26.5],
    ] as const
    for (const r of rows) ins.run(...r)
  }

  if (count(db, 'role_permissions') === 0) {
    const ins = db.prepare(
      `INSERT INTO role_permissions (role, permissions_json) VALUES (?, ?)`,
    )
    for (const [role, perms] of Object.entries(DEFAULT_ROLE_PERMISSIONS)) {
      ins.run(role, JSON.stringify(perms))
    }
  }
}

function seedDemoSalesIfNeeded(db: DatabaseSync) {
  if (count(db, 'sales_batches') > 0) return
  const demo = db.prepare(`SELECT id FROM users WHERE username = 'demo'`).get() as
    | { id: string }
    | undefined
  if (!demo) return
  const ownerId = demo.id
  const createdAt = nowIso()
  db.prepare(
    `INSERT INTO sales_batches (id, owner_id, plot_id, batch_no, harvest_date, variety, grade, maturity, destination, weight_kg, unit_price, amount, post_harvest, status, notes, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
  ).run('batch_1', ownerId, 'plot_2', 'B20260608-01', '2026-06-08', '台农一号', '一级', 'half', 'fresh', 8600, 6.5, 8600 * 6.5, '预冷后常温后熟', 'sold', '示范批次', createdAt)
  if (count(db, 'customers') === 0) {
    db.prepare(
      `INSERT INTO customers (id, owner_id, name, type, contact, phone, address, notes, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    ).run('cust_1', ownerId, '百色鲜果商行', '批发', '张经理', '13900001111', '右江区批发市场', null, createdAt)
  }
  if (count(db, 'orders') === 0) {
    db.prepare(
      `INSERT INTO orders (id, owner_id, order_no, customer_id, batch_id, status, amount, paid_amount, order_date, paid_at, notes, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    ).run('order_1', ownerId, 'SO-20260610-01', 'cust_1', 'batch_1', 'paid', 55900, 55900, '2026-06-10', '2026-06-12', null, createdAt)
  }
  if (count(db, 'price_quotes') === 0) {
    db.prepare(
      `INSERT INTO price_quotes (id, owner_id, variety, grade, channel, price, unit, quote_date, source, notes)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    ).run('pq_1', ownerId, '台农一号', '一级', '批发', 6.8, '元/kg', '2026-06-01', '本地市场', null)
    db.prepare(
      `INSERT INTO price_quotes (id, owner_id, variety, grade, channel, price, unit, quote_date, source, notes)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    ).run('pq_2', ownerId, '桂七芒', '一级', '批发', 8.5, '元/kg', '2026-06-15', '本地市场', null)
  }
}

export function seedIfEmpty(db: DatabaseSync) {
  seedReferenceData(db)

  if (count(db, 'users') > 0) {
    if (count(db, 'dictionary_items') === 0) seedDictionary(db)
    seedDemoSalesIfNeeded(db)
    return
  }

  const createdAt = nowIso()
  const ownerId = 'u_demo'
  const passwordHash = bcrypt.hashSync('demo123', 10)

  db.prepare(
    `INSERT INTO users (id, username, password_hash, name, phone, role, org_id, org_name, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
  ).run(
    ownerId,
    'demo',
    passwordHash,
    '演示户主',
    '13800000000',
    'owner',
    null,
    '百色芒果示范园',
    createdAt,
  )

  seedDictionary(db)

  const insertPlot = db.prepare(`
    INSERT INTO plots (
      id, owner_id, name, area_mu, status, variety, maturity_class, township, plant_year,
      soil, irrigation, drainage, tree_count, row_spacing, notes, created_at, updated_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `)

  insertPlot.run('plot_1', ownerId, '东坡一号园', 28.5, 'fruiting', '桂七芒', 'mid', '田阳区那坡镇', 2018, '红壤', '滴灌', '沟排良好', 860, '4×5m', '主栽桂七，树势中等偏旺', createdAt, createdAt)
  insertPlot.run('plot_2', ownerId, '河谷台农园', 15.2, 'harvesting', '台农一号', 'early', '右江区四塘镇', 2016, '沙壤', '喷灌', null, 420, '3.5×4.5m', '早熟，注意果实蝇', createdAt, createdAt)
  insertPlot.run('plot_3', ownerId, '南山幼树园', 12.0, 'young', '金煌芒', 'late', '田东县祥周镇', 2024, '红壤', '雨养+补灌', null, 360, null, '新植第二年，重点整形', createdAt, createdAt)
  insertPlot.run('plot_4', ownerId, '西岭风险观察区', 8.6, 'risk', '贵妃芒', 'mid', '田阳区那坡镇', 2015, '红壤', '滴灌', null, 210, null, '炭疽病高发区，加强监测', createdAt, createdAt)

  const insertTree = db.prepare(`
    INSERT INTO trees (id, owner_id, plot_id, code, variety, rootstock, plant_date, age_stage, row_spacing, tree_vigor, risk_tags_json)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `)
  insertTree.run('tree_1', ownerId, 'plot_1', 'E-01-012', '桂七芒', '土芒砧', '2018-03-15', 'peak', '4×5m', '中', null)
  insertTree.run('tree_2', ownerId, 'plot_1', 'E-01-088', '桂七芒', '土芒砧', '2018-03-15', 'peak', null, null, JSON.stringify(['炭疽病观察']))
  insertTree.run('tree_3', ownerId, 'plot_2', 'T-02-003', '台农一号', null, '2016-04-01', 'peak', null, null, JSON.stringify(['果实蝇']))

  const insertSeason = db.prepare(`
    INSERT INTO seasons (id, owner_id, plot_id, name, start_year, end_year, target_yield_kg, maturity_class, harvest_window_start, harvest_window_end)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `)
  insertSeason.run('season_1', ownerId, 'plot_1', '2025–2026 季', 2025, 2026, 45000, 'mid', '2026-06-15', '2026-07-25')
  insertSeason.run('season_2', ownerId, 'plot_2', '2025–2026 季', 2025, 2026, 22000, 'early', '2026-05-20', '2026-06-20')

  const insertPh = db.prepare(`
    INSERT INTO phenology_logs (id, owner_id, season_id, plot_id, stage_key, date, flower_induction, notes)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?)
  `)
  insertPh.run('ph_1', ownerId, 'season_1', 'plot_1', 'flower_bud', '2025-12-10', 'tip_control', '控梢后花芽分化明显')
  insertPh.run('ph_2', ownerId, 'season_1', 'plot_1', 'flowering', '2026-02-05', null, '盛花期，注意蓟马')
  insertPh.run('ph_3', ownerId, 'season_1', 'plot_1', 'expanding', '2026-04-20', null, null)
  insertPh.run('ph_4', ownerId, 'season_2', 'plot_2', 'coloring', '2026-05-28', null, '早熟品种转色')

  const insertFw = db.prepare(`
    INSERT INTO farm_works (id, owner_id, plot_id, season_id, type, date, payload_json, notes, created_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
  `)
  insertFw.run('fw_1', ownerId, 'plot_1', 'season_1', 'fertilize', '2026-03-12', JSON.stringify({ window: 'fruit_expand', npk: '15-15-15', amountKg: 120, method: '穴施' }), '膨果肥', createdAt)
  insertFw.run('fw_2', ownerId, 'plot_1', 'season_1', 'pest', '2026-04-02', JSON.stringify({ name: '炭疽病', severity: '中', part: '果实', treatment: '代森锰锌', effect: '好转' }), null, createdAt)
  insertFw.run('fw_3', ownerId, 'plot_2', 'season_2', 'harvest', '2026-06-08', JSON.stringify({ yieldKg: 8600, fruitWeightG: 280, brix: 16.2, maturity: 'half', grade: '一级', destination: 'fresh', unitPrice: 6.5, fee: 800, postHarvest: '预冷后常温后熟', outputValue: 8600 * 6.5 }), null, createdAt)
  insertFw.run('fw_4', ownerId, 'plot_2', null, 'flower_fruit', '2026-01-18', JSON.stringify({ action: 'flower_induction', method: 'chemical' }), '药剂催花', createdAt)
  insertFw.run('fw_5', ownerId, 'plot_1', null, 'prune', '2025-08-10', JSON.stringify({ method: '采后回缩' }), null, createdAt)

  const insertMedia = db.prepare(`
    INSERT INTO media_assets (id, owner_id, plot_id, title, taken_at, annotations_json, notes)
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `)
  insertMedia.run('media_1', ownerId, 'plot_1', '东坡一号 · 幼果期巡查', '2026-03-20', JSON.stringify(['lesion']), '局部炭疽斑')
  insertMedia.run('media_2', ownerId, 'plot_2', '台农园 · 转色果面', '2026-05-30', JSON.stringify(['sunburn']), '西侧日灼')
  insertMedia.run('media_3', ownerId, 'plot_4', '风险区 · 落果现场', '2026-04-15', JSON.stringify(['drop', 'lesion']), null)

  db.prepare(
    `INSERT INTO sales_batches (id, owner_id, plot_id, batch_no, harvest_date, variety, grade, maturity, destination, weight_kg, unit_price, amount, post_harvest, status, notes, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
  ).run('batch_1', ownerId, 'plot_2', 'B20260608-01', '2026-06-08', '台农一号', '一级', 'half', 'fresh', 8600, 6.5, 8600 * 6.5, '预冷后常温后熟', 'sold', '示范批次', createdAt)

  db.prepare(
    `INSERT INTO customers (id, owner_id, name, type, contact, phone, address, notes, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
  ).run('cust_1', ownerId, '百色鲜果商行', '批发', '张经理', '13900001111', '右江区批发市场', null, createdAt)

  db.prepare(
    `INSERT INTO orders (id, owner_id, order_no, customer_id, batch_id, status, amount, paid_amount, order_date, paid_at, notes, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
  ).run('order_1', ownerId, 'SO-20260610-01', 'cust_1', 'batch_1', 'paid', 55900, 55900, '2026-06-10', '2026-06-12', null, createdAt)

  db.prepare(
    `INSERT INTO price_quotes (id, owner_id, variety, grade, channel, price, unit, quote_date, source, notes)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
  ).run('pq_1', ownerId, '台农一号', '一级', '批发', 6.8, '元/kg', '2026-06-01', '本地市场', null)
  db.prepare(
    `INSERT INTO price_quotes (id, owner_id, variety, grade, channel, price, unit, quote_date, source, notes)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
  ).run('pq_2', ownerId, '桂七芒', '一级', '批发', 8.5, '元/kg', '2026-06-15', '本地市场', null)

  db.prepare(
    `INSERT INTO user_groups (id, owner_id, name, description, created_at) VALUES (?, ?, ?, ?, ?)`,
  ).run('grp_1', ownerId, '家庭成员组', '默认可录入农事', createdAt)

  db.prepare(
    `INSERT INTO map_tile_packs (id, owner_id, name, path, enabled, notes, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?)`,
  ).run('tile_1', ownerId, '百色示范区示意包', 'D:\\maps\\baise-demo', 0, '请替换为本地瓦片目录', createdAt)

  console.log('[seed] demo user/password: demo / demo123')
}
