# Cloudflare 稳定部署（无需银行卡）

## 稳定入口

- 长期试玩地址：**https://mirai-night-train-pages.pages.dev/**
- 访问口令沿用原试玩口令；口令只存在 Cloudflare Worker secret `MIRAI_ACCESS_PASSWORD`，不写入仓库、文档或前端。
- 保留功能：口令入口、六位房间码建房/加入、大厅/家园、分房隔离、文字/语音/麦克风、断线重连、纪念品回家、多章存档（Durable Object SQLite 持久化）。

## 架构

- **Worker `mirai-night-train`**（`worker/index.mjs`、`worker/game-room.mjs`、`worker/cloud-checkpoint.mjs`、`wrangler.jsonc`）：
  - 静态构建资源 `dist/` 通过 Workers Assets 提供；
  - 口令登录与 `/ws` 鉴权；`/healthz` 供平台健康检查；
  - `/ws` 转发到单一 Durable Object `GameRoom`，复用现有 `server/game.ts` 等全部游戏逻辑；`CloudCheckpoint` 将存档写入 DO SQLite storage。
- **Pages `mirai-night-train-pages`**（`cloudflare/pages/_worker.js`）：
  - 通过 service binding `WORKER` 把 `pages.dev` 请求（含 WebSocket）转发到 Worker；
  - 使用 `pages.dev` 域名是因为 `workers.dev` 在部分网络（含当前本地网络）TLS 被阻断；`workers.dev` 仅作内部部署地址。
- 兼容性：`server/guard.ts` 去掉 `node:net` 依赖；`server/game.ts` 支持注入外部存储；`server/index.ts` 仅增加受信云网关门控；本地 `npm start`、`npm run verify` 行为不变。

## 部署与自动部署

- 首次手动部署（已执行）：
  ```powershell
  npm run build
  npx wrangler deploy
  ```
- Cloudflare 控制台已将 Worker `mirai-night-train` 的 Builds 连接到 GitHub `HAYASHIII8/MirAi-Hackathon`、分支 `main`：
  - Build command：`npm ci --include=dev && npm run build`
  - Deploy command：`npx wrangler deploy`
  - 之后 push 到 `main` 自动构建部署；`pages.dev` 地址固定不变。
- Pages 代理为静态转发，仅在转发代码变动时需要重新发布：
  ```powershell
  npx wrangler pages deploy . --project-name mirai-night-train-pages --branch main --cwd cloudflare/pages
  ```
  Pages 项目的 Production branch 为 `main`；service binding `WORKER` → `mirai-night-train`。
- 口令 secret 更新：
  ```powershell
  wrangler secret put MIRAI_ACCESS_PASSWORD
  ```

## 已验证

- 外部访问 `https://mirai-night-train-pages.pages.dev/` 与 `/healthz` 均 HTTP 200；
- 公网双人完整流程（建房/六码/聊天/分房/语音麦克风/断线 token 重连/2205/回家挂票）通过；
- 重新部署 Worker 后原 token 恢复身份、`home`、纪念品与摆放、重启后聊天通过（DO SQLite 持久化）；
- 本地 `npm run typecheck`、`node --test tests/network.mjs` 通过；`wrangler dev` 本地 Worker+DO 流程与重启恢复通过。
- 临时 Serveo 隧道仅作备用；长期使用以上 `pages.dev` 地址。
