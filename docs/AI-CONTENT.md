# 猫咪与案件 · 本地接口

已逐行复读 local-nexus/GAME-HANDOFF-v06.md 全部 28 行六节，SHA256 为 F31323681E4352460690A7E085EACAE18F69D8596E58D550038DD8E2AA720D89，确认见 local-nexus/ACK-AI.md。交接优先于旧工作单和 PDF。

## 差异与接入

已同步 ARCH v2。Net 使用 content/campaign.ts 的 openStory(home, team, saved?)。team 严格取 {id,country,target}，按稳定成员顺序。save() 返回服务端私有 Checkpoint。仅 split 可下发 view(actor).scene 和 buttons。activate(actor, step, button) 校验个人图案，solve(actor, step, answer, ending?) 校验全员操作、末题结局及答案，成功前进一格。每三格回家，step 12 结束。view(actor).gifts 是已解锁的本地化名称列表。第二章桥头格号为 43。其余阶段不预发下题线索。

动态模式从 content/dynamic.ts 引用 generateCase({chapter,players,seed})，保存全案只在服务端，校验 validateCase(data)，分房给 getLocalizedCase(data, actor)，全员调查和投票后调用 validateAnswer(data, answer)。禁止把 data.input、evidence、seed、answerMinutes 放进玩家快照。剧情线索和猫均不依赖网络。

- 2205 是教学谜。现有联机接口继续保留两道独立快演谜（车站和剧院），与长线故事分开。每章约 30 分钟是设计目标，尚无实测时长。
- Net 从 content/index.ts 引用 getScene(chapter, phase, room, target)、checkAnswer(chapter, answer)、getReward(chapter, target)。奖励默认中文，个人快照要传目标语。第一题 2205 或 22:05，第二题 1925 或 19:25。固定四参数接口无法判断总房间数，额外两房提供时区和变更次数佐证。
- ai/index.ts 的 getHint(scene, profile, level) 接收服务端按本人会话取得的场景。只向本人发送 hint，原线索保持不变。Web 只消费 shared/index.ts 的 Scene、Souvenir 和 hint 帧，不打包本目录、全案、私教记录或答案。
- 使用本地确定性规则，零网络、零密钥。游戏只输出中英目标语。玩家交流语言自由，传输层由 Net 限制为文字和主动开启的 PCM16 语音，内容层不接收图片、附件、聊天或录音。

## 故事与存档

|章|三个合作任务|收藏|
|---|---|---|
|午夜列车的秘密|认行李标签、按序联动、四位时间锁|旧车票|
|不存在的站台|确定入口、地图引路、寻找站台|折叠地图|
|迟到十年的信|推算年份、澄清日期写法、排列证词|铜邮戳|
|最后一班列车|筛选车次、协调时段、选路线和结局|列车模型|

每题前两个房间各持一半信息，额外房间负责独立保险开关。每名玩家都有自己的图案匹配操作，漏一人不能过关。逐题保存 version、home、team、step、activated 和末题 ending。恢复时校验原家园、成员顺序、国家及目标语。服务端须从可信存档恢复，不接收客户端提供的存档或身份。每题答案使用字符串，保留日期题前导零。花园和车站结局保留在本队存档。纪念品只包含公共名称和描述。

## 动态案件和授权

content/session.ts 的 openCase 提供本地 Generator 替换接口。输入为两至四位成员，最多三国，同国同目标语分组，单组再均分。种子决定原定时刻和总延时，首房给原定时刻，其余每房各给一条独立追加时长。所有时长为正，当日内相加得到唯一时刻。validateCase 按输入重建并严格比对，拒绝改写、遗漏、额外字段或错误分房。无效提案退回同一输入生成的标准模板，无效输入直接拒绝。snapshot 仅供后端保存。adapt 可按已选兴趣和旧结局改变种子。

生活素材入口默认关闭。createDraft 仅支持虚构花园或校园主题，preview 后逐人 confirm，edit 清空确认，revoke 撤回，remove 删除。导出只含 theme、subjects、authorizedBy、consent、expiry（毫秒时间戳）。服务端负责确认相关人名单，撤销时须同时调用活动会话的 revoke，并更新持久副本。到期拒绝访问。没有聊天扫描、录音分析或真实身份采集。

## 私人教学

getCatHint 接收 scene、profile、level、可选 skill 和 tone。按关键词、句型、解释三档提示，技能水平只影响教学措辞，不改谜面。getNextGuide(target, highest, step?, focus?) 返回本人复盘和下一局任务。highest 是本题本人最高提示级别 0–3，step 传答对前的故事题号 0–11，快演和动态可省略。可显式指定方向、时间、描述、听力、提问、条件或协商。createNotebook 仅在内存按本人 ID 读写。nextPractice 用最近一次独立使用情况更新薄弱项。不要将记录、画像或辅助强度持久化到共享收藏。

ai/profile.ts 独立定义母语、熟练语言、水平、偏好等画像和跨家园猫咪配置，不按国家猜能力。content/catalog.ts 提供四人四猫像素预设、家具、相框和成员放置权限。多人画像匹配、宠物动作渲染、聊天取材、语音证词、跨家园学习持久化、地图和文化护照尚未在本模块做端到端验证。content/story.ts 的 future 是扩展目录。

## 本地验收

在项目根运行以下命令。

```powershell
node --test ai/test/content.test.ts tests/contract.test.ts tests/story.test.ts
node_modules/.bin/tsc.cmd --noEmit --target es2023 --module esnext --moduleResolution bundler --allowImportingTsExtensions --strict --skipLibCheck ai/test/content.test.ts tests/story.test.ts
```

覆盖两种目标语、四种猫、三档提示、多人房间隔离、72 种种子、篡改、授权撤销、逐题读档、两种结局和私人复盘。另以四名模拟成员直接调用 server/adventure.ts，验证三种模式的分房投影、解答、奖励和故事开关。该调用直接设置阶段，不验证 WS 路由、真实设备或实际游玩时长。
