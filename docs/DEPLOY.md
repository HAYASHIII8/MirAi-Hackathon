# Render Free 部署说明（稳定公网试玩）

## 目标与地址

- 使用 Render **Free Web Service** 托管现有 Node/WebSocket 游戏，不依赖个人电脑持续开机。
- 稳定地址由 Render 提供，默认形如 `https://mirai-night-train.onrender.com`；后续代码更新部署后地址保持不变。
- 访问口令沿用现有试玩口令，只通过 Render 环境变量 `MIRAI_ACCESS_PASSWORD` 注入；不写入仓库、文档或前端。
- 保留：口令入口、六位房间码建房/加入、文字/语音/麦克风、分房隔离、断线重连、纪念品回家。

## 已添加的文件与改动

- `server/cloud.mjs`：云入口，绑定 `0.0.0.0:$PORT`；保留口令登录、Host/Origin/WS 校验；`/healthz` 仅用于平台健康检查；使用现有 `server/index.ts` 的同一套游戏逻辑。
- `server/index.ts`：仅新增 `MIRAI_TRUST_GATE=1` 门控；默认本地运行仍只允许回环/本地 Origin，不改变原有行为。
- `render.yaml`：Render Blueprint（Free、Node、自动部署、构建/启动命令、健康检查）。
- 本地 `live` 临时隧道脚本不属于仓库部署；Render 方案不依赖它。

## Render 创建/授权步骤（需要用户登录）

1. 登录 Render（可用 GitHub 登录），选择 **New → Blueprint**，连接仓库 `HAYASHIII8/MirAi-Hackathon`（分支 `main`）。
2. Render 读取 `render.yaml` 创建 Free Web Service `mirai-night-train`。
3. 在 Render 服务的 Environment 中设置 `MIRAI_ACCESS_PASSWORD` 为原试玩口令（Blueprint 中为 `sync: false`，不会随仓库提交）；`NODE_VERSION=24`、`MIRAI_DATA_DIR=/tmp/mirai` 已由 Blueprint 写入。
4. 首次部署完成后记录 Render 分配的稳定地址；之后向 `main` 推送代码会自动重新部署，地址不变。
5. 若服务名被占用，Render 会要求改服务名；对应地址随新服务名变化，但同一个服务之后更新不变。

## 构建/启动命令

- Build: `npm ci --ignore-scripts --offline=false --include=dev && npm run build`
  - 覆盖项目本地 `.npmrc` 的 `offline=true`，云端构建需从 npm 拉取锁文件依赖；本地开发仍可离线。
- Start: `node server/cloud.mjs`
- Health check: `/healthz`（仅返回 `{"ok":true}`，不返回房间或存档数据）。
- 入口口令页：`/`；登录成功后使用同源 `/ws`。

## Render Free 的重要限制（需知悉）

- **15 分钟空闲休眠**：Free 实例 15 分钟无入站流量会休眠（包括无 WebSocket 消息时），下次请求约 1 分钟冷启动；活跃进行中的 WebSocket 消息会保持活动。
- **临时磁盘**：Free 实例没有持久磁盘；重启、重部署或休眠后本地文件（`/tmp/mirai` 下的存档/房间恢复数据）会丢失。Render 文档明确 Free 服务不提供 persistent disk（https://render.com/docs/free）。
- 因此 Render Free 适合当前**试玩阶段**：代码更新自动部署、地址稳定、无需本机开机；若要求长期保留房间/存档跨重启，应升级到 Render 付费持久磁盘，或改用带卷的 Fly.io / 自有常驻 VM。当前代码与门控不需要改变即可切换。
- 免费实例每月包含 750 小时；休眠不计小时；具体配额以 Render 控制台为准。

## 本地验证命令（不依赖 Render）

```powershell
# 类型检查与本地回归
npm run typecheck
node --test tests/network.mjs
```

云入口本地冒烟（测试口令用临时环境变量，示例不要填入真实口令）：

```powershell
$env:PORT='43999'
$env:MIRAI_PUBLIC_HOST='127.0.0.1:43999'
$env:MIRAI_PUBLIC_ORIGIN='http://127.0.0.1:43999'
$env:MIRAI_ACCESS_PASSWORD='<local-test-password>'
$env:MIRAI_DATA_DIR='<temp-data-dir>'
node server/cloud.mjs
```

曾实际验证：口令错误 401、无 cookie WS 403、双人建房/六码加入/分房/语音麦克风/2205/回家挂票、B 断线 token 重连、重启云入口后 token 恢复身份与纪念品/摆放；本地 8787 服务与回环测试仍通过。

## 自动部署

- Render 的 GitHub 集成默认在 `main` 分支推送后自动部署（`render.yaml` 中 `autoDeploy: true`）；更新代码不会改变当前服务的稳定地址。
- 不要提交 `.env*`、`access`、`saves/`、`server/.mirai/` 或任何口令；`MIRAI_ACCESS_PASSWORD` 只在 Render 控制台设置。
- 当前工作区代码尚未提交/推送；部署前需用户授权推送仓库并登录 Render（或提供 Render API Key/Deploy Hook 用于后续部署）。不要将 API Key 写入仓库或文档。
