/**
 * 构建 Windows 便携目录 + 可选 Inno Setup 安装包
 * 用法: node scripts/package.mjs
 */
import { execSync, spawnSync } from 'node:child_process'
import fs from 'node:fs'
import https from 'node:https'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { createWriteStream } from 'node:fs'
import { pipeline } from 'node:stream/promises'
import { createRequire } from 'node:module'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const root = path.resolve(__dirname, '..')
const releaseDir = path.join(root, 'release')
const portableDir = path.join(releaseDir, 'AgriSage-Mango-portable')
const NODE_VERSION = process.env.NODE_PACKAGE_VERSION || '22.14.0'
const nodeZipName = `node-v${NODE_VERSION}-win-x64`
const nodeZipUrl = `https://nodejs.org/dist/v${NODE_VERSION}/${nodeZipName}.zip`
const cacheDir = path.join(root, '.cache')

function run(cmd, opts = {}) {
  console.log(`\n> ${cmd}`)
  execSync(cmd, { cwd: root, stdio: 'inherit', shell: true, ...opts })
}

function rimraf(p) {
  fs.rmSync(p, { recursive: true, force: true })
}

function mkdirp(p) {
  fs.mkdirSync(p, { recursive: true })
}

function copyDir(src, dest) {
  mkdirp(dest)
  for (const ent of fs.readdirSync(src, { withFileTypes: true })) {
    const s = path.join(src, ent.name)
    const d = path.join(dest, ent.name)
    if (ent.isDirectory()) copyDir(s, d)
    else fs.copyFileSync(s, d)
  }
}

function download(url, dest) {
  return new Promise((resolve, reject) => {
    const file = createWriteStream(dest)
    const go = (u) => {
      https
        .get(u, (res) => {
          if (res.statusCode && res.statusCode >= 300 && res.statusCode < 400 && res.headers.location) {
            res.resume()
            go(res.headers.location)
            return
          }
          if (res.statusCode !== 200) {
            reject(new Error(`download failed ${res.statusCode} ${u}`))
            return
          }
          pipeline(res, file).then(resolve).catch(reject)
        })
        .on('error', reject)
    }
    go(url)
  })
}

async function ensureNodeRuntime() {
  const runtimeDir = path.join(portableDir, 'runtime')
  const nodeExe = path.join(runtimeDir, 'node.exe')
  if (fs.existsSync(nodeExe)) {
    console.log('runtime/node.exe already present')
    return
  }

  mkdirp(cacheDir)
  const zipPath = path.join(cacheDir, `${nodeZipName}.zip`)
  if (!fs.existsSync(zipPath)) {
    console.log(`Downloading Node ${NODE_VERSION} ...`)
    await download(nodeZipUrl, zipPath)
  } else {
    console.log('Using cached Node zip')
  }

  const extractDir = path.join(cacheDir, nodeZipName)
  rimraf(extractDir)
  // PowerShell Expand-Archive
  execSync(
    `powershell -NoProfile -Command "Expand-Archive -LiteralPath '${zipPath.replace(/'/g, "''")}' -DestinationPath '${cacheDir.replace(/'/g, "''")}' -Force"`,
    { stdio: 'inherit' },
  )

  mkdirp(runtimeDir)
  const extractedNode = path.join(extractDir, 'node.exe')
  if (!fs.existsSync(extractedNode)) {
    throw new Error(`node.exe not found in ${extractDir}`)
  }
  fs.copyFileSync(extractedNode, nodeExe)
  // 可选：复制必要的 dll（现代 node 通常单 exe）
  console.log('Copied node.exe to runtime/')
}

function bundleServer() {
  const esbuild = createRequire(import.meta.url)('esbuild')
  const outfile = path.join(portableDir, 'app', 'server', 'index.mjs')
  mkdirp(path.dirname(outfile))
  console.log('Bundling server with esbuild...')
  esbuild.buildSync({
    entryPoints: [path.join(root, 'apps/server/src/index.ts')],
    bundle: true,
    platform: 'node',
    format: 'esm',
    target: 'node20',
    outfile,
    // node 内置
    packages: 'bundle',
    banner: {
      js: `import { createRequire as __cr } from 'module'; const require = __cr(import.meta.url);`,
    },
    external: [],
    // node:sqlite 等内置保留
    // esbuild 对 node: 协议默认 external
  })
  console.log('Server bundle:', outfile)
}

function writeLauncher() {
  const cmd = `@echo off
chcp 65001 >nul
setlocal
set "ROOT=%~dp0"
set "PORT=8787"
set "AGRI_SAGE_PACKAGED=1"
set "WEB_DIST=%ROOT%app\\web"
if not defined LOCALAPPDATA set "LOCALAPPDATA=%USERPROFILE%\\AppData\\Local"
set "AGRI_SAGE_DATA_DIR=%LOCALAPPDATA%\\AgriSage-Mango"
if not exist "%AGRI_SAGE_DATA_DIR%" mkdir "%AGRI_SAGE_DATA_DIR%"

set "NODE=%ROOT%runtime\\node.exe"
set "SERVER=%ROOT%app\\server\\index.mjs"
if not exist "%NODE%" (
  echo [错误] 未找到 runtime\\node.exe
  pause
  exit /b 1
)
if not exist "%SERVER%" (
  echo [错误] 未找到 app\\server\\index.mjs
  pause
  exit /b 1
)

REM 若端口已被占用，直接打开浏览器
powershell -NoProfile -Command "try { $c=New-Object Net.Sockets.TcpClient('127.0.0.1',%PORT%); $c.Close(); exit 0 } catch { exit 1 }"
if %ERRORLEVEL%==0 goto OPEN

start "AgriSage-Mango" /MIN "%NODE%" "%SERVER%"
REM 等待服务就绪
set /a n=0
:WAIT
set /a n+=1
powershell -NoProfile -Command "try { $r=Invoke-WebRequest -UseBasicParsing http://127.0.0.1:%PORT%/health -TimeoutSec 1; if($r.StatusCode -eq 200){exit 0}else{exit 1} } catch { exit 1 }"
if %ERRORLEVEL%==0 goto OPEN
if %n% GEQ 30 (
  echo [错误] 服务启动超时
  pause
  exit /b 1
)
timeout /t 1 /nobreak >nul
goto WAIT

:OPEN
start "" "http://127.0.0.1:%PORT%/"
endlocal
`
  fs.writeFileSync(path.join(portableDir, '启动桂收芒果.bat'), cmd, 'utf8')

  // 静默启动（无黑框）：用 VBS 调 bat
  const vbs = `Set sh = CreateObject("Wscript.Shell")
sh.CurrentDirectory = CreateObject("Scripting.FileSystemObject").GetParentFolderName(WScript.ScriptFullName)
sh.Run Chr(34) & sh.CurrentDirectory & "\\启动桂收芒果.bat" & Chr(34), 0, False
`
  fs.writeFileSync(path.join(portableDir, '桂收芒果.vbs'), vbs, 'utf8')

  const readme = `桂收 · 芒果专用版 便携版
====================

使用方法
1. 双击「桂收芒果.vbs」或「启动桂收芒果.bat」
2. 浏览器将打开 http://127.0.0.1:8787
3. 演示账号：demo / demo123

数据位置
%LOCALAPPDATA%\\AgriSage-Mango\\

说明
- 无需单独安装 Node.js / 数据库
- 关闭浏览器不会自动结束服务；可在任务管理器结束 node.exe
- 或再次启动时若端口已占用会直接打开页面
`
  fs.writeFileSync(path.join(portableDir, '使用说明.txt'), readme, 'utf8')
}

function writeInno() {
  const iss = `; 桂收 · 芒果专用版 Inno Setup
#define MyAppName "桂收芒果"
#define MyAppNameFull "桂收 · 芒果专用版"
#define MyAppVersion "0.1.0"
#define MyAppPublisher "AgriSage"
#define MyAppURL "https://github.com/anomalyco/opencode"
#define MyAppExeName "桂收芒果.vbs"

[Setup]
AppId={{A8F3C2E1-9B4D-4F6A-8E2C-1D0B7A5F3E9C}
AppName={#MyAppNameFull}
AppVersion={#MyAppVersion}
AppPublisher={#MyAppPublisher}
AppPublisherURL={#MyAppURL}
DefaultDirName={autopf}\\AgriSage-Mango
DefaultGroupName={#MyAppNameFull}
DisableProgramGroupPage=yes
OutputDir=..\\release
OutputBaseFilename=桂收芒果_Setup_x64
SetupIconFile=
Compression=lzma2
SolidCompression=yes
WizardStyle=modern
ArchitecturesAllowed=x64compatible
ArchitecturesInstallIn64BitMode=x64compatible
PrivilegesRequired=lowest
UninstallDisplayIcon={app}\\{#MyAppExeName}
CloseApplications=no

[Languages]
Name: "chinesesimplified"; MessagesFile: "compiler:Default.isl"

[Tasks]
Name: "desktopicon"; Description: "创建桌面快捷方式"; GroupDescription: "附加图标:"

[Files]
Source: "..\\release\\AgriSage-Mango-portable\\*"; DestDir: "{app}"; Flags: ignoreversion recursesubdirs createallsubdirs

[Icons]
Name: "{group}\\{#MyAppNameFull}"; Filename: "{app}\\{#MyAppExeName}"
Name: "{group}\\卸载 {#MyAppNameFull}"; Filename: "{uninstallexe}"
Name: "{autodesktop}\\{#MyAppNameFull}"; Filename: "{app}\\{#MyAppExeName}"; Tasks: desktopicon

[Run]
Filename: "{app}\\{#MyAppExeName}"; Description: "立即启动 {#MyAppNameFull}"; Flags: nowait postinstall skipifsilent

[UninstallDelete]
Type: filesandordirs; Name: "{localappdata}\\AgriSage-Mango\\tiles"
; 默认保留用户数据库，如需删除可取消下一行注释
; Type: filesandordirs; Name: "{localappdata}\\AgriSage-Mango"
`
  const issPath = path.join(root, 'installer', 'setup.iss')
  mkdirp(path.dirname(issPath))
  fs.writeFileSync(issPath, iss, 'utf8')
  console.log('Wrote', issPath)
  return issPath
}

function runInno(issPath) {
  const candidates = [
    process.env.ISCC,
    'C:\\\\Program Files (x86)\\\\Inno Setup 6\\\\ISCC.exe',
    'C:\\\\Program Files\\\\Inno Setup 6\\\\ISCC.exe',
  ].filter(Boolean)

  let iscc = null
  for (const c of candidates) {
    if (fs.existsSync(c)) {
      iscc = c
      break
    }
  }
  if (!iscc) {
    console.warn('ISCC.exe not found, skip installer build. Portable folder is ready.')
    return false
  }
  console.log('Running Inno Setup:', iscc)
  const r = spawnSync(iscc, [issPath], { stdio: 'inherit', shell: false })
  if (r.status !== 0) throw new Error('Inno Setup failed')
  return true
}

async function main() {
  console.log('=== AgriSage-Mango package ===')
  rimraf(portableDir)
  mkdirp(path.join(portableDir, 'app'))

  // 1) build web
  run('pnpm --filter @agri-sage/web build')
  const webDist = path.join(root, 'apps/web/dist')
  if (!fs.existsSync(path.join(webDist, 'index.html'))) {
    throw new Error('web dist missing')
  }
  copyDir(webDist, path.join(portableDir, 'app', 'web'))

  // 2) bundle server
  // ensure esbuild available
  try {
    createRequire(import.meta.url).resolve('esbuild')
  } catch {
    run('pnpm add -D -w esbuild')
  }
  bundleServer()

  // 3) node runtime
  await ensureNodeRuntime()

  // 4) launchers + inno + smoke
  writeLauncher()
  writeInno()
  const fin = spawnSync(process.execPath, [path.join(root, 'scripts/finish-package.mjs')], {
    stdio: 'inherit',
    cwd: root,
  })
  if (fin.status !== 0) process.exitCode = fin.status || 1

  console.log('\nPortable:', portableDir)
  if (fs.existsSync(path.join(releaseDir, '桂收芒果_Setup_x64.exe'))) {
    console.log('Installer: release/桂收芒果_Setup_x64.exe')
  }
}

main().catch((e) => {
  console.error(e)
  process.exit(1)
})
