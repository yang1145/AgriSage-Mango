import { randomBytes } from 'node:crypto'

export function newId(prefix: string) {
  return `${prefix}_${Date.now().toString(36)}_${randomBytes(4).toString('hex')}`
}

export function nowIso() {
  return new Date().toISOString()
}
