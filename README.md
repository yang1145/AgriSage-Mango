# 桂收 · 芒果专用版 / AgriSage-Mango

本地优先的芒果果园数字化管理台。

## 技术栈

- **前端**：React 18 + TypeScript + Vite + Ant Design 5 + TanStack Query + Zustand
- **后端**：Node.js + Hono + SQLite（开发中）
- **共享**：`packages/shared` 常量与类型
- **风格**：简洁圆角 · 芒果绿主色

## 目录

```
apps/web          # 前端（当前可运行）
apps/server       # 后端 API 骨架（预留）
packages/shared   # 共享类型/常量
PRD.md            # 产品需求
```

## 开发

```bash
pnpm install
pnpm dev:server   # http://127.0.0.1:8787
pnpm dev          # http://127.0.0.1:5173（/api 代理到后端）
pnpm --filter @agri-sage/server test:api
```

- 登录：`demo` / `demo123`
- 开发库：`apps/server/data/`；安装版：`%LOCALAPPDATA%\AgriSage-Mango`

## Windows 打包（便携版 + Inno Setup）

```bash
pnpm package          # 构建 web、打包 server、下载内嵌 Node、生成便携目录
pnpm package:finish   # 写启动器、编译 Inno、冒烟测试（package 中断后可续跑）
```

产物（`release/`，已 gitignore）：

| 产物 | 说明 |
|------|------|
| `AgriSage-Mango-portable/桂收芒果.exe` | **芒果图标 EXE 启动器** |
| `AgriSage-Mango-portable/` | 便携目录 |
| `桂收芒果专用版_Setup_x64.exe` | Inno 安装包（快捷方式用同一图标） |

详见 `installer/README.md`。

## 菜单（已全部落地，非占位）

- **果园总览**：总览(ECharts)、地块、树体、生产季/物候、农事、影像、图鉴
- **分析与辅助**：看板、风险规则、物候日历、农技建议、气象摘要
- **产销经营**：采后批次、客户渠道、订单回款、价格行情、经营报表
- **系统管理**：导入导出、离线瓦片登记、用户/组/权限、设置

计划文档：`docs/FEATURE_PLAN.md`、`docs/GAP_IMPLEMENTATION_PLAN.md`

## API 预留

| 模块 | 路径 |
|------|------|
| 认证 | `/api/auth/*` |
| 地块 | `/api/plots` |
| 树体 | `/api/trees` |
| 生产季 | `/api/seasons` |
| 物候 | `/api/phenology` |
| 农事 | `/api/farm-works` |
| 字典 | `/api/dictionary` |
| 导入导出/备份 | `/api/export/*` `/api/backup` |
