# Windows 安装包

## 构建

```bash
pnpm install
pnpm package
```

产物：

- `release/AgriSage-Mango-portable/` — 便携版（可直接运行）
- `release/桂收芒果_Setup_x64.exe` — Inno Setup 安装包（本机已装 Inno Setup 6 时生成）

## 依赖

- Node.js 20+（仅开发/打包机）
- [Inno Setup 6](https://jrsoftware.org/isinfo.php)（可选，用于 Setup.exe）

打包脚本会自动下载官方 Node.js win-x64 运行时到便携目录 `runtime/node.exe`，终端用户无需安装 Node。

## 启动

- 便携版：双击 `桂收芒果.vbs` 或 `启动桂收芒果.bat`
- 安装版：开始菜单 / 桌面「桂收 · 芒果专用版」

默认打开 `http://127.0.0.1:8787`  
演示账号：`demo` / `demo123`  
数据目录：`%LOCALAPPDATA%\AgriSage-Mango`
