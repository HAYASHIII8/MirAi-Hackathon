# 运行与发布边界

本机运行见 [首页](../README.md)。生产配置和本机测试分离。不要把整份项目、存档或开发工具目录作为静态资源提供。

## Cloudflare

保留根 wrangler.jsonc 中的原服务、ASSETS、ROOM、GameRoom 及迁移历史。cloudflare/pages/_worker.js 经 WORKER 服务绑定转发，包括 WebSocket。先校验访问配置、会话和来源，再访问游戏资源。部署环境通过受管秘密提供 MIRAI_ACCESS_PASSWORD。不要把它写入项目。登录表单只发往同源，失败次数按运行实例限制，不能替代边缘级流量控制。

GameRoom 使用独立的 SQLite Durable Object 存储。不得跨项目复用命名空间、混用站点数据或重放旧库。旧存档格式和冷启动要求见 [恢复](CHECKPOINTS.md)。迁移前必须完成可还原备份和隔离演练。

## Node 托管

保留 render.yaml 的健康检查、构建和启动入口。server/cloud.mjs 读取受信主机、来源及外部访问配置。本机开发服务不能作为公开门禁。持久化目录必须单独配置和备份。

## 变更前

仓库原部署记录写明 Cloudflare Worker Builds 曾关联 main，并在推送后构建部署。render.yaml 也为 main 设置了 autoDeploy。这里保留既有记录，未核验当前控制台。即使不重新发布 Pages，后端更新仍可能改变代理后的访问结果。预览分支也可能关联外部构建，切换分支不代表隔离了部署。

前后端必须同步更新。入口标记不能代替连接协商，应验证客户端收到 listenScope 并正确处理带编号的批准和拒绝。回退前核实存储版本、备份、读写方与连接状态，不能把旧 save 当作持续更新的备份。未经确认不要触发线上构建或数据迁移。
