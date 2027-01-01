# 联机协议与排错

先按[仓库首页](../README.md)启动本机服务，用普通窗口和隐私窗口各建一个虚构角色。只连本机的测试家园。角色名可以相同，判断是否为两个人要看身份是否独立。查进度丢失或重启问题请看[存档恢复](CHECKPOINTS.md)，查按键与焦点请看[客户端指南](CLIENT.md)。

## 一条消息从哪里走

| 位置 | 先看什么 |
| --- | --- |
| 浏览器 | [useSession](../web/src/session.ts) 建立同源 `/ws` 连接。`send` 负责附加当前场次信息、控制队列，`ws.onmessage` 处理状态、增量和回执。收发类型在 [shared/index.ts](../shared/index.ts) 的 `ClientMessage`、`ServerMessage` |
| Node | [buildServer](../server/index.ts) 检查本地来源和升级路径，用 `ws` 接收文本帧。普通本机服务的 `/health` 仅表示 HTTP 进程可响应 |
| Worker | [常规入口](../worker/index.mjs) 和[试玩入口](../worker/playtest.mjs) 各自做门禁，共用 [GameRoom](../worker/game-room.mjs)。它用 `WebSocketPair`，一个对象内管理多家游戏。每个 Node 服务或 GameRoom 的连接上限为 64，和单个家园的四人上限分开计算 |
| 共用业务 | 两种入口都调用 [parse](../server/protocol.ts) → [Game.handle / dispatch](../server/game.ts) → 具体规则。有的消息只回发送者或发增量。发完整状态时，`publish` 面向一组选定的连接，`notify` 面向一人，两者都为每名接收者分别构造 `view`。新分支提前 `return` 时要单独确认是否需要持久化与通知 |

浏览器首帧发送 `hello`，带资料、恢复时使用的令牌及 `delta: true`。收到 `welcome` 后记住本标签身份，收到 `state` 才进入在线状态。浏览器跳过已替换连接的消息，用 `snapshotNo` 排除旧快照、位置 `serial` 排除迟到移动、`channel` 排除其他频道的 `timeline`。未启用增量的连接在移动、消息更新时走整份个人状态，改功能要验证这两条路径。

## 示例　给心跳响应增加一个诊断字段

**下面是修改示范，当前协议只返回 `pong` 类型。** 假设要在本机调试时区分对端是否启用了增量更新，可以从一条不涉及进度的消息练手。

1. 保持客户端现有的 `{"type":"ping"}` 不变。[parse](../server/protocol.ts) 的 `case 'ping'` 调用 `fields()`，旧服务会拒绝额外请求字段。
2. 在 [ServerMessage](../shared/index.ts) 把对应分支改成 `{type:'pong', delta?:boolean}`。在 [Game.dispatch](../server/game.ts) 现有 `ping` 分支只改回包，仍在身份校验之后，只回当前连接。

   ```ts
   if (msg.type === 'ping') return peer.send({type:'pong', delta:!!peer.delta})
   ```

3. 要在客户端显示时，在 `ws.onmessage` 的 `switch` 处理 `pong`。区分字段缺失、`false` 和 `true`，分别显示未知、完整状态、增量。无需写存档、触发全家广播或修改两套传输入口。旧客户端仍可按 `type` 识别。
4. 先为 [Node 传输测试](../server/test/transport.test.ts) 和 [Worker 本机测试](../tests/worker-local.mjs) 增加断言。分别让省略 `delta` 和启用 `delta` 的测试连接发心跳，验证仅本人收到对应结果，再给新客户端一条无字段旧响应。Worker 脚本已有 `barrier()` 可定位请求与响应，原断言只看类型。

改**请求**还要扩展 `ClientMessage`、`parse` 的允许字段及类型、长度和取值检查，并在服务端验证权限。先让服务兼容旧请求，再让客户端发新字段，或同步升级双方。旧解析器不会默默忽略新字段。若操作属于关卡，核对 [caseScoped](../shared/cases.ts)、`send` 和 `dispatch` 三处的场次检查。

## 遇到拒绝时先看当前状态

| 现象 | 检查点 |
| --- | --- |
| 到了物件边仍无法调查 | [移动控制](../web/src/walk.ts) 要先发送本次 `walk` 的停稳位置，再主动调查。服务端 `prepare` 会在场景或版本变化时更新 `walk`。检查目标、路径、距离和 `halt`。旧移动可能只触发重新同步 |
| 出发或换案失效 | `ready/start` 用当前计划 `plan`。选关操作用自己的 `cases.ticket` 和当前提议 ID。队伍、准备状态或进度变动可使提议失效，详见 [Cases.act](../server/cases.ts) |
| 集合按钮没出现 | [canRegroup](../server/adventure.ts) 需要分房阶段、至少两人且每人查齐本人线索。故事还要全员完成机关。看 `investigating`、`inspected`、`story.activated`，服务器给本席 `voteRound` 后才可 `reunite` |
| 机关重试或答题报 `STALE_STEP` | 机关核对 `step/revision` 与印记 `batch`。汇合答题另用本人 `answerRound` 和 `revision`。错答归零、重连、换席、换题后按新状态重新操作。禁止把旧答案、印记或旧票换上新凭据自动重发 |
| 同名、同号或断线 | [identity.claim](../web/src/identity.ts) 优先用浏览器锁防止同一身份重复打开。若新连接确实用原令牌接管，[Game.hello](../server/game.ts) 关闭旧连接，旧端收到 4001 后停止自动重连。普通断线从 0.5 秒开始退避，最多间隔 8 秒。不要为重连另建身份 |
| 搭档离开后想补位 | [Parties.reserve](../server/party.ts) 检测断开后保留席位 30 秒。同队仍在线时超时可摘除离线者，全队离线通常保留现场。家园满员且该人确已超时才由当前房主 `freeSeat`。补位用 `board`，允许到站、分房或仅剩一人的汇合。[reseat](../server/adventure.ts) 提升版本，重算分房，并让证词或传递关系改变的席位重查。保留 `relayOnly` 的转告入口 |

同一国别和练习语的人在 [partition](../server/model.ts) 中先归为一组，全员同组时再拆为两室。菜单语不参与。**调查室决定可见人物和移动范围，小队频道可以跨调查室交流。** 调试同名时看席位和本机测试中的相对身份，不用昵称作权限判断。

## 文字、语音和隐私

- **分发范围。** [Game.view / communicate](../server/game.ts) 按身份、家园、频道、屏蔽关系和收件人投影。[History](../server/history.ts) 保存消息写入时的收件范围。私聊只发双方文字，群聊核对收件人集合。新成员不应读到原收件范围之外的历史。未调查正文、个人提示和私有复盘分别检查本人权限。源码包含服务端规则，能读仓库的人可能推导答案，网络隔离只能限制游戏连接收到的内容。
- **发出与重试。** [Chat](../web/src/chat.tsx) 把未发草稿留在本地，跨轮先核对。确认发送后，`useSession` 冻结频道、消息主题和 `nonce`，待确认队列最多 16 条。原频道内重连可重试，频道变化取消该频道的待发消息。服务端按频道、发送者和 `nonce` 去重。刷新后[回执记录](../web/src/pending.ts) 只支持查询是否送达，不能还原正文。纯文字上限按 JS 字符串长度 300 计，链接、图片和附件由 [guard.ts](../server/guard.ts) 与协议层拒绝。
- **发语音留言。** 录制和确认发送分开。协议接受 16 kHz、16 位 PCM 的 Base64 文本，留言最多 10 秒。回放校验当前频道、原收件范围、屏蔽和期限，撤回校验作者。活动库按原发送时间最多保留 24 小时，还可能更早被撤回或挤出频道最近 50 条记录。撤回不能追回已播放内容。
- **实时语音。** 只在群组使用。[useVoice](../web/src/voice-control.ts) 和 [Live.resolve](../server/live.ts) 分别管理接收与发送。先各自点收听，用 `hearing.listenScope` 和递增的正整数 `request`，收到匹配的 `listenRequest` 与 `ticket` 后播放。开麦前确认听众，使用 `hearing.scope` 和新编号请求 `openMic`。当前操作收到匹配 `armed` 才开始采集，实时帧附 `grant` 与该编号，每帧最多 0.25 秒，不写消息历史。`closeMic` 带原范围和编号。听众、连接或票据变化可使旧许可失效，迟到批准不得自动恢复开麦。失焦、断线、切频道后检查采集已停。
- **兼容。** 无编号旧语音请求仍受原完整范围校验。旧帧不能使用新授权。新版遇缺少 `listenScope` 的旧端保留打字。业务拒绝用 `voiceCommand` 和 `request` 对应具体操作，不能把一般解析或限流错误当成授权结果。

## 本机验证和问题记录

在仓库根目录安装好依赖后运行。Worker 两个入口都用本地模拟器，需要先完成项目的浏览器与云端测试工具安装。

```sh
node --test server/test/transport.test.ts server/test/groups.test.ts tests/network.mjs tests/voice-session.test.mjs
npm run build
npm run test:worker
npm run test:playtest
```

[传输层](../server/flow.ts) 的 `probe/read` 只表示客户端读到了数据。增量连接累计未确认达到 48,000 字节时发探针，积压超过 128,000 字节时可丢弃实时麦帧，加入当前帧会超过 1,000,000 字节时关闭慢连接。遇到卡顿，先区分 `RATE_LIMIT`、探针未回、浏览器未解锁播放和真正掉线。Node 按字节限制单帧，Worker 入口按字符串长度检查，保持两边的帧大小、分类预算和错误处理一致。

问题报告只记版本、引擎、人数、阶段、消息类型、计数、相对时间和错误码。用甲乙丙代替身份。不要贴原始 WebSocket 帧、访问凭据、家园码、私聊、线索、音频或完整网络录制。合成媒体测试不能替代真机听感验证。
