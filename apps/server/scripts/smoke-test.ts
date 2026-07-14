/**
 * 后端 API 冒烟验收（自托管 + 临时 SQLite，不改前端）
 * pnpm --filter @agri-sage/server test:api
 */

import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'

const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'agri-sage-mango-'))
process.env.AGRI_SAGE_DATA_DIR = tmpDir
process.env.AGRI_SAGE_DB_PATH = path.join(tmpDir, 'test.db')

const { createApp } = await import('../src/app')
const { getDbPath } = await import('../src/lib/paths')

type Step = { name: string; ok: boolean; detail?: string }

async function main() {
  const steps: Step[] = []
  const app = createApp()

  async function req(
    method: string,
    urlPath: string,
    opts?: { token?: string; body?: unknown; expectStatus?: number },
  ) {
    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
    }
    if (opts?.token) headers.Authorization = `Bearer ${opts.token}`

    const res = await app.request(urlPath, {
      method,
      headers,
      body: opts?.body !== undefined ? JSON.stringify(opts.body) : undefined,
    })

    const text = await res.text()
    let json: unknown = null
    try {
      json = text ? JSON.parse(text) : null
    } catch {
      json = text
    }

    const expect = opts?.expectStatus ?? 200
    if (res.status !== expect) {
      throw new Error(
        `${method} ${urlPath} => ${res.status} (expect ${expect}): ${text.slice(0, 400)}`,
      )
    }
    return { res, json }
  }

  try {
    steps.push({ name: 'self-host + temp db', ok: true, detail: getDbPath() })

    await req('GET', '/health')
    steps.push({ name: 'GET /health', ok: true })

    await req('GET', '/api/ping')
    steps.push({ name: 'GET /api/ping', ok: true })

    await req('GET', '/api/plots', { expectStatus: 401 })
    steps.push({ name: 'GET /api/plots without token => 401', ok: true })

    const login = await req('POST', '/api/auth/login', {
      body: { username: 'demo', password: 'demo123' },
    })
    const session = login.json as { token: string; user: { username: string } }
    if (!session.token || session.user.username !== 'demo') {
      throw new Error('login response invalid')
    }
    steps.push({ name: 'POST /api/auth/login demo', ok: true })
    const token = session.token

    const me = await req('GET', '/api/auth/me', { token })
    steps.push({
      name: 'GET /api/auth/me',
      ok: (me.json as { username: string }).username === 'demo',
    })

    const plots = await req('GET', '/api/plots', { token })
    const plotList = plots.json as { items: unknown[]; total: number }
    if (plotList.total < 1) throw new Error('seed plots missing')
    steps.push({ name: `GET /api/plots (${plotList.total})`, ok: true })

    const created = await req('POST', '/api/plots', {
      token,
      body: {
        name: '冒烟测试园',
        areaMu: 3.5,
        status: 'young',
        variety: '桂七芒',
        maturityClass: 'mid',
      },
      expectStatus: 201,
    })
    const plot = created.json as { id: string; name: string }
    steps.push({ name: 'POST /api/plots', ok: plot.name === '冒烟测试园' })

    await req('PUT', `/api/plots/${plot.id}`, {
      token,
      body: { notes: 'updated-by-smoke' },
    })
    const got = await req('GET', `/api/plots/${plot.id}`, { token })
    steps.push({
      name: 'PUT/GET plot',
      ok: (got.json as { notes?: string }).notes === 'updated-by-smoke',
    })

    const tree = await req('POST', '/api/trees', {
      token,
      body: {
        plotId: plot.id,
        variety: '桂七芒',
        code: 'SMOKE-1',
        riskTags: ['炭疽病观察'],
      },
      expectStatus: 201,
    })
    steps.push({
      name: 'POST /api/trees',
      ok: (tree.json as { code?: string }).code === 'SMOKE-1',
    })

    const trees = await req('GET', `/api/trees?plotId=${encodeURIComponent(plot.id)}`, {
      token,
    })
    steps.push({
      name: 'GET /api/trees',
      ok: (trees.json as { total: number }).total >= 1,
    })

    const season = await req('POST', '/api/seasons', {
      token,
      body: {
        plotId: plot.id,
        name: '2026 季',
        startYear: 2026,
        endYear: 2027,
        maturityClass: 'mid',
        harvestWindowStart: '2026-06-01',
        harvestWindowEnd: '2026-07-01',
      },
      expectStatus: 201,
    })
    const seasonId = (season.json as { id: string }).id
    steps.push({ name: 'POST /api/seasons', ok: Boolean(seasonId) })

    await req('POST', '/api/phenology', {
      token,
      body: {
        seasonId,
        stageKey: 'flower_bud',
        date: '2026-01-10',
        flowerInduction: 'tip_control',
      },
      expectStatus: 201,
    })
    steps.push({ name: 'POST /api/phenology', ok: true })

    await req('POST', '/api/farm-works', {
      token,
      body: {
        plotId: plot.id,
        type: 'harvest',
        date: '2026-06-20',
        payload: {
          yieldKg: 100,
          destination: 'fresh',
          unitPrice: 5,
          outputValue: 500,
          maturity: 'half',
        },
      },
      expectStatus: 201,
    })
    steps.push({ name: 'POST /api/farm-works', ok: true })

    await req('POST', '/api/media', {
      token,
      body: {
        plotId: plot.id,
        title: 'smoke media',
        takenAt: '2026-06-21',
        annotations: ['sunburn'],
      },
      expectStatus: 201,
    })
    steps.push({ name: 'POST /api/media', ok: true })

    const dict = await req('GET', '/api/dictionary', { token })
    const dictTotal = (dict.json as { total: number }).total
    steps.push({
      name: `GET /api/dictionary (${dictTotal})`,
      ok: dictTotal >= 20,
    })

    const pests = await req('GET', '/api/dictionary?category=pest', { token })
    steps.push({
      name: 'GET /api/dictionary?category=pest',
      ok: (pests.json as { total: number }).total >= 10,
    })

    const backup = await req('POST', '/api/backup', { token })
    const backupMsg = (backup.json as { fileName?: string }).fileName
    steps.push({ name: 'POST /api/backup', ok: Boolean(backupMsg) })

    await req('POST', '/api/export/excel', { token })
    steps.push({ name: 'POST /api/export/excel', ok: true })

    await req('POST', `/api/export/pdf/${plot.id}`, { token })
    steps.push({ name: 'POST /api/export/pdf/:id', ok: true })

    const reg = await req('POST', '/api/auth/register', {
      body: {
        username: `other_${Date.now()}`,
        password: 'other123',
        name: '其他用户',
      },
      expectStatus: 201,
    })
    const otherToken = (reg.json as { token: string }).token
    const otherPlots = await req('GET', '/api/plots', { token: otherToken })
    steps.push({
      name: 'data isolation (other user plots empty)',
      ok: (otherPlots.json as { total: number }).total === 0,
    })

    await req('DELETE', `/api/plots/${plot.id}`, { token, expectStatus: 204 })
    steps.push({ name: 'DELETE /api/plots/:id', ok: true })

    await req('POST', '/api/auth/logout', { token })
    steps.push({ name: 'POST /api/auth/logout', ok: true })
  } catch (e) {
    steps.push({
      name: 'FATAL',
      ok: false,
      detail: e instanceof Error ? e.message : String(e),
    })
  }

  const failed = steps.filter((s) => !s.ok)
  console.log('\n=== AgriSage-Mango API Smoke Test ===\n')
  for (const s of steps) {
    console.log(
      `${s.ok ? 'PASS' : 'FAIL'}  ${s.name}${s.detail ? ` — ${s.detail}` : ''}`,
    )
  }
  console.log(
    `\nResult: ${steps.filter((s) => s.ok).length}/${steps.length} passed`,
  )
  console.log(`Temp data: ${tmpDir}`)

  if (failed.length) process.exitCode = 1
}

main()
