import { Hono } from 'hono'
import { all } from '../db'
import { mapDictionary } from '../db/mappers'
import type { DictRow } from '../db/types'
import { requireAuth, type AuthVariables } from '../middleware/auth'

export const dictionaryRoutes = new Hono<{ Variables: AuthVariables }>()
dictionaryRoutes.use('*', requireAuth)

dictionaryRoutes.get('/', (c) => {
  const category = c.req.query('category')
  let rows = all<DictRow>('SELECT * FROM dictionary_items')
  if (category) rows = rows.filter((r) => r.category === category)
  const items = rows.map(mapDictionary)
  return c.json({ items, total: items.length })
})
