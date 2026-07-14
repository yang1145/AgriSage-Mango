import { serve } from '@hono/node-server'
import { APP_NAME } from '@agri-sage/shared'
import { createApp } from './app'
import { getDbPath, getWebDist } from './lib/paths'

const app = createApp()
const port = Number(process.env.PORT ?? 8787)
const web = getWebDist()

console.log(`[${APP_NAME}] server listening on http://127.0.0.1:${port}`)
console.log(`[${APP_NAME}] database: ${getDbPath()}`)
if (web) console.log(`[${APP_NAME}] web: ${web}`)

serve({
  fetch: app.fetch,
  port,
  hostname: '127.0.0.1',
})
