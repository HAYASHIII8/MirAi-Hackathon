# 存档、旧版迁移与隔离恢复

**换电脑开发只需要仓库和依赖。** 在新机器上按[首页](../README.md)建虚构角色即可。不要把现有玩家档带给同事或代理。以下演练只用本机新建的假数据，不连接公网。联机身份和消息的边界见[联机手册](NET.md)。

## 哪些数据在哪里

| 数据 | Node 本机 | Worker 本地模拟或独立环境 |
| --- | --- | --- |
| 玩家与家园 | [Checkpoint](../server/checkpoint.ts) 在 `MIRAI_DATA_DIR` 下读写 `checkpoint.json`，未指定目录时默认 `server/.mirai` | [loadCheckpoint](../worker/cloud-checkpoint.mjs) 读取当前 Durable Object 的 SQLite 表 `game_records`，旧版可能只有键 `save` |
| 文字、私信、已发送的语音留言及回执 | [buildServer](../server/index.ts) 在同目录打开 `history.sqlite` | [GameRoom](../worker/game-room.mjs) 将同一套 [History](../server/history.ts) 接到对象的 SQL 存储。两端都使用 `chats`、`voiceExpiry` |
| 登录身份 | 两端服务器只需角色令牌摘要。浏览器 [useSession](../web/src/session.ts) 优先用当前标签页的 `sessionStorage`，不可用时退回内存 | 选择记住后，[identity.remember](../web/src/identity.ts) 可把角色凭据写到该站点的设备存储。换电脑、换端口或换浏览器不会自动取得原角色 |
| 连接内状态 | 在线连接、移动上下文、当前投票凭据、收听与开麦授权、实时音频不会随检查点恢复 | 同样需要新连接和新状态。已被接受的投票或判定记录可能仍在局内，不能据此复用旧凭据 |

[model.ts](../server/model.ts) 定义 `Member`、`Home`、`Run`。从成员的 `code` 找当前家园，再用 `home.current[成员 ID]` 找 `home.runs` 中正在玩的局。查暂停和重玩时还要看 `home.caseLog.pages`，它按同一组成员 ID 保存。`done` 包含单题练习，`main` 记录主线。名字、头像和练习语相同也不能代替原身份。

### 何时写盘

- Node 的 `Checkpoint.commit()` 把版本 1 的 `members`、`homes` 写到 `checkpoint.json.tmp`，刷新后再改名替换。Windows 遇到特定临时占用会有限重试。失败时保留原文件，不要把临时文件直接当成最新可用档。
- 一般游戏操作由 [Game.dispatch](../server/game.ts) 结束处提交，部分分支另行提交或直接返回。移动更新可以先在内存生效，最后一步坐标未必落盘。验证进度应选择已被服务端确认的调查、投票或收藏，不依赖刚走过的位置。
- 消息与检查点分别提交。Node 的文件替换和 SQLite 写入没有跨文件事务。Worker 也分别提交游戏记录和消息，不能用一边较新的记录去拼另一时刻的历史。
- `History` 启动时按原发送时间重算并收紧语音期限，读取时也检查期限。撤回、过期或挤出显示窗口后可以只剩去重记录。实时麦不入库。启动旧副本就可能清理过期语音，始终在副本验证。

## 本机演练　停服后从副本恢复

从源码根目录的**新终端**开始。先按首页安装依赖，运行 `npm run build`，再选下方一种终端。确认没有继承云端门禁、证书或其他测试项目的环境变量。这里固定监听本机回环，端口被占用时先选一个空闲端口，并在两次启动时保持一致。

**PowerShell**

```powershell
$lab = Join-Path ([IO.Path]::GetTempPath()) ('mirai-lab-' + [guid]::NewGuid().ToString('N'))
New-Item -ItemType Directory -Path $lab -ErrorAction Stop | Out-Null
$source = Join-Path $lab 'original'
$copy = Join-Path $lab 'restored'
$env:HOST = '127.0.0.1'
$env:PORT = '18876'
$env:MIRAI_DATA_DIR = $source
node server/index.ts
```

**macOS / Linux**

```sh
lab=$(mktemp -d) && export HOST=127.0.0.1 PORT=18876 MIRAI_DATA_DIR="$lab/original" &&
  node server/index.ts
```

1. 确认终端显示本次服务已监听。示例地址为 `http://127.0.0.1:18876/`。用两个独立的测试浏览器配置创建甲、乙，加入同一家园。发送一条无个人信息的测试文字，用教学快演或故事进入分房。查齐后只让甲投集合票，等乙也看到这一票。想测私聊隔离时可另建丙，确认甲乙私聊在丙端不可见。
2. 停止继续操作，等发送队列清空。保留原测试标签页，在**启动本次服务的终端**按 Ctrl+C，确认进程已退出、端口已释放。不要结束无关进程。若只看到 `.tmp`、两份主文件缺一份、服务仍在写入或目录来源不明确，停下核查。
3. 在同一个终端运行对应命令。完整复制这次假档目录，保留可能存在的 SQLite 辅助文件。复制到新的目标，绝不合并或覆盖旧副本。只对副本启动服务。

**PowerShell**

```powershell
& {
    $ErrorActionPreference = 'Stop'
    if (!(Test-Path -LiteralPath (Join-Path $source 'checkpoint.json') -PathType Leaf) -or
        !(Test-Path -LiteralPath (Join-Path $source 'history.sqlite') -PathType Leaf) -or
        (Test-Path -LiteralPath $copy)) { throw 'Check the test directories' }
    Copy-Item -LiteralPath $source -Destination $copy -Recurse
    $env:MIRAI_DATA_DIR = $copy
    node server/index.ts
}
```

**macOS / Linux**

```sh
test -n "$lab" && test -f "$lab/original/checkpoint.json" &&
  test -f "$lab/original/history.sqlite" && test ! -e "$lab/restored" &&
  cp -R "$lab/original" "$lab/restored" &&
  MIRAI_DATA_DIR="$lab/restored" node server/index.ts
```

4. 等两个原标签重连，或在原标签内刷新。使用相同的协议、主机名和端口，避免把 `localhost` 和 `127.0.0.1` 混用。检查原角色、队伍、章节、调查状态与甲已投的票。乙用新状态投票，双方应能汇合。回到原消息所属频道再核对文字，第三人仍看不到私聊。换频道时不能要求显示另一个频道的历史。
5. 在副本里多过一关或新增一条测试消息，再停服。用同一副本重启并核对变更。确认原目录内容没有被本次服务改写。完成后停掉该演练实例并关闭专用终端。保留验证记录时只记版本、汇总数和是否通过。

**常见误判。** 新目录缺文件时本机可能直接创建空库。看到首页和 `/health` 正常并不能证明恢复成功。先查数据目录、原浏览器身份和同一队伍。空档上不要反复创建角色“寻找”旧进度。原令牌遗失时，昵称或家园码无法恢复原身份。

## 旧档怎样被读取

1. [restore](../server/restore.ts) 由两种存储共用。检查 `Save.version === 1`、数组形状、家园成员数和成员引用。旧家园没有 `runs` 时会根据此前的章节、阶段、房间和已调查记录重建教学局、`current` 和奖励，再补齐 `prepared`。这些是入口检查，不能代替每个新增字段的校验。
2. [Game 构造函数](../server/game.ts) 调用 [caseLog.migrate](../server/caseLog.ts) 补选关记录，处理缺标记或印记的旧故事与邮局，调用 [recoverVotes](../server/adventure.ts) 修正不完整的集合状态，并补部分旧动态案件译文。缺少 `reviewLang` 的复盘不能拿当前练习语倒填。只有本人仍在队内、原语言标签匹配且正文在该语言已知模板中，`readableGuide` 相关判断才允许显示。
3. Worker 的 `loadCheckpoint` 先检查 `game_records`。表中无记录且无版本标记才读取旧键 `save`。首次成功 `commit` 在 `transactionSync` 内写入 `schema` 标记和增删改记录。已有标记时只读记录表，即使所有成员已删除也不会重新导入旧档。**保留的旧键不会跟随新写入更新。** 未知版本、表有数据却缺标记、未知记录类型或键和值里的身份不一致，都应停止恢复，保留原状排查。

Node 的文件夹和 Worker 的存储格式不同。不能把本机 JSON 丢进 Worker 目录当作迁移，也不要复制某个现用对象的存储到测试环境。验证 Worker 旧版迁移使用下文的临时模拟器和假档。

## 给存档新增字段

以新增可选的“已查看引导”布尔值为例，以下是设计步骤，仓库尚无这个示例字段。

1. 决定归属。单人跨设备进度可考虑 `Member`，家园共有状态放 `Home`，仅当前冒险有效的放 `Run`。若只控制此设备的展示，先看是否能复用客户端偏好，避免新增服务端记录。
2. 在 [model.ts](../server/model.ts) 声明可选字段。定义“缺失”与显式 `false` 的语义，写入和恢复时都校验类型。例如缺失可按未查看处理，但字符串 `"false"` 不能转成真值。新增权限或同意字段默认不授权。
3. 给新建、旧版恢复、重连和换席各留一条测试。修改 `Run` 时还要查暂停槽中的 `saved` 副本，不能只循环当前 `h.runs`。检查 [park / rotate](../server/caseLog.ts)、[Cases.enter / validate](../server/cases.ts) 和 [reseat](../server/adventure.ts) 在复制、继续、重玩和换人时应保留还是清除该字段。迁移执行两次结果应相同。
4. 更新客户端时只在 `Game.view` 中投影必要字段。显示给本人就不要加入公共成员摘要。影响协议时同步[消息定义与校验](NET.md)。若需要破坏兼容的版本变更，同时设计 `Save` 读取器、Node 和 Worker 写入器、记录表标记及回滚路径，不能只改一处版本号。
5. 用合成旧档执行“读旧版 → 提交 → 冷启动 → 再提交 → 再冷启动”，核对新旧字段、奖励、消息和收件范围。写入失败时停止继续写入，从未改动的原测试档再做一份副本。不要直接将新档交给旧程序尝试覆盖。

## 可重复的检查

```sh
node --test tests/worker-storage.test.mjs
node --test tests/network.mjs tests/v2.mjs server/test/story.test.ts
```

- [worker-storage.test.mjs](../tests/worker-storage.test.mjs) 使用内存 SQLite 验证导入、事务回滚、版本异常、命名空间隔离、语音到期和连接积压。
- [network.mjs](../tests/network.mjs)、[v2.mjs](../tests/v2.mjs) 和[联机故事测试](../server/test/story.test.ts) 使用本机测试身份检查重启、收藏、动态证据和故事进度。它们与手动的停服副本演练覆盖面不同。
- 已装浏览器、云端模拟工具并构建前端后，分开执行 `npm run test:worker`、`npm run test:playtest`。[模拟脚本](../tests/worker-local.mjs) 会生成临时身份和旧版假档，检查真实本地对象存储冷启动、旧轮票失效以及跨席凭据拒绝，不需要真实账户或公网存档。

## 提交和交接边界

不提交或传给队友的内容包括真实 `checkpoint.json`、临时文件、SQLite 库及日志、对象存储目录、浏览器配置与存储导出、登录凭据和令牌摘要、聊天和音频、原始抓包、证书、含账号信息的截图。用[忽略规则](../.gitignore)和[仓库检查](../tests/watch.mjs)辅助核对，但仍需人工检查变更。游戏源码含服务端规则，向能读源码的人无法保证谜底保密。复现问题只需给出代码版本、虚构角色组合、操作顺序、期望与实际结果。
