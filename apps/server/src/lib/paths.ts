import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))

/** 数据目录：环境变量优先，否则 apps/server/data */
export function getDataDir() {
  const fromEnv = process.env.AGRI_SAGE_DATA_DIR
  if (fromEnv) {
    fs.mkdirSync(fromEnv, { recursive: true })
    return fromEnv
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
