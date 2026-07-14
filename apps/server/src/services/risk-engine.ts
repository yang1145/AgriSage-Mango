import type { RiskEvent } from '@agri-sage/shared'
import { all, get, run } from '../db'
import { newId } from '../lib/id'

interface PlotRow {
  id: string
  name: string
  status: string
  owner_id: string
}

interface PhenoRow {
  id: string
  plot_id: string
  stage_key: string
  date: string
}

interface FarmRow {
  id: string
  plot_id: string
  type: string
  date: string
  payload_json: string
  notes: string | null
}

function daysBetween(a: string, b: string) {
  const da = new Date(a).getTime()
  const db = new Date(b).getTime()
  return Math.abs(db - da) / (1000 * 3600 * 24)
}

function parsePayload(raw: string) {
  try {
    return JSON.parse(raw || '{}') as Record<string, unknown>
  } catch {
    return {}
  }
}

/** 基于已录数据的芒果规则风险（非 AI） */
export function evaluateRisks(ownerId: string): RiskEvent[] {
  const today = new Date().toISOString().slice(0, 10)
  const plots = all<PlotRow>('SELECT id, name, status, owner_id FROM plots WHERE owner_id = ?', [
    ownerId,
  ])
  const phenos = all<PhenoRow>(
    'SELECT id, plot_id, stage_key, date FROM phenology_logs WHERE owner_id = ?',
    [ownerId],
  )
  const works = all<FarmRow>(
    'SELECT id, plot_id, type, date, payload_json, notes FROM farm_works WHERE owner_id = ?',
    [ownerId],
  )
  const overrides = all<{ risk_key: string; status: string }>(
    'SELECT risk_key, status FROM risk_overrides WHERE owner_id = ?',
    [ownerId],
  )
  const overrideMap = new Map(overrides.map((o) => [o.risk_key, o.status]))

  const events: RiskEvent[] = []

  for (const plot of plots) {
    if (plot.status === 'risk') {
      events.push({
        id: `R-PLOT-${plot.id}`,
        plotId: plot.id,
        plotName: plot.name,
        level: 'warning',
        ruleId: 'R-PLOT-RISK',
        title: '地块处于风险状态',
        message: `「${plot.name}」标记为风险，请加强巡查与病虫记录。`,
        createdAt: today,
        status: 'open',
      })
    }

    const plotPhenos = phenos.filter((p) => p.plot_id === plot.id)
    const plotWorks = works.filter((w) => w.plot_id === plot.id)

    const flowering = plotPhenos
      .filter((p) => p.stage_key === 'flowering' || p.stage_key === 'flower_bud')
      .sort((a, b) => b.date.localeCompare(a.date))[0]

    if (flowering) {
      const hasThrips = plotWorks.some((w) => {
        if (w.type !== 'pest') return false
        const p = parsePayload(w.payload_json)
        const name = String(p.name || w.notes || '')
        return name.includes('蓟马') && daysBetween(w.date, flowering.date) <= 40
      })
      if (!hasThrips) {
        events.push({
          id: `R-THR-${plot.id}`,
          plotId: plot.id,
          plotName: plot.name,
          level: 'warning',
          ruleId: 'R-THR-01',
          title: '开花后缺少蓟马防治记录',
          message: `「${plot.name}」于 ${flowering.date} 进入花期相关物候，近窗期内未见蓟马防治，建议巡查。`,
          createdAt: today,
          status: 'open',
        })
      }
    }

    const coloring = plotPhenos
      .filter((p) => p.stage_key === 'coloring' || p.stage_key === 'harvest')
      .sort((a, b) => b.date.localeCompare(a.date))[0]

    if (coloring) {
      const hasFlyOrBag = plotWorks.some((w) => {
        if (w.type === 'pest') {
          const p = parsePayload(w.payload_json)
          return String(p.name || '').includes('果实蝇')
        }
        if (w.type === 'flower_fruit') {
          const p = parsePayload(w.payload_json)
          return p.action === 'bagging' || String(p.action || '').includes('套袋')
        }
        return false
      })
      if (!hasFlyOrBag) {
        events.push({
          id: `R-FLY-${plot.id}`,
          plotId: plot.id,
          plotName: plot.name,
          level: 'critical',
          ruleId: 'R-FLY-01',
          title: '转色/采前果实蝇或套袋缺失',
          message: `「${plot.name}」已进入转色/采收相关阶段，未见套袋或果实蝇防治记录。`,
          createdAt: today,
          status: 'open',
        })
      }
    }

    const anthrax = plotWorks.find((w) => {
      if (w.type !== 'pest') return false
      const p = parsePayload(w.payload_json)
      return String(p.name || '').includes('炭疽')
    })
    if (anthrax) {
      events.push({
        id: `R-ANT-${plot.id}-${anthrax.id}`,
        plotId: plot.id,
        plotName: plot.name,
        level: 'warning',
        ruleId: 'R-ANT-01',
        title: '炭疽病关注',
        message: `「${plot.name}」有炭疽相关记录（${anthrax.date}），花果期阴雨需持续防护。`,
        createdAt: anthrax.date,
        status: 'open',
      })
    }
  }

  return events.map((e) => {
    const st = overrideMap.get(e.id)
    if (st === 'ignored' || st === 'resolved') {
      return { ...e, status: st as RiskEvent['status'] }
    }
    return e
  })
}

export function setRiskStatus(ownerId: string, riskKey: string, status: string) {
  const existing = get<{ id: string }>(
    'SELECT id FROM risk_overrides WHERE owner_id = ? AND risk_key = ?',
    [ownerId, riskKey],
  )
  const now = new Date().toISOString()
  if (existing) {
    run('UPDATE risk_overrides SET status = ?, updated_at = ? WHERE id = ?', [
      status,
      now,
      existing.id,
    ])
  } else {
    run(
      'INSERT INTO risk_overrides (id, owner_id, risk_key, status, updated_at) VALUES (?, ?, ?, ?, ?)',
      [newId('ro'), ownerId, riskKey, status, now],
    )
  }
}
