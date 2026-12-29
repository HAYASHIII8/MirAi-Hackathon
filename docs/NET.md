# MirAi 本地联机后端

## 交接与差异

2026-12-29 Net 已通读 [GAME-HANDOFF-v06](../local-nexus/GAME-HANDOFF-v06.md) 六节 28 行。恢复或接力先读该文件及后续用户指令，再读 docs/ARCH.md、shared/index.ts、本页和本模块测试。全文 SHA256 与 ACK-Net 一致。旧 brief、STATUS 的活动助手和照片入口已废止。只在本机或可信局域网开发。未启动备用代理。

- 大厅和共同区允许混国。调查按国家与目标语同时分组，同国同语双人也分两房。三国可分 2+1+1，四个语言组合可用四间房。缺房型或译文时应停止开局，提示换兼容队伍。语言取个人选择，不能从国家推断。
- 固定内容按 ARCH 前两房为控制室、站台，档案室是交接示例的另一种布景。两章各一个教学谜题，短演示不代表正式长章。不能把别房内容预送给客户端。提示仅单播本人。
- 最新 shared 采用裸 PCM16 语音和实时帧，禁 RTC、附件、图片和二进制帧。浏览器负责主动开麦、拒权后文字降级与静音。网络层无采集权限。

- 已接入 shared v2 的多家园、三种模式、社交、纪念品和私人复盘。故事有四章十二谜，章长尚未实测。动态案件用本地规则和可复现的种子，未接外部模型。全程不使用私聊、语音或生活素材生成案件。

## 运行和两端连接

在项目根目录使用 Node 26 和 Lead 已配置的依赖。每个存档目录同一时间只启动一个服务器。开发时运行 `npm run dev`，浏览器打开 `http://127.0.0.1:5173/`，Vite 代理 `/ws` 和 `/health`。单独后端运行 `node server/index.ts`，默认监听 `127.0.0.1:8787`。不要同时占用相同端口。

两台设备在同一可信局域网时，使用 Lead 已构建的 dist。若缺少构建，集成人员在根目录执行 `npm run build`。在主机的 PowerShell 中将下例 IP 换成主机实际私网 IPv4 地址。静态站与 WebSocket 共用一个端口。

```powershell
$env:HOST = '192.168.1.20'
$env:PORT = '8787'
$env:MIRAI_DATA_DIR = "$PWD\server\.mirai"
node server/index.ts
```

1. 两端分别访问 `http://192.168.1.20:8787/health`，应得 `{"ok":true}`。再打开同地址的根页面。若第二台设备无法访问，检查无线客户端隔离、主机私网入站策略和监听地址。勿映射公网端口。
2. 各选独立角色。A 创建家园，B 通过六位码或 `/?code=ABCDEF` 的本地链接主动加入。两人准备后任意一人可出发。使用快演时调查候车厅、分房、各自查看物件、口述发现、两人投票汇合。输入 `2205` 或 `22:05`，回家摆放旧车票。接着可体验剧院题。
3. 普通局域网 HTTP 可能无法录音。需要真机麦克风时，在启动前同时设置 `MIRAI_CERT` 和 `MIRAI_KEY`，指向已有、两设备信任且包含主机 IP 的本地证书和私钥。用 HTTPS 打开，原生 WebSocket 自动走 WSS。密钥放在 dist 之外。无权限时保留打字。测试结束用 Ctrl+C，关闭本次 PowerShell 避免沿用环境变量。

## 消息与权限

每个 WS 文本帧发送一个 JSON 对象。字段定义见 [shared/index.ts](../shared/index.ts)。不接受自填发送者、房间、线索内容、存档、种子或奖励。

| 阶段 | 客户端事件 | 服务端行为 |
| --- | --- | --- |
| 登录 | hello {profile,token?} | welcome {id,token} 后单播 state {state}。重复 token 接管身份，旧连接关闭码 4001。重连使用原身份，不能用新画像更换房间。无效凭据返回 INVALID_TOKEN |
| 大厅 | move {x,y}、preferences {preferences}、match {size?}、cancelMatch | 坐标 0–100。公开水平、兴趣、意向均可省略，空对象撤销公开。随机组队默认 2 人，同人数池中挑选兼容且未互屏的队友，优先有更多相同公开偏好的候选人，同分随机，不自动加好友 |
| 社交 | social {to,action} | friend 双向确认，decline 撤回或拒绝，invite 给好友送码，block 解除好友并屏蔽，unblock 不恢复关系，report 本地仅记录对象和时间。social 私有 |
| 家园 | create、join {code}、switchHome {code}、leave | 创建者可单独等人，最多 4 人、3 国。切换传 null 回大厅或传自己的家园码。leave 明确退出并清除含本人的小队进度，续玩请用 switchHome。homes 只列本人所属家园 |
| 集合 | ready {ready}、start {mode?}、place {id,x,y} | hostId 为在场成员中入组最早者，prepared 为出发意向，不强制。出发取当前在家的在线成员。家具 sofa、table、plant、lamp、rug 和已获纪念品可重复调整坐标 |
| 调查 | split、inspect {id}、hint {level}、activate {step,button}、reunite | 每人仅获自己房间的 scene、位置及个人 inspected。hint 1–3 私发，故事按当步按钮索引联动。各自调查、故事激活、投票后全队进入 reunion |
| 解题 | answer {answer,ending?}、home | 答案为字符串，保留前导零。仅 reunion 判题，错答不推进。按纪念品 id 去重，记录首获时间、伙伴、目标语回忆。私人 review 依据本人用过的最高提示级别和对应谜题生成 |
| 交流 | chat {text,to?}、voice {audio}、mic {audio} | 文字最多 300 字符，to 只发给本人和当前频道指定成员。语音仅转发给同频道在线伙伴，不回显。不同家、不同小队、家中与局内、屏蔽双方均隔离，分房队友可以自由交流 |

- quick 默认，首题午夜列车，次题剧院。dynamic 开局锁定成员、规则和种子，按个人生成证据。story 按 step 0–11 解题，陈旧开关操作拒绝，章内下一题直接进入 split。每三题 solved 后 home，下一次 start story 续章。最后一题需 ending 为 garden 或 station，完成后 step 为 12。
- 家园码、模式和固定成员序列共同区分断点。部分成员离线或回大厅后，其余至少两人可发送 start 另开小队。原班成员回到同一家，重新以原模式 start 可恢复旧进度。家园共用陈设与首次取得的收藏。服务端已支持该切换，当前 Web 的出发按钮只在家园显示，局内另开小队需前端增设入口。
- 语音只接受单声道 16 kHz PCM16LE 规范 base64，voice 最多 320000 字节，mic 最多 8000 字节。服务器不缓存、写盘或重播音频。无 RTC、视频或文件通道。拒绝图片事件、附件字段、图片链接、数据 URI、典型图片文件头和二进制帧。裸 PCM 不能证明声音的真实来源，接收端只按样本播放，不解释为文件。
- 文本按频道和收件人内存保留最近 50 条，允许同一服务进程内离线留言，重启清空。默认存档 `server/.mirai/checkpoint.json` 临时写入再替换。保存角色、凭据摘要、社交关系、家园、小队、进度、复盘及奖励。受信任本机存档含案件内部信息，禁止公开。单独移动不触发磁盘写入。
- 心跳 15 秒，最多 64 条连接，帧上限 430000 字节。每连接每秒最多 120 帧、8 条文字、30 个麦克风帧，10 秒内最多 4 条语音。慢连接丢弃过期麦克风帧，严重积压断开。错误用 error {code,message} 单播。常见码有 INVALID_ITEM、INSPECT_FIRST、ACTIVATE_FIRST、STALE_STEP、WRONG_PHASE、WRONG_ANSWER、COUNTRY_LIMIT、INCOMPATIBLE_TEAM、IMAGE_FORBIDDEN 和 RATE_LIMIT。诊断日志不输出 token、消息、声音或答案。

## Net 验收检查点

```powershell
node node_modules/typescript/bin/tsc --noEmit
node --test "server/test/*.test.ts"
```

服务端测试用真实 WS 连接、随机端口和 server/test 下独立临时存档，结束自动清理。已用独立进程实测 `node server/index.ts`、随机端口、健康检查和首次握手。设置 `MIRAI_TEST_HOST` 为本机私网 IPv4 可重复网卡测试。当前已通过 12 项，另在本机私网地址复测双端两题、PCM、禁图、Origin、HTTP 静态资源、限流与登录。恶意超大帧测试会产生预期的 WS_ERR_UNSUPPORTED_MESSAGE_LENGTH 日志。测试覆盖同国同语、双向互学、2+2、2+1+1、四分区、三国上限、私聊、跨队隔离、断线与服务重启、联动、四章、结局、首获去重、屏蔽、好友和动态题恢复。两条本机连接与两台物理设备分开验收。尚未完成物理双设备、真实拾音、弱网听感和 30 分钟章长测试。

2026-12-29 复核 QA 本机日志，24 项通过，包括两个 Chromium 上下文、重复标签身份保护、拒权后打字、合成语音与麦克风、恢复角色及三人队和两人子队独立断点。该记录与 Net 测试部分重叠，不累加为独立用例数。后端另验证动态题用两个玩家看到的时间与延误计算答案，重启后仍可开箱。当前无新增依赖需求。
