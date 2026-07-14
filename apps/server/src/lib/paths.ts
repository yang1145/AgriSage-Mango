import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))

function isPackaged() {
  return (
    process.env.AGRI_SAGE_PACKAGED === '1' ||
    process.env.AGRI_SAGE_PACKAGED === 'true'
  )
}

/** 数据目录：环境变量 > 安装版 LOCALAPPDATA > 开发 apps/server/data */
export function getDataDir() {
  if (process.env.AGRI_SAGE_DATA_DIR) {
    const dir = process.env.AGRI_SAGE_DATA_DIR
    fs.mkdirSync(dir, { recursive: true })
    return dir
  }
  if (isPackaged()) {
    const dir = path.join(
      process.env.LOCALAPPDATA || path.join(os.homedir(), 'AppData', 'Local'),
      'AgriSage-Mango',
    )
    fs.mkdirSync(dir, { recursive: true })
    return dir
  }
  const dir = path.resolve(__dirname, '../../data')
  fs.mkdirSync(dir, { recursive: true })
  return dir
}

export function getDbPath() {
  return process.env.AGRI_SAGE_DB_PATH || path.join(getDataDir(), 'agri_sage_mango.db')
}

export function getBackupDir() {
  const dir = path.join(getDataDir(), 'backups')
  fs.mkdirSync(dir, { recursive: true })
  return dir
}

export function getUploadsDir() {
  const dir = path.join(getDataDir(), 'uploads')
  fs.mkdirSync(dir, { recursive: true })
  return dir
}

export function getTilesRoot() {
  const dir = path.join(getDataDir(), 'tiles')
  fs.mkdirSync(dir, { recursive: true })
  return dir
}

/** 前端静态目录（安装包 / 环境变量） */
export function getWebDist() {
  if (process.env.WEB_DIST) {
    return path.resolve(process.env.WEB_DIST)
  }
  // 相对 server 产物：../web
  const candidates = [
    path.resolve(__dirname, '../web'),
    path.resolve(__dirname, '../../web'),
    path.resolve(process.cwd(), 'web'),
    path.resolve(process.cwd(), 'app/web'),
  ]
  for (const c of candidates) {
    if (fs.existsSync(path.join(c, 'index.html'))) return c
  }
  return null
}
