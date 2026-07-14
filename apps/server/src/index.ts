import { serve } from '@hono/node-server'
import { APP_NAME } from '@agri-sage/shared'
import { createApp } from './app'
import { getDbPath } from './lib/paths'

const app = createApp()
const port = Number(process.env.PORT ?? 8787)

console.log(`[${APP_NAME}] server listening on http://127.0.0.1:${port}`)
console.log(`[${APP_NAME}] database: ${getDbPath()}`)

serve({
  fetch: app.fetch,
  port,
})
