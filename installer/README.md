# Windows 安装包

## 构建

```bash
pnpm install
pnpm package
```

产物：

- `release/AgriSage-Mango-portable/桂收芒果.exe` — **带芒果图标的 EXE 启动器**
- `release/AgriSage-Mango-portable/` — 便携版目录
- `release/桂收芒果专用版_Setup_x64.exe` — Inno 安装包（桌面/开始菜单快捷方式使用同一图标）

图标来源：仓库根目录 `icon.svg` → `pnpm build:icon` → `installer/app.ico`

## 依赖

- Node.js 20+（仅开发/打包机）
- [Inno Setup 6](https://jrsoftware.org/isinfo.php)（可选，用于 Setup.exe）

打包脚本会自动下载官方 Node.js win-x64 运行时到便携目录 `runtime/node.exe`，终端用户无需安装 Node。

## 启动

- 便携版：双击 **`桂收芒果.exe`**
- 安装版：开始菜单 / 桌面「桂收 · 芒果专用版」（同一 exe + 芒果图标）

默认打开 `http://127.0.0.1:8787`  
演示账号：`demo` / `demo123`  
数据目录：`%LOCALAPPDATA%\AgriSage-Mango`
