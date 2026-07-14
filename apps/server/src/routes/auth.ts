import { Hono } from 'hono'
import { z } from 'zod'
import { get, run } from '../db'
import { mapUser } from '../db/mappers'
import type { UserRow } from '../db/types'
import { hashPassword, signToken, verifyPassword } from '../lib/auth'
import { badRequest, conflict, unauthorized } from '../lib/errors'
import { newId, nowIso } from '../lib/id'
import { requireAuth, type AuthVariables } from '../middleware/auth'

const loginSchema = z.object({
  username: z.string().min(1),
  password: z.string().min(1),
})

const registerSchema = z.object({
  username: z.string().min(2).max(64),
  password: z.string().min(6).max(128),
  name: z.string().min(1).max(64),
  phone: z.string().max(32).optional(),
})

export const authRoutes = new Hono<{ Variables: AuthVariables }>()

authRoutes.post('/login', async (c) => {
  const body = loginSchema.safeParse(await c.req.json())
  if (!body.success) throw badRequest('用户名或密码格式不正确')

  const row = get<UserRow>('SELECT * FROM users WHERE username = ?', [
    body.data.username,
  ])
  if (!row) throw unauthorized('用户名或密码错误')

  const ok = await verifyPassword(body.data.password, row.password_hash)
  if (!ok) throw unauthorized('用户名或密码错误')

  const user = mapUser(row)
  const token = await signToken({
    sub: user.id,
    username: user.username,
    role: user.role,
  })

  return c.json({ token, user })
})

authRoutes.post('/register', async (c) => {
  const body = registerSchema.safeParse(await c.req.json())
  if (!body.success) throw badRequest(body.error.errors[0]?.message || '参数错误')

  const exists = get<UserRow>('SELECT * FROM users WHERE username = ?', [
    body.data.username,
  ])
  if (exists) throw conflict('用户名已存在')

  const id = newId('u')
  const createdAt = nowIso()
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
      'owner',
      null,
      null,
      createdAt,
    ],
  )

  const row = get<UserRow>('SELECT * FROM users WHERE id = ?', [id])!
  const user = mapUser(row)
  const token = await signToken({
    sub: user.id,
    username: user.username,
    role: user.role,
  })

  return c.json({ token, user }, 201)
})

authRoutes.get('/me', requireAuth, async (c) => {
  return c.json(c.get('user'))
})

authRoutes.post('/logout', requireAuth, async (c) => {
  return c.json({ ok: true })
})
