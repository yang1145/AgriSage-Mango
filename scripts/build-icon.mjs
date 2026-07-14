/**
 * icon.svg → installer/app.ico（多尺寸）
 */
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { createRequire } from 'node:module'
import { execSync } from 'node:child_process'
import { pathToFileURL } from 'node:url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const root = path.resolve(__dirname, '..')
const require = createRequire(path.join(root, 'package.json'))
const svgPath = path.join(root, 'icon.svg')
const outIco = path.join(root, 'installer', 'app.ico')
const outPng = path.join(root, 'installer', 'app-256.png')

function ensureDep(name) {
  try {
    require.resolve(name)
  } catch {
    console.log(`Installing ${name}...`)
    execSync(`pnpm add -D -w ${name}`, { cwd: root, stdio: 'inherit' })
  }
}

async function main() {
  if (!fs.existsSync(svgPath)) throw new Error('icon.svg not found')
  ensureDep('sharp')
  ensureDep('to-ico')

  const sharp = require('sharp')
  const toIco = require('to-ico')

  const sizes = [16, 24, 32, 48, 64, 128, 256]
  const buffers = []
  for (const size of sizes) {
    const buf = await sharp(svgPath)
      .resize(size, size, {
        fit: 'contain',
        background: { r: 0, g: 0, b: 0, alpha: 0 },
      })
      .png()
      .toBuffer()
    buffers.push(buf)
    if (size === 256) fs.writeFileSync(outPng, buf)
  }

  const ico = await toIco(buffers)
  fs.mkdirSync(path.dirname(outIco), { recursive: true })
  fs.writeFileSync(outIco, ico)
  console.log('Wrote', outIco, ico.length, 'bytes')
  void pathToFileURL
}

main().catch((e) => {
  console.error(e)
  process.exit(1)
})
