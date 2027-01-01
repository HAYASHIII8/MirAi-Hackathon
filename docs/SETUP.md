# 换一台空白电脑，跑起同一个 MirAi

[回首页](../README.md) · [如何玩](PLAYTEST.md) · [修改导航](../CONTRIBUTING.md) · [排查与验收](QA.md)

## 1. 准备环境

- 安装 [Git](https://git-scm.com/downloads) 和 [Node.js](https://nodejs.org/en/download) 标准版，重新打开终端。仓库锁定的推荐版本是 `26.13.0`，用自带的 npm。`package.json` 声明下限 24.12，项目用 Node 直接执行 TypeScript 和内置 SQLite。追求复现时优先用推荐版。
- 不需要原开发者的目录、编辑器插件、聊天记录、Python、全局 TypeScript、单独的数据库或付费服务。先备一个可写的普通文件夹。首次安装需要访问 npm，浏览器测试另需下载对应的 Chromium。
- 运行和测试公开源码无需 GitHub 写权限。团队仓库推送和管理云站要使用自己获授权的账号。

```sh
git --version
node -v
npm -v
git clone https://github.com/HAYASHIII8/MirAi-Hackathon.git
cd MirAi-Hackathon
git status -sb
git log -1 --oneline
npm run setup
npm run dev
```

`setup` 依照根锁文件执行 `npm ci --include=dev --ignore-scripts`，重建当前目录的依赖，再执行 `doctor` 检查版本、SQLite、可写路径和端口。安装后平时只需 `npm run dev`。只下载了 GitHub ZIP 也可以解压后从带 `package.json`、`run.mjs` 的目录启动。要提交修改或执行 `check:repo`，请用 Git 克隆。

## 2. 确认两个角色确实能连在一起

1. 保留运行中的终端，打开 http://127.0.0.1:5173/ 。一次启动包含网页与联机后端。http://127.0.0.1:5173/health 应返回 `{"ok":true}`。
2. 普通窗口扮演甲，隐私窗口扮演乙。给两个角色不同的虚构昵称，分别进入大厅。两个同配置标签页可能共用身份，两个隐私窗口也可能共用同一隐私会话。
3. 甲创建家园，乙输入甲的六位家园码。双方看到彼此，选「教学快演」，双方准备后出发。到车站后走近路牌，按 E 或点交互键。看到各自调查结果后发一条群消息，让对方回复。详见[试玩手册](PLAYTEST.md)。
4. 修改场景时可在同一开发服务打开 http://127.0.0.1:5173/workshop.html 。这是开发工具，不连接房间。它可以切换场景、步态、朝向、宠物和机关帧。
5. 终端按 Ctrl+C 结束两个本地监听。想看构建版本，在根目录依次执行 `npm run build` 和 `npm start`，打开 http://127.0.0.1:8787/ 。`dist` 只含前端，仍需后端提供 `/ws` 和存档。不要直接双击 HTML 启动游戏。

也可以在停止开发服务后，运行 `npm run setup:browser` 和 `npm run test:dev`。检查会另起临时服务和两名合成角色，从真实入口进入车站后自动退出。

## 3. 本机数据和端口

默认 `run.mjs` 仅绑定 `127.0.0.1`。Vite 监听 `WEB_PORT`（默认 5173），代理 `/ws`、`/health` 和 `/local-speech` 到 `PORT`（默认 8787）。游戏前后端在同一进程。单独跑 `npm run web` 或 `npm run server` 适合分开调试。局域网和公网需要另外设计可信来源和访问控制，不要暴露开发服务器。

`MIRAI_DATA_DIR` 默认指向 `server/.mirai`。这里有存档、消息和角色相关数据，浏览器也保存身份。新电脑首次运行会生成独立空档。请勿用 Git 迁移真实存档或把整个运行目录发给他人。要复现问题，用独立假档，详见[备份与恢复](CHECKPOINTS.md)。

在**新终端**从根目录启动第二个测试环境，关掉终端即可丢弃这些环境变量。配置直接从进程环境读取。开发入口不需要 `.env` 文件。

**PowerShell**

```powershell
$env:WEB_PORT = '5174'
$env:PORT = '8788'
$env:MIRAI_DATA_DIR = 'server/.mirai/demo-b'
npm.cmd run dev
```

**macOS / Linux**

```sh
WEB_PORT=5174 PORT=8788 MIRAI_DATA_DIR=server/.mirai/demo-b npm run dev
```

用 http://127.0.0.1:5174/ 打开第二个实例。请确保每个实例使用独立的存档目录。`HOST`、`MIRAI_CERT` 与 `MIRAI_KEY` 由单独启动的 Node 后端处理。日常开发不要设置 `MIRAI_TRUST_GATE`。

## 常见问题

| 症状 | 先做什么 |
| --- | --- |
| PowerShell 拒绝执行 npm.ps1 | 用 `npm.cmd run setup`、`npm.cmd run dev` 等等，无需改系统策略 |
| 缺少模块、未知 .ts 后缀或找不到 node:sqlite | 检查 `node -v` 和实际路径，换标准版 Node，进仓库根目录重跑 `npm run setup` |
| npm 下载超时、代理或证书错误 | 检查 `npm config get registry` 和网络，用可访问的正规源，保留锁文件和证书校验 |
| 换系统后 Vite、Rollup 或 workerd 缺少本机二进制 | 在目标机器重新安装，保留可选依赖。不要从其他平台复制 node_modules |
| 端口占用、白屏、建家失败 | `npm run doctor`，检查两个端口、终端报错和 /health。切换端口时前后端和存档目录一起切换 |
| 只能看到旧页面 | `npm start` 使用上一次的 dist，重新构建，或用开发入口。确认两个窗口访问的是同一个地址 |
| 找不到 Chromium | 运行 `npm run setup:browser`。极简 Linux 可能还需操作系统浏览器依赖，按 Playwright 输出处理 |
| 找不到 Miniflare | 执行 `npm run setup:cloud`。仅做本地开发或美术无需安装 |
| 换电脑或刷新后看不到角色 | 核对服务地址、浏览器身份和是否勾选记住，保留原设备数据。家园码不能恢复原角色身份 |

维护者下一步看[第一次修改](../CONTRIBUTING.md)。如需验证交接完整性，访问[检查清单](QA.md)。
