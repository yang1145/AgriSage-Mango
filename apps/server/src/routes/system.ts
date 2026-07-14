import { Hono } from 'hono'
import { z } from 'zod'
import {
  DEFAULT_ROLE_PERMISSIONS,
  type RoleKey,
} from '@agri-sage/shared'
import { all, get, run } from '../db'
import { mapUser } from '../db/mappers'
import type { UserRow } from '../db/types'
import { hashPassword } from '../lib/auth'
import { badRequest, conflict, forbidden, notFound } from '../lib/errors'
import { newId, nowIso } from '../lib/id'
import { requireAuth, type AuthVariables } from '../middleware/auth'

export const systemRoutes = new Hono<{ Variables: AuthVariables }>()
systemRoutes.use('*', requireAuth)

function requireOwner(c: { get: (k: 'user') => { role: string } }) {
  if (c.get('user').role !== 'owner') throw forbidden('仅户主可管理系统用户')
}

// —— Users ——
systemRoutes.get('/users', (c) => {
  requireOwner(c)
  const ownerId = c.get('userId')
  // 简化：本机所有用户（单机多账号）+ 当前户主
  const rows = all<UserRow>('SELECT * FROM users ORDER BY created_at DESC')
  void ownerId
  return c.json({ items: rows.map(mapUser), total: rows.length })
})

systemRoutes.post('/users', async (c) => {
  requireOwner(c)
  const body = z
    .object({
      username: z.string().min(2),
      password: z.string().min(6),
      name: z.string().min(1),
      phone: z.string().optional(),
      role: z.enum(['owner', 'member', 'coop_admin', 'technician', 'sales']),
      orgName: z.string().optional(),
    })
    .safeParse(await c.req.json())
  if (!body.success) throw badRequest('用户参数不正确')

  if (get('SELECT id FROM users WHERE username = ?', [body.data.username])) {
    throw conflict('用户名已存在')
  }

  const id = newId('u')
  const passwordHash = await hashPassword(body.data.password)
  run(
    `INSERT INTO users (id, username, password_hash, name, phone, role, org_id, org_name, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      id,
      body.data.username,
      passwordHash,
      body.data.name,
      body.data.phone ?? null,
      body.data.role,
      null,
      body.data.orgName ?? null,
      nowIso(),
    ],
  )
  return c.json(mapUser(get<UserRow>('SELECT * FROM users WHERE id = ?', [id])!), 201)
})

systemRoutes.put('/users/:id', async (c) => {
  requireOwner(c)
  const id = c.req.param('id')
  const existing = get<UserRow>('SELECT * FROM users WHERE id = ?', [id])
  if (!existing) throw notFound('用户不存在')

  const body = z
    .object({
      name: z.string().optional(),
      phone: z.string().optional().nullable(),
      role: z.enum(['owner', 'member', 'coop_admin', 'technician', 'sales']).optional(),
      orgName: z.string().optional().nullable(),
      password: z.string().min(6).optional(),
    })
    .safeParse(await c.req.json())
  if (!body.success) throw badRequest('用户参数不正确')

  const passwordHash = body.data.password
    ? await hashPassword(body.data.password)
    : existing.password_hash

  run(
    `UPDATE users SET name = ?, phone = ?, role = ?, org_name = ?, password_hash = ? WHERE id = ?`,
    [
      body.data.name ?? existing.name,
      body.data.phone === undefined ? existing.phone : body.data.phone,
      body.data.role ?? existing.role,
      body.data.orgName === undefined ? existing.org_name : body.data.orgName,
      passwordHash,
      id,
    ],
  )
  return c.json(mapUser(get<UserRow>('SELECT * FROM users WHERE id = ?', [id])!))
})

// —— Groups ——
systemRoutes.get('/groups', (c) => {
  const ownerId = c.get('userId')
  const rows = all<{
    id: string
    name: string
    description: string | null
    created_at: string
  }>('SELECT * FROM user_groups WHERE owner_id = ?', [ownerId])

  const items = rows.map((r) => {
    const cnt = get<{ c: number }>(
      'SELECT COUNT(*) AS c FROM user_group_members WHERE group_id = ?',
      [r.id],
    )
    return {
      id: r.id,
      name: r.name,
      description: r.description ?? undefined,
      memberCount: cnt?.c ?? 0,
    }
  })
  return c.json({ items, total: items.length })
})

systemRoutes.post('/groups', async (c) => {
  const ownerId = c.get('userId')
  const body = z
    .object({
      name: z.string().min(1),
      description: z.string().optional().nullable(),
    })
    .safeParse(await c.req.json())
  if (!body.success) throw badRequest('用户组参数不正确')
  const id = newId('grp')
  run(
    'INSERT INTO user_groups (id, owner_id, name, description, created_at) VALUES (?, ?, ?, ?, ?)',
    [id, ownerId, body.data.name, body.data.description ?? null, nowIso()],
  )
  return c.json(
    {
      id,
      name: body.data.name,
      description: body.data.description ?? undefined,
      memberCount: 0,
    },
    201,
  )
})

systemRoutes.post('/groups/:id/members', async (c) => {
  const ownerId = c.get('userId')
  const groupId = c.req.param('id')
  const group = get('SELECT id FROM user_groups WHERE id = ? AND owner_id = ?', [
    groupId,
    ownerId,
  ])
  if (!group) throw notFound('用户组不存在')
  const body = z.object({ userId: z.string().min(1) }).safeParse(await c.req.json())
  if (!body.success) throw badRequest('userId 必填')
  run(
    'INSERT OR IGNORE INTO user_group_members (group_id, user_id) VALUES (?, ?)',
    [groupId, body.data.userId],
  )
  return c.json({ ok: true })
})

// —— Permissions ——
systemRoutes.get('/permissions', (c) => {
  const rows = all<{ role: string; permissions_json: string }>(
    'SELECT * FROM role_permissions',
  )
  if (!rows.length) {
    const items = Object.entries(DEFAULT_ROLE_PERMISSIONS).map(([role, permissions]) => ({
      role: role as RoleKey,
      permissions,
    }))
    return c.json({ items, total: items.length })
  }
  const items = rows.map((r) => ({
    role: r.role as RoleKey,
    permissions: JSON.parse(r.permissions_json) as string[],
  }))
  return c.json({ items, total: items.length })
})

systemRoutes.put('/permissions/:role', async (c) => {
  requireOwner(c)
  const role = c.req.param('role')
  const body = z.object({ permissions: z.array(z.string()) }).safeParse(await c.req.json())
  if (!body.success) throw badRequest('权限参数不正确')

  const existing = get('SELECT role FROM role_permissions WHERE role = ?', [role])
  const json = JSON.stringify(body.data.permissions)
  if (existing) {
    run('UPDATE role_permissions SET permissions_json = ? WHERE role = ?', [json, role])
  } else {
    run('INSERT INTO role_permissions (role, permissions_json) VALUES (?, ?)', [role, json])
  }
  return c.json({ role, permissions: body.data.permissions })
})

// —— Map tiles (lite) ——
systemRoutes.get('/map-tiles', (c) => {
  const ownerId = c.get('userId')
  const rows = all<Record<string, unknown>>(
    'SELECT * FROM map_tile_packs WHERE owner_id = ? ORDER BY created_at DESC',
    [ownerId],
  )
  const items = rows.map((r) => ({
    id: r.id,
    name: r.name,
    path: r.path,
    enabled: Boolean(r.enabled),
    notes: r.notes || undefined,
    createdAt: r.created_at,
  }))
  return c.json({ items, total: items.length })
})

systemRoutes.post('/map-tiles', async (c) => {
  const ownerId = c.get('userId')
  const body = z
    .object({
      name: z.string().min(1),
      path: z.string().min(1),
      enabled: z.boolean().optional(),
      notes: z.string().optional().nullable(),
    })
    .safeParse(await c.req.json())
  if (!body.success) throw badRequest('瓦片包参数不正确')
  const id = newId('tile')
  run(
    `INSERT INTO map_tile_packs (id, owner_id, name, path, enabled, notes, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?)`,
    [
      id,
      ownerId,
      body.data.name,
      body.data.path,
      body.data.enabled ? 1 : 0,
      body.data.notes ?? null,
      nowIso(),
    ],
  )
  return c.json(
    {
      id,
      name: body.data.name,
      path: body.data.path,
      enabled: Boolean(body.data.enabled),
      notes: body.data.notes ?? undefined,
      createdAt: nowIso(),
    },
    201,
  )
})

systemRoutes.put('/map-tiles/:id', async (c) => {
  const ownerId = c.get('userId')
  const id = c.req.param('id')
  const existing = get<Record<string, unknown>>(
    'SELECT * FROM map_tile_packs WHERE id = ? AND owner_id = ?',
    [id, ownerId],
  )
  if (!existing) throw notFound('瓦片包不存在')
  const body = z
    .object({
      enabled: z.boolean().optional(),
      name: z.string().optional(),
      path: z.string().optional(),
      notes: z.string().optional().nullable(),
    })
    .safeParse(await c.req.json())
  if (!body.success) throw badRequest('参数不正确')

  // 启用时关闭其他
  if (body.data.enabled) {
    run('UPDATE map_tile_packs SET enabled = 0 WHERE owner_id = ?', [ownerId])
  }

  run(
    'UPDATE map_tile_packs SET name = ?, path = ?, enabled = ?, notes = ? WHERE id = ?',
    [
      body.data.name ?? existing.name,
      body.data.path ?? existing.path,
      body.data.enabled === undefined
        ? existing.enabled
        : body.data.enabled
          ? 1
          : 0,
      body.data.notes === undefined ? existing.notes : body.data.notes,
      id,
    ],
  )
  const row = get<Record<string, unknown>>('SELECT * FROM map_tile_packs WHERE id = ?', [id])!
  return c.json({
    id: row.id,
    name: row.name,
    path: row.path,
    enabled: Boolean(row.enabled),
    notes: row.notes || undefined,
    createdAt: row.created_at,
  })
})
