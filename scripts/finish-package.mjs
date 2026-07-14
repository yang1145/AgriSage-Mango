/**
 * 补全启动器 + Inno + 冒烟（package.mjs 中断后可单独跑）
 */
import { spawn, spawnSync } from 'node:child_process'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const root = path.resolve(__dirname, '..')
const portableDir = path.join(root, 'release', 'AgriSage-Mango-portable')
const releaseDir = path.join(root, 'release')

function writeLauncher() {
  const bat = [
    '@echo off',
    'chcp 65001 >nul',
    'setlocal',
    'set "ROOT=%~dp0"',
    'set "PORT=8787"',
    'set "AGRI_SAGE_PACKAGED=1"',
    'set "WEB_DIST=%ROOT%app\\web"',
    'if not defined LOCALAPPDATA set "LOCALAPPDATA=%USERPROFILE%\\AppData\\Local"',
    'set "AGRI_SAGE_DATA_DIR=%LOCALAPPDATA%\\AgriSage-Mango"',
    'if not exist "%AGRI_SAGE_DATA_DIR%" mkdir "%AGRI_SAGE_DATA_DIR%"',
    'set "NODE=%ROOT%runtime\\node.exe"',
    'set "SERVER=%ROOT%app\\server\\index.mjs"',
    'if not exist "%NODE%" (',
    '  echo [错误] 未找到 runtime\\node.exe',
    '  pause',
    '  exit /b 1',
    ')',
    'if not exist "%SERVER%" (',
    '  echo [错误] 未找到 app\\server\\index.mjs',
    '  pause',
    '  exit /b 1',
    ')',
    'powershell -NoProfile -Command "try { $c=New-Object Net.Sockets.TcpClient(\'127.0.0.1\',%PORT%); $c.Close(); exit 0 } catch { exit 1 }"',
    'if %ERRORLEVEL%==0 goto OPEN',
    'start "AgriSage-Mango" /MIN "%NODE%" "%SERVER%"',
    'set /a n=0',
    ':WAIT',
    'set /a n+=1',
    'powershell -NoProfile -Command "try { $r=Invoke-WebRequest -UseBasicParsing http://127.0.0.1:%PORT%/health -TimeoutSec 1; if($r.StatusCode -eq 200){exit 0}else{exit 1} } catch { exit 1 }"',
    'if %ERRORLEVEL%==0 goto OPEN',
    'if %n% GEQ 30 (',
    '  echo [错误] 服务启动超时',
    '  pause',
    '  exit /b 1',
    ')',
    'timeout /t 1 /nobreak >nul',
    'goto WAIT',
    ':OPEN',
    'start "" "http://127.0.0.1:%PORT%/"',
    'endlocal',
    '',
  ].join('\r\n')
  fs.writeFileSync(path.join(portableDir, '启动桂收芒果.bat'), bat, 'utf8')

  const vbs = [
    'Set sh = CreateObject("Wscript.Shell")',
    'sh.CurrentDirectory = CreateObject("Scripting.FileSystemObject").GetParentFolderName(WScript.ScriptFullName)',
    'sh.Run Chr(34) & sh.CurrentDirectory & "\\启动桂收芒果.bat" & Chr(34), 0, False',
    '',
  ].join('\r\n')
  fs.writeFileSync(path.join(portableDir, '桂收芒果.vbs'), vbs, 'utf8')

  fs.writeFileSync(
    path.join(portableDir, '使用说明.txt'),
    [
      '桂收 · 芒果专用版 便携版',
      '',
      '1. 双击「桂收芒果.vbs」或「启动桂收芒果.bat」',
      '2. 浏览器打开 http://127.0.0.1:8787',
      '3. 演示账号 demo / demo123',
      '4. 数据目录 %LOCALAPPDATA%\\AgriSage-Mango',
      '',
    ].join('\r\n'),
    'utf8',
  )
  console.log('Launchers written')
}

function writeInno() {
  const iss = `; 桂收 · 芒果专用版 Inno Setup
#define MyAppName "桂收芒果"
#define MyAppNameFull "桂收 · 芒果专用版"
#define MyAppVersion "0.1.0"
#define MyAppPublisher "AgriSage"
#define MyAppExeName "桂收芒果.vbs"

[Setup]
AppId={{A8F3C2E1-9B4D-4F6A-8E2C-1D0B7A5F3E9C}
AppName={#MyAppNameFull}
AppVersion={#MyAppVersion}
AppPublisher={#MyAppPublisher}
DefaultDirName={localappdata}\\Programs\\AgriSage-Mango
DefaultGroupName={#MyAppNameFull}
DisableProgramGroupPage=yes
OutputDir=..\\release
OutputBaseFilename=桂收芒果_Setup_x64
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
Name: "{group}\\{#MyAppNameFull}"; Filename: "{app}\\{#MyAppExeName}"
Name: "{group}\\Uninstall {#MyAppNameFull}"; Filename: "{uninstallexe}"
Name: "{autodesktop}\\{#MyAppNameFull}"; Filename: "{app}\\{#MyAppExeName}"; Tasks: desktopicon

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
  if (!fs.existsSync(nodeExe) || !fs.existsSync(serverJs) || !fs.existsSync(path.join(web, 'index.html'))) {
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
    console.log('index length', html.length, 'has root', html.includes('root'))
    if (!html.includes('root')) throw new Error('SPA not served')

    const loginRes = await fetch('http://127.0.0.1:8799/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username: 'demo', password: 'demo123' }),
    })
    const login = await loginRes.json()
    if (!login.token) throw new Error('login failed ' + JSON.stringify(login))
    console.log('SMOKE TEST PASSED')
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
    throw new Error('Run pnpm package first or ensure portable server bundle exists')
  }
  writeLauncher()
  const iss = writeInno()
  runInno(iss)
  await smoke()
  console.log('Portable:', portableDir)
  const setup = path.join(releaseDir, '桂收芒果_Setup_x64.exe')
  if (fs.existsSync(setup)) console.log('Installer:', setup, fs.statSync(setup).size)
}

main().catch((e) => {
  console.error(e)
  process.exit(1)
})
