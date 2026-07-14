import fs from 'node:fs'
import path from 'node:path'
import { Hono } from 'hono'
import { cors } from 'hono/cors'
import { HTTPException } from 'hono/http-exception'
import { serveStatic } from '@hono/node-server/serve-static'
import { API_PREFIX, APP_NAME, APP_VERSION } from '@agri-sage/shared'
import { HttpError } from './lib/errors'
import { getWebDist } from './lib/paths'
import { initDb } from './db'
import { authRoutes } from './routes/auth'
import { plotRoutes } from './routes/plots'
import { treeRoutes } from './routes/trees'
import { seasonRoutes } from './routes/seasons'
import { phenologyRoutes } from './routes/phenology'
import { farmWorkRoutes } from './routes/farm-works'
import { mediaRoutes } from './routes/media'
import { dictionaryRoutes } from './routes/dictionary'
import { ioRoutes } from './routes/io'
import { analyticsRoutes } from './routes/analytics'
import { salesRoutes } from './routes/sales'
import { systemRoutes } from './routes/system'
import { mapTileRoutes } from './routes/map-tiles'

export function createApp() {
  initDb()

  const app = new Hono()
  const webDist = getWebDist()

  app.use(
    '*',
    cors({
      origin: [
        'http://localhost:5173',
        'http://127.0.0.1:5173',
        'http://localhost:8787',
        'http://127.0.0.1:8787',
      ],
      allowHeaders: ['Content-Type', 'Authorization'],
      allowMethods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
    }),
  )

  app.get('/health', (c) =>
    c.json({
      ok: true,
      name: APP_NAME,
      version: APP_VERSION,
      web: Boolean(webDist),
    }),
  )

  const api = new Hono()
  api.get('/ping', (c) => c.json({ message: 'pong' }))

  api.route('/auth', authRoutes)
  api.route('/plots', plotRoutes)
  api.route('/trees', treeRoutes)
  api.route('/seasons', seasonRoutes)
  api.route('/phenology', phenologyRoutes)
  api.route('/farm-works', farmWorkRoutes)
  api.route('/media', mediaRoutes)
  api.route('/dictionary', dictionaryRoutes)
  api.route('/analytics', analyticsRoutes)
  api.route('/sales', salesRoutes)
  api.route('/system', systemRoutes)
  api.route('/', mapTileRoutes)
  api.route('/', ioRoutes)

  app.route(API_PREFIX, api)

  // 生产：托管前端 SPA
  if (webDist) {
    const root = webDist.replace(/\\/g, '/')
    app.use(
      '/*',
      serveStatic({
        root,
        rewriteRequestPath: (p) => {
          // serve-static 需要相对 root 的路径
          if (p === '/') return '/index.html'
          return p
        },
      }),
    )
    // SPA fallback：非 API 且无静态文件时回 index.html
    app.get('*', async (c) => {
      const reqPath = c.req.path
      if (reqPath.startsWith('/api') || reqPath === '/health') {
        return c.json({ message: '接口不存在', path: reqPath }, 404)
      }
      const indexPath = path.join(webDist, 'index.html')
      if (!fs.existsSync(indexPath)) {
        return c.text('前端资源缺失', 500)
      }
      const html = fs.readFileSync(indexPath, 'utf8')
      return c.html(html)
    })
  }

  app.onError((err, c) => {
    if (err instanceof HttpError) {
      return c.json(
        { message: err.message, code: err.code },
        err.status as 400 | 401 | 403 | 404 | 409,
      )
    }
    if (err instanceof HTTPException) {
      return c.json({ message: err.message }, err.status)
    }
    console.error('[server error]', err)
    return c.json({ message: '服务器内部错误' }, 500)
  })

  if (!webDist) {
    app.notFound((c) => c.json({ message: '接口不存在', path: c.req.path }, 404))
  }

  return app
}
