# MirAi 本地游戏架构 v2

优先顺序为用户最新指令、local-nexus/GAME-HANDOFF-v06.md 全文、产品介绍。游戏名未定。MirAi 为队名。只在本机运行，禁止远端 AI、云资源、上传、外部素材及私聊取材。

## 模块和启动

- Lead 维护根 npm workspaces、shared/index.ts（显式相对路径 .ts，纯 TS 可擦除语法）、根 vite.config.ts。根统一安装依赖。Node 26 原生运行 TS。
- Net 写 server/index.ts，Node http + ws，127.0.0.1:8787，支持 PORT、HOST、MIRAI_DATA_DIR，GET /health，WS /ws。权威状态，按人单播，存档在 .mirai/，禁止返回完整案件、答案、其他房间线索和私人记录。
- Web 写 web/index.html 和 React TSX，Vite 5173 同源代理 /ws 和 /health。用原生 WebSocket。自绘像素场景，浏览器每个 tab 用 sessionStorage 独立保存 token。仅用户主动勾选后，允许私人设备用 localStorage 保存角色凭证，通过 Web Locks 限制同身份同时使用。不得导入 content/ai/server。
- AI 写 content/index.ts 与 ai/index.ts，仅服务端引用。导出 getScene(chapter:number,phase:Phase,room:RoomId|null,target:Language):Scene，checkAnswer(chapter:number,answer:string):boolean，getReward(chapter:number):Souvenir；ai 导出 getHint(scene:Scene,profile:Profile,level:1|2|3):string。章节从 1 开始。
- QA 写 tests/*.test.ts，node --test，另做 Playwright 独立浏览器上下文双端实测。只用隔离存档。维护 QA 和 MONITORING。

## JSON 帧

所有类型经 shared/index.ts 导出。ClientMessage 用 type 判别，以下为字段名。hello {profile,token?}，create，join {code}，match，cancelMatch，leave，move {x,y}（0..100），start，split，inspect {id}，reunite，answer {answer}，home，place {id,x,y}，chat {text}，hint {level}，voice {audio}，mic {audio}。无参仅 type。ServerMessage 为 welcome {token,id}，state {state:GameState}，error {code,message}，hint {text}，voice 或 mic {from,audio}。每次变化发完整个人快照。
Profile = {name,country,target:'en'|'zh',avatar:number,cat:number}，country 两位大写，形象 0..3。Player = Profile & {id,x,y,online:boolean}。
GameState = {me:string,phase,players:Player[],code:string|null,matching:boolean,chapter:number,room:RoomId|null,scene:Scene|null,inspected:string[],ready:string[],messages:ChatMessage[],souvenirs:Souvenir[],placements:Placement[]}。ChatMessage = {from,text,at:number}，Placement = {id,x,y}，Souvenir = {id,name}。
Phase 依次 lobby → home → station → split → reunion → solved → home。RoomId 为 control/platform/archive/office。Scene = {title,task,items:SceneItem[]}，SceneItem = {id,label,text,x,y}。探索时所有任务、路牌、描述、证词和对白使用 target。分房仅见本房的场景和角色位置。文字和声音跨房限本队。自由交流，文字纯文本，禁图片、链接、二进制和附件。声音仅用单声道 16kHz 有符号 PCM16LE 的裸 base64，voice ≤10 秒，mic ≤250ms，限速且不落盘。麦克风需主动开启。

## 验收

邀请码或匹配组队，2–4 人，最多三国。按 country + target 分组，只有一组时平分两房。首组控制室、次组站台，更多组分配独立证据。任一成员 start、split。每人 inspect 自己的线索后点 reunite 投票，全部同意进 reunion。错答保留，2205 或 22:05 开箱得旧车票，home 全员回家后 place 装框，跨章保留。断线用 token 恢复。剧院、约束变化和分级私人教学均按 v2 接入。生活素材入口保持关闭。

## v06 增量契约 · shared/index.ts 为准

- 群聊按家、私聊按 to 单播。match 可指定 size，默认 2。ready {ready} 只改 prepared，不影响出发。hostId 仅展示。家具白名单见 FURNITURE。实时麦克风与语音均走 WS，不开 RTC。禁止转发原图、附件和自动采音。静音、退出、拒权打字和重连均要验证。
- 每个会话独立。GameState.homes 仅列本人的家。switchHome {code:null} 回大厅保留归属，传 code 仅可切至已加入的家；leave 明确退出成员关系。按家和收件人隔离消息、剧情、进度、纪念品。小队按本次成员存档，在线子集不能覆盖整组存档。独处可复习和装修。用邀请码邀请朋友，支持双向好友、退出、屏蔽与举报，导航覆盖消息、探索、冒险、我的。区分离线留言和语音，声音不落盘。
- 大厅与共同区可跨国。分房按国家和目标语交集，单组均分；四人可为 2+2、2+1+1 或四房。房名按剧本变化，第二房快演用站台。模板不足明确返回 INCOMPATIBLE_TEAM 并建议兼容队伍。地图、路牌、物品、任务、证词、NPC、录音与字幕一律目标语，缺翻译则拒绝并提示，不回退母语。调整难度不得改动事实、数值、信息量。菜单与私人解释独立，交流语言不限。
- start {mode?} 默认 quick，另有 dynamic 与 story。快演是两道独立教学题，首题 2205，剧院 1925。动态题用 content/dynamic.ts 开局固定种子和成员，校验唯一解、语言与每房依赖，失败退回已验样例。真实答案、种子和别房内容仅服务端可见。
- story 使用 content/campaign.ts 的 openStory。GameState.story.step 从 0 到 12。station 共探，split 仅返回本房 scene，调查并发 activate {step,button}（按钮索引从 0 开始），人人激活并投票后进 reunion。answer {answer,ending?} 保留前导零，最后一题需 garden 或 station。答对后章内自动转下一题 split，逢三题 solved → home。再次 start story 续章。buttons 在非分房为空。按家和小队保存，过期 step 拒绝。故事四章为午夜列车、不存在的站台、迟到十年的信、最后一班列车。30 分钟为章长目标，需实测，不将快演视为完整时长。
- 画像的国家、母语、熟练语言、目标语、水平、兴趣、目标、偏好和辅助强度独立。非公开字段保留本人端，后续根据主动选择匹配。猫可命名并跟随，离线规则私教从关键词到句型和解释，按弱项安排下一次任务。review 仅本人。不能默认扫描聊天、收集身份或把学习档案放进纪念物。共同素材需逐人授权、可撤回，初版关闭入口。经济社区、多类型及生成式模型留待后续。
- Web 采用自绘 2D 像素、PC 键盘与手机触控。QA 分别检查双上下文和真机实测，检查 WS 帧、构建产物、弱网、语音、联动机关与存档。功能是否已接入以 STATUS 和测试记录为准。

## 社交与回忆扩展

- preferences {preferences} 只发送主动选择公开的 skill、interest、intent 枚举，可按在线、目标语和这些字段筛选大厅。空对象即关闭，国籍不推算语言。姓名、语种、形象外的私人画像不上屏。
- social {to,action} 限可见对象或已有关系。friend 表示请求，对方反向 friend 才建立双向好友，decline 拒绝，block/unblock 屏蔽或解除，report 仅本地记录事件不采集聊天，invite 仅从自己家给好友发邀请码，接收者主动 join。GameState.social 单播本人。不得自动进组。共同冒险仍允许邀请码邀请。
- Souvenir.earnedAt 为首获 Unix 毫秒时间，partners 为当局伙伴名，memory 为目标语故事或选择，不包含聊天或个人学习记录。
