# 接管试玩站、发布与恢复

[本机运行](SETUP.md) · [离线验证](QA.md) · [存储格式](CHECKPOINTS.md) · [异常回退](FALLBACK_PROTOCOL.md)

正常开发只需本机环境。本页后半部分供**获授权维护线上服务**的队友使用。请用自己的 Cloudflare 账号和原项目的受限权限，勿复制他人的登录目录。GitHub 仓库不提供控制台权限、线上存档和口令。进站口令与游戏里的家园码是两回事。

## 先确认目标

| 环境 | 入口与配置 | 作用 |
| --- | --- | --- |
| 固定五语站 [mirai-5l-play.pages.dev](https://mirai-5l-play.pages.dev/) | [五语 Worker](../wrangler.playtest.jsonc)、[五语 Pages](../cloudflare/playtest/wrangler.jsonc) | 当前试玩地址。Worker 和 Pages 项目名均为 `mirai-5l-play`，属于两种资源 |
| 旧站 | [默认 Worker](../wrangler.jsonc)、[旧 Pages](../cloudflare/pages/wrangler.jsonc) | `mirai-night-train` 和 `mirai-night-train-pages`。裸跑 `wrangler deploy` 会选到这里 |
| Node 托管方案 | [render.yaml](../render.yaml)、[cloud.mjs](../server/cloud.mjs) | 旧配置也叫 `mirai-night-train`，使用 `/healthz` 和 `/tmp/mirai`。临时目录不能承担持久备份 |
| 本机 | [run.mjs](../run.mjs) 或构建后 `npm start` | 默认只监听回环地址，开发代理的健康路径为 `/health` |

历史上 Cloudflare Worker Builds 曾关联 `main`。`render.yaml` 声明 `autoDeploy: true`。控制台的当前设置不随 Git 版本管理。推送前检查仓库集成、监听分支和实际构建命令。代码合入、Worker 发布、Pages 发布和玩家档迁移是四个不同操作，分别留记录。不要因为名称相似而覆盖旧站。

## 五语站需要保留的契约

1. [Pages 入口](../cloudflare/playtest/public/_worker.js)只接受固定 HTTPS 来源，转交 `WORKER` 服务绑定。Pages 发布目录只放这个代理。不要向 Pages 直传整个游戏或把源码目录当成静态资源。
2. [五语 Worker](../worker/playtest.mjs)在 `ASSETS` 之前处理访问。部署平台保管 Worker secret `MIRAI_ACCESS_PASSWORD`。维护现有站点时**保留原值**，不要把它写进变量文件、命令行、前端或提交记录。缺值会返回 503。成功登录签发约 24 小时的安全 Cookie。更换口令会影响已签发的会话。
3. `ASSETS` 指向本次构建的 `dist`，`run_worker_first` 必须为真。`workers_dev` 和预览地址保持关闭。`/ws` 须校验登录、同源和升级请求。版本响应头是排查线索，不能代替实际资源、协议和持久化测试。
4. [GameRoom](../worker/game-room.mjs)由五语 Worker 子类扩展。`ROOM` 绑定指向 `GameRoom`，对象名 `mirai-global`。保持脚本名、绑定、对象名、SQLite 迁移历史和已有命名空间。更换这些值可能让玩家进入空档。改 schema 先演练旧数据读取、首次写入、冷启动和回退。
5. 页面、`shared`、后端、语音授权和存档格式要成套评估。修改域名需要同时处理 Pages、Worker 的来源与 CSP、测试及绑定。登录限流是对象实例内的保护，不能代替平台流量管理。

## 换电脑先做本地演练

```sh
npm run setup
npm run setup:browser
npm run setup:cloud
npm run verify
npm run check:cloud
npm run check:repo
```

以上无需真实口令或云账号。工具版本见[独立工具清单](../cloudflare/tools/package.json)。本地模拟使用临时密钥和存储，发布演练以 `--dry-run` 结束。若只维护前端，到此即可。

## 已有五语站的发布步骤

1. 从干净提交开始，确认本次有发布权限和维护窗口。检查控制台的账号、两个项目、域名、生产分支、`WORKER`、`ROOM`、存储和 secret 名称。核对上一个健康的 Worker 版本、Pages 部署 ID 与可用恢复方式，记录目标提交和本次变化。涉及数据格式时先验证受控备份能在隔离环境恢复。
2. 用团队授权的登录方式连接正确的账号。需要浏览器登录时可在根目录运行 `npm --prefix cloudflare/tools exec -- wrangler login`。用 `npm --prefix cloudflare/tools exec -- wrangler whoami` 在本机核对账号。不要把输出原样发到公开讨论。
3. 运行 `npm --prefix cloudflare/tools run versions:play` 查看现有版本。确认无并行发布。检查[五语入口](../worker/playtest.mjs)中的发布标记和[握手测试](../tests/worker-local.mjs)一致，更新游戏版本时一并更新。确认目标 secret 已存在。若是全新环境需由负责人在平台安全设置，不能从仓库找回原值。
4. **下列命令会写线上 Worker**，仅在确认目标与演练结果后执行。它先构建，再用五语配置打包游戏资源及后端并保留现有变量。正常游戏更新无需重发 Pages。

```sh
npm --prefix cloudflare/tools run deploy:play
```

5. **仅当代理或绑定发生变化且已确认生产分支为 main** 才运行 `npm --prefix cloudflare/tools run deploy:proxy`。该命令会切到 `cloudflare/playtest`，读取那里的 Pages 配置并发布 `public`。核对平台实际的 `WORKER` 绑定，缺失会返回 503。
6. 用新浏览器会话检查首页显示口令门、匿名资源被拒、错误口令 401、正确口令跳转 303、授权静态资源可达、同源 WebSocket 101。用两名虚构玩家建家、发消息、分房、调查、刷新并回家。核对浏览器实际加载的资源和 Worker 版本、原角色的测试存档恢复。别将 Cookie、请求体或玩家内容写入日志。

## 异常处理

- **503**　先查 Pages 绑定和 Worker secret 是否存在。**403**　检查是否用了正确域名、来源和有效会话。**429**　暂停密集重试，检查限流。**登录成功但无联机**　检查 `/ws` 升级、来源和协议版本，确认 Pages 指向本次 Worker。
- **像新开了空档**　立即暂停继续写入，按账户、脚本名、对象绑定、对象名和存储迁移逐项查明原因。保留当前数据，不能用空档覆盖旧档。
- **回退**　先确认旧代码可读取新数据。能兼容时从平台选择之前记录的健康 Worker 版本。若也改了 Pages，单独恢复对应部署并核对服务绑定。已有新格式写入且旧代码不能读时，优先上兼容修复，必要时在受控维护窗口按已验证的备份恢复。禁止直接用旧 `save` 覆盖新数据。回退后重复门禁、双人通信和冷启动检查。

旧 Node 托管的入口另需可信主机和来源，见 `MIRAI_PUBLIC_HOST`、`MIRAI_PUBLIC_ORIGIN` 的实际读取逻辑。开发机不要设置 `MIRAI_TRUST_GATE`，不要暴露本机开发端口。
