# 一次调查怎样变成两个人的游戏进度

[从零启动](SETUP.md) · [修改入口](../CONTRIBUTING.md) · [消息协议](NET.md) · [持久化](CHECKPOINTS.md)

游戏有两种运行环境，使用同一套游戏规则。本机入口便于改动，固定试玩站在独立的云端存储读写。

```mermaid
flowchart TD
    UI["玩家浏览器 · main.tsx / session.ts"]
    UI -->|"本机 /ws"| V["Vite 开发代理"]
    V --> N["server/index.ts"]
    UI -->|"五语站 /ws"| P["Pages 代理"]
    P --> W["worker/playtest.mjs · GameRoom"]
    N --> G["server/protocol.ts · game.ts"]
    W --> G
    G --> C["content 案件 · ai 个人提示"]
    G --> S["按角色投影可见状态"]
    S --> UI
    G -->|"本机"| D["检查点文件与消息 SQLite"]
    G -->|"云端"| O["Durable Object SQLite"]
```

## 沿玩家动作读代码

1. [main.tsx](../web/src/main.tsx) 负责入场和主要视图，[session.ts](../web/src/session.ts) 管连接和重连。身份、家园成员、本次出发的队伍、当前调查室是不同的范围。不能用显示名代替角色 ID。
2. [world.tsx](../web/src/world.tsx) 让玩家走近目标。[路径](../shared/path.ts)提供可行区域、障碍和距离计算。动画像素只代表表现，点击目标、到达、按调查键是三个不同事件。客户端不能自行决定一条线索已收集。
3. [协议解析](../server/protocol.ts)和[游戏状态](../server/game.ts)接收操作。调查需要当前场次、有效步骤、合理路径和停稳位置。玩家各自只拿到自己的[证词和状态](../server/witness.ts)。一人有资格阅读也不能替另一人获得发现。
4. 交换证词后，服务器按当前题型验证收集和机关条件，再允许个人投票。故事汇合后每人都要验证，答错会进入新轮。[冒险流程](../server/adventure.ts)与[案件目录](../server/cases.ts)决定下一步。服务器结果驱动按钮、动画和进度，旧票不能跨到新轮。
5. [本机检查点](../server/checkpoint.ts)、[云端检查点](../worker/cloud-checkpoint.mjs)和[消息历史](../server/history.ts)各有职责。短暂的连接权限和实时音频不能随存档恢复。重新连接后先以服务器返回的角色和房间状态为准。

## 文件应放在哪

| 位置 | 负责什么 | 修改后怎样发现问题 |
| --- | --- | --- |
| `web/src`、`web/public` | 屏幕、绘图、按键和音频工作线程 | 浏览器双端、手机视口、转屏、输入法，以及[工作台](WEB.md) |
| `shared` | 可同时出现在客户端和服务端的协议、布局、语言 | 检查是否带入服务端题库、隐私和仅某种运行时支持的 API |
| `server`、`content`、`ai` | 状态、规则、事实、分发与个人提示 | 单元测试加两个独立角色，分别看谁能看到什么 |
| `worker`、`cloudflare` | 两套站点入口、边缘鉴权、存储和联机适配 | 用本机 workerd 验证，核对实际配置名和对象绑定 |
| `tests`、`scripts` | 本机检查、回归与维护辅助 | 使用临时数据，普通测试不依赖云账号 |
| `docs`、`research` | 设计证据、方案与离线原型 | 明确哪些已实现，保持文档链接和表格可用 |

[Vite 配置](../vite.config.ts)限制浏览器构建直接引入服务端、研究、文档和测试模块。开发服务器的 `fs.allow` 只向必要目录开放。不要把题库、调试导出或实验文件复制到 `web/public` 来绕过边界。公开仓库里的服务端源码能被读到，游戏内仍须保护个人线索与聊天。

## 改完后到哪里验证

先看[测试矩阵](QA.md)。改服务器契约时依次验证正确请求、拒绝请求、重复请求、重连和旧档。如果只是浏览器能点，直接发无权请求仍能改游戏，就还没完成。维护同一份游戏规则时，Node 和 Worker 的入口都要覆盖。
