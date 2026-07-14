/**
 * 补全启动器(exe+图标) + Inno + 冒烟
 */
import { spawn, spawnSync } from 'node:child_process'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const root = path.resolve(__dirname, '..')
const portableDir = path.join(root, 'release', 'AgriSage-Mango-portable')
const releaseDir = path.join(root, 'release')
const launcherSrc = path.join(root, 'launcher', 'bin', '桂收芒果.exe')
const icoPath = path.join(root, 'installer', 'app.ico')

function runNode(script) {
  const r = spawnSync(process.execPath, [path.join(root, script)], {
    cwd: root,
    stdio: 'inherit',
  })
  if (r.status !== 0) throw new Error(script + ' failed')
}

function ensureIconAndLauncher() {
  if (!fs.existsSync(icoPath)) {
    runNode('scripts/build-icon.mjs')
  }
  runNode('scripts/build-launcher.mjs')
  if (!fs.existsSync(launcherSrc)) {
    throw new Error('launcher exe missing: ' + launcherSrc)
  }
}

function writeLauncherFiles() {
  ensureIconAndLauncher()

  // 主启动器：exe
  fs.copyFileSync(launcherSrc, path.join(portableDir, '桂收芒果.exe'))
  // 同步 ico 到便携目录（可选）
  fs.copyFileSync(icoPath, path.join(portableDir, 'app.ico'))

  // 保留 bat 作为备用
  const bat = [
    '@echo off',
    'chcp 65001 >nul',
    'start "" "%~dp0桂收芒果.exe"',
    '',
  ].join('\r\n')
  fs.writeFileSync(path.join(portableDir, '启动桂收芒果.bat'), bat, 'utf8')

  fs.writeFileSync(
    path.join(portableDir, '使用说明.txt'),
    [
      '桂收 · 芒果专用版 便携版',
      '',
      '1. 双击「桂收芒果.exe」启动（芒果图标）',
      '2. 浏览器将打开 http://127.0.0.1:8787',
      '3. 演示账号：demo / demo123',
      '4. 数据目录：%LOCALAPPDATA%\\AgriSage-Mango',
      '',
      '说明：无需安装 Node.js；关闭浏览器不会自动退出后台服务。',
      '',
    ].join('\r\n'),
    'utf8',
  )

  // 删除旧 vbs（若存在）
  const oldVbs = path.join(portableDir, '桂收芒果.vbs')
  if (fs.existsSync(oldVbs)) fs.unlinkSync(oldVbs)

  console.log('Launcher exe installed')
}

function writeInno() {
  const iss = `; 桂收 · 芒果专用版 Inno Setup
#define MyAppName "桂收芒果"
#define MyAppNameFull "桂收 · 芒果专用版"
#define MyAppVersion "0.1.0"
#define MyAppPublisher "AgriSage"
#define MyAppExeName "桂收芒果.exe"

[Setup]
AppId={{A8F3C2E1-9B4D-4F6A-8E2C-1D0B7A5F3E9C}
AppName={#MyAppNameFull}
AppVersion={#MyAppVersion}
AppPublisher={#MyAppPublisher}
DefaultDirName={localappdata}\\Programs\\AgriSage-Mango
DefaultGroupName={#MyAppNameFull}
DisableProgramGroupPage=yes
OutputDir=..\\release
OutputBaseFilename=桂收芒果专用版_Setup_x64
SetupIconFile=app.ico
UninstallDisplayIcon={app}\\{#MyAppExeName}
Compression=lzma2
SolidCompression=yes
WizardStyle=modern
ArchitecturesAllowed=x64compatible
ArchitecturesInstallIn64BitMode=x64compatible
PrivilegesRequired=lowest
CloseApplications=no

[Languages]
Name: "english"; MessagesFile: "compiler:Default.isl"

[Tasks]
Name: "desktopicon"; Description: "Create a desktop icon"; GroupDescription: "Additional icons:"

[Files]
Source: "..\\release\\AgriSage-Mango-portable\\*"; DestDir: "{app}"; Flags: ignoreversion recursesubdirs createallsubdirs

[Icons]
Name: "{group}\\{#MyAppNameFull}"; Filename: "{app}\\{#MyAppExeName}"; IconFilename: "{app}\\{#MyAppExeName}"
Name: "{group}\\Uninstall {#MyAppNameFull}"; Filename: "{uninstallexe}"
Name: "{autodesktop}\\{#MyAppNameFull}"; Filename: "{app}\\{#MyAppExeName}"; IconFilename: "{app}\\{#MyAppExeName}"; Tasks: desktopicon

[Run]
Filename: "{app}\\{#MyAppExeName}"; Description: "Launch {#MyAppNameFull}"; Flags: nowait postinstall skipifsilent
`
  const issPath = path.join(root, 'installer', 'setup.iss')
  fs.mkdirSync(path.dirname(issPath), { recursive: true })
  fs.writeFileSync(issPath, iss, 'utf8')
  return issPath
}

function runInno(issPath) {
  const candidates = [
    process.env.ISCC,
    'C:\\Program Files (x86)\\Inno Setup 6\\ISCC.exe',
    'C:\\Program Files\\Inno Setup 6\\ISCC.exe',
  ].filter(Boolean)
  const iscc = candidates.find((c) => fs.existsSync(c))
  if (!iscc) {
    console.warn('ISCC not found, skip installer')
    return false
  }
  console.log('ISCC', iscc)
  const r = spawnSync(iscc, [issPath], { stdio: 'inherit' })
  if (r.status !== 0) throw new Error('Inno Setup failed: ' + r.status)
  return true
}

async function smoke() {
  const nodeExe = path.join(portableDir, 'runtime', 'node.exe')
  const serverJs = path.join(portableDir, 'app', 'server', 'index.mjs')
  const web = path.join(portableDir, 'app', 'web')
  const exe = path.join(portableDir, '桂收芒果.exe')
  if (!fs.existsSync(exe)) throw new Error('桂收芒果.exe missing')
  if (!fs.existsSync(nodeExe) || !fs.existsSync(serverJs)) {
    throw new Error('portable layout incomplete')
  }

  const testData = path.join(releaseDir, 'test-data')
  fs.rmSync(testData, { recursive: true, force: true })
  fs.mkdirSync(testData, { recursive: true })

  const proc = spawn(nodeExe, [serverJs], {
    env: {
      ...process.env,
      PORT: '8799',
      AGRI_SAGE_PACKAGED: '1',
      WEB_DIST: web,
      AGRI_SAGE_DATA_DIR: testData,
    },
    stdio: ['ignore', 'pipe', 'pipe'],
  })
  let out = ''
  proc.stdout.on('data', (d) => {
    out += d.toString()
  })
  proc.stderr.on('data', (d) => {
    out += d.toString()
  })

  await new Promise((r) => setTimeout(r, 3000))
  try {
    const health = await fetch('http://127.0.0.1:8799/health')
    const hj = await health.json()
    console.log('health', hj)
    if (!hj.ok) throw new Error('health failed')

    const page = await fetch('http://127.0.0.1:8799/')
    const html = await page.text()
    if (!html.includes('root')) throw new Error('SPA not served')

    const loginRes = await fetch('http://127.0.0.1:8799/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username: 'demo', password: 'demo123' }),
    })
    const login = await loginRes.json()
    if (!login.token) throw new Error('login failed')
    console.log('SMOKE TEST PASSED (server + exe present)')
  } catch (e) {
    console.error('SMOKE FAILED', e)
    console.error(out)
    process.exitCode = 1
  } finally {
    proc.kill()
  }
}

async function main() {
  if (!fs.existsSync(path.join(portableDir, 'app', 'server', 'index.mjs'))) {
    throw new Error('Portable server missing — run pnpm package first')
  }
  writeLauncherFiles()
  const iss = writeInno()
  runInno(iss)
  await smoke()
  console.log('Portable:', portableDir)
  const setup = path.join(releaseDir, '桂收芒果专用版_Setup_x64.exe')
  if (fs.existsSync(setup)) {
    console.log('Installer:', setup, fs.statSync(setup).size)
  }
  console.log('Main launcher: 桂收芒果.exe (with mango icon)')
}

main().catch((e) => {
  console.error(e)
  process.exit(1)
})
