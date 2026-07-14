import { DatabaseSync } from 'node:sqlite'
import { getDbPath } from '../lib/paths'
import { ensureSchema } from './migrate'
import { seedIfEmpty } from './seed'

let _sqlite: DatabaseSync | null = null
let _seeded = false

export function getSqlite() {
  if (!_sqlite) {
    const dbPath = getDbPath()
    _sqlite = new DatabaseSync(dbPath)
    _sqlite.exec('PRAGMA journal_mode = WAL;')
    _sqlite.exec('PRAGMA foreign_keys = ON;')
    ensureSchema(_sqlite)
  }
  return _sqlite
}

/** 确保 schema + seed */
export function initDb() {
  const db = getSqlite()
  if (!_seeded) {
    seedIfEmpty(db)
    _seeded = true
  }
  return db
}

// node:sqlite StatementSync 参数类型较严，运行时接受 null/string/number
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type SqlParams = any[]

export function all<T>(sql: string, params: SqlParams = []): T[] {
  const stmt = getSqlite().prepare(sql)
  return stmt.all(...params) as T[]
}

export function get<T>(sql: string, params: SqlParams = []): T | undefined {
  const stmt = getSqlite().prepare(sql)
  return stmt.get(...params) as T | undefined
}

export function run(sql: string, params: SqlParams = []) {
  const stmt = getSqlite().prepare(sql)
  return stmt.run(...params)
}
