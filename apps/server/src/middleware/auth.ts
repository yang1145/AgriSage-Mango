import { createMiddleware } from 'hono/factory'
import type { User } from '@agri-sage/shared'
import { get } from '../db'
import { mapUser } from '../db/mappers'
import type { UserRow } from '../db/types'
import { verifyToken } from '../lib/auth'
import { unauthorized } from '../lib/errors'

export type AuthVariables = {
  user: User
  userId: string
}

export const requireAuth = createMiddleware<{ Variables: AuthVariables }>(
  async (c, next) => {
    const header = c.req.header('authorization') || c.req.header('Authorization')
    if (!header?.startsWith('Bearer ')) {
      throw unauthorized()
    }
    const token = header.slice(7).trim()
    if (!token) throw unauthorized()

    let payload
    try {
      payload = await verifyToken(token)
    } catch {
      throw unauthorized()
    }

    const row = get<UserRow>('SELECT * FROM users WHERE id = ?', [payload.sub])
    if (!row) throw unauthorized('用户不存在')

    const user = mapUser(row)
    c.set('user', user)
    c.set('userId', user.id)
    await next()
  },
)
