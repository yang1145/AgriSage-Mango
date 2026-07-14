/**
 * 编译 桂收芒果.exe（嵌入 app.ico）
 */
import { execFileSync, execSync } from 'node:child_process'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const root = path.resolve(__dirname, '..')
const ico = path.join(root, 'installer', 'app.ico')
const cs = path.join(root, 'launcher', 'Launcher.cs')
const outDir = path.join(root, 'launcher', 'bin')
const outExe = path.join(outDir, '桂收芒果.exe')

const cscCandidates = [
  path.join(process.env.WINDIR || 'C:\\Windows', 'Microsoft.NET', 'Framework64', 'v4.0.30319', 'csc.exe'),
  path.join(process.env.WINDIR || 'C:\\Windows', 'Microsoft.NET', 'Framework', 'v4.0.30319', 'csc.exe'),
]

function findCsc() {
  for (const c of cscCandidates) {
    if (fs.existsSync(c)) return c
  }
  return null
}

function main() {
  if (!fs.existsSync(ico)) {
    console.log('Building icon first...')
    execSync('node scripts/build-icon.mjs', { cwd: root, stdio: 'inherit' })
  }
  if (!fs.existsSync(ico)) throw new Error('app.ico missing')
  if (!fs.existsSync(cs)) throw new Error('Launcher.cs missing')

  const csc = findCsc()
  if (!csc) throw new Error('csc.exe not found (.NET Framework 4.x)')

  fs.mkdirSync(outDir, { recursive: true })
  // 输出用英文临时名再复制，避免部分环境编码问题
  const tmpOut = path.join(outDir, 'AgriSageMango.exe')
  const args = [
    '/nologo',
    '/target:winexe',
    '/platform:anycpu',
    `/win32icon:${ico}`,
    `/out:${tmpOut}`,
    '/r:System.Windows.Forms.dll',
    '/r:System.Drawing.dll',
    cs,
  ]
  console.log('csc', args.join(' '))
  execFileSync(csc, args, { stdio: 'inherit' })

  fs.copyFileSync(tmpOut, outExe)
  // 便携目录若存在则同步
  const portable = path.join(root, 'release', 'AgriSage-Mango-portable')
  if (fs.existsSync(portable)) {
    fs.copyFileSync(outExe, path.join(portable, '桂收芒果.exe'))
    console.log('Copied to portable')
  }
  console.log('Launcher:', outExe, fs.statSync(outExe).size)
}

main()
