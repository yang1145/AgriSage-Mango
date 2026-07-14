import { Hono } from 'hono'
import { cors } from 'hono/cors'
import { HTTPException } from 'hono/http-exception'
import { API_PREFIX, APP_NAME, APP_VERSION } from '@agri-sage/shared'
import { HttpError } from './lib/errors'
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

  app.use(
    '*',
    cors({
      origin: ['http://localhost:5173', 'http://127.0.0.1:5173'],
      allowHeaders: ['Content-Type', 'Authorization'],
      allowMethods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
    }),
  )

  app.get('/health', (c) =>
    c.json({
      ok: true,
      name: APP_NAME,
      version: APP_VERSION,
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

  app.notFound((c) => c.json({ message: '接口不存在', path: c.req.path }, 404))

  return app
}
