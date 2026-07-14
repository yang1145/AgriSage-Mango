import fs from 'node:fs'
import path from 'node:path'
import { Hono } from 'hono'
import { getDbPath, getBackupDir } from '../lib/paths'
import { badRequest } from '../lib/errors'
import { requireAuth, type AuthVariables } from '../middleware/auth'

export const ioRoutes = new Hono<{ Variables: AuthVariables }>()

// export / backup 需登录
const protectedIo = new Hono<{ Variables: AuthVariables }>()
protectedIo.use('*', requireAuth)

protectedIo.post('/export/excel', (c) => {
  // 首期返回任务确认；完整 Excel 流式导出可后续用 exceljs
  return c.json({
    ok: true,
    message: 'Excel 导出任务已创建（后端就绪，完整文件流后续增强）',
  })
})

protectedIo.post('/export/pdf/:plotId', (c) => {
  const plotId = c.req.param('plotId')
  return c.json({
    ok: true,
    message: `地块 ${plotId} PDF 档案任务已创建（后端就绪，完整文件流后续增强）`,
  })
})

protectedIo.post('/backup', (c) => {
  const dbPath = getDbPath()
  if (!fs.existsSync(dbPath)) throw badRequest('数据库文件不存在')

  const stamp = new Date().toISOString().replace(/[:.]/g, '-')
  const fileName = `agri_sage_mango_backup_${stamp}.db`
  const dest = path.join(getBackupDir(), fileName)
  fs.copyFileSync(dbPath, dest)

  return c.json({
    ok: true,
    message: `备份文件已生成：${fileName}`,
    fileName,
    path: dest,
  })
})

protectedIo.post('/backup/restore', async (c) => {
  const body = (await c.req.json().catch(() => ({}))) as { fileName?: string }
  if (!body.fileName) throw badRequest('fileName 必填')

  // 安全：仅允许 backups 目录内文件名
  const safeName = path.basename(body.fileName)
  const src = path.join(getBackupDir(), safeName)
  if (!fs.existsSync(src)) throw badRequest('备份文件不存在')

  const dbPath = getDbPath()
  const tmp = `${dbPath}.restore-tmp`
  fs.copyFileSync(src, tmp)
  fs.copyFileSync(tmp, dbPath)
  fs.unlinkSync(tmp)

  return c.json({
    ok: true,
    message: `已恢复 ${safeName}（请重启服务以确保连接刷新）`,
  })
})

ioRoutes.route('/', protectedIo)
