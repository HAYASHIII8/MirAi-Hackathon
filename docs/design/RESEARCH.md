# 为什么换了章节，玩家还像在同一站？

[设计手册](README.md) · [选题表](chapters.csv) · [语言任务与验证](LANGUAGES.md)

用三个问题评审相邻两关。**遮住章名，玩家凭什么认出新地方？第一步需要请谁做什么？完成后，哪件东西有了肉眼可见的变化？** 这三问分别检查地点、分工与结果。

## 先确认重复发生在哪一层

项目早期的环境动效 V2 预览中，候车、汇合、回程都保留了相似的横向站台。整理文档时重算了当次逐帧记录的平均值。每个阶段选四章背景，两两配成 6 对，按相同帧号比较 48 帧。每张图为 360 × 210 像素，逐位置检查 RGB 三个分量是否全部相同。

| 旧预览阶段 | 帧对数 | 同位置同色像素平均占比 |
| --- | ---: | ---: |
| 候车 | 288 | 98.86% |
| 汇合 | 288 | 98.86% |
| 回程 | 288 | 98.90% |
| 合计 | 864 | 98.87% |

这是**旧版公共区背景**的描述统计，剔除了角色、宠物与界面，未比较分房内景。没有重录当前客户端。静态背景占比大，一个足以改变玩法的开关可能只占几像素。这个数字既不能表示玩家厌倦率，也不能用作版本验收阈值。

当前[场景选择与绘制](../../web/src/storyScenery.ts)已给第二至第四章分别安排水岸、邮局、温室，并区分公共区阶段和调查室。仍值得验证的问题是，玩家能否从行动本身分辨章节。现有[故事机关](../../server/witness.ts)多次要求交换标记和印记，再汇合输入。即使换了背景与故事，这些动作的顺序仍然相似。

## 16 个对照样本

前两项引用项目早期的单机浏览器操作记录。其余案例核对了开发者说明、公开画面、帮助页或标明来源的第三方流程。攻略链接可能含剧透。**右列均是给 MirAi 的设计建议。** 外部作品的素材、关卡和录屏均不随文档分发。

### 信息差如何改变分工

| 作品与证据 | 可核对的操作 | 可试的改法 |
| --- | --- | --- |
| [Little Clue Room](https://goodgamedaily.com/play/little-clue-room) · 网页规则及单机轮看两席 | 三把锁各有两张私卡。两人都确认读完才能填数。项目试做时先看顺序，再定位窗格，最后辨方向。 | 保留全员收集条件。下一关让玩家移动物件完成操作，减少连续填数。 |
| [Flexbox Froggy](https://flexboxfroggy.com/) · 单人教学网页 | 操作记录覆盖前六关，从单轴对齐到组合两轴，再从第七关切回复习。 | 先让一人说明位置，再换起点，最后要求双方合并方向和距离。 |
| We Were Here Expeditions: The FriendShip · [作品页](https://totalmayhemgames.com/games/the-friendship)及[评测流程](https://adventuregamehotspot.com/review/596/we-were-here-expeditions-the-friendship) | 描述木偶姿势后交换角色，随后隔墙放置互相影响的板块，最后由观察者带路。 | 连续三题轮换描述、协商、引路。观察谁在做决定，避免一人一直照读。 |
| Operation: Tango · [开发者谈双视角](https://blog.playstation.com/2021/03/17/worldbuilding-for-asymmetrical-spy-co-op-in-operation-tango/)及[常见问题第 6 项](https://clever-plays.com/operation-tango/faq/) | 现场和远端看到不同世界。任一玩家已解锁的任务都可选。 | 允许同伴带路。将「可以一起进入」和「这队已经完成」分开记录。 |
| The Past Within · [开发日志](https://blog.rustylake.com/qa-with-rusty-lake-about-the-past-within-devlog-7/)及[重玩说明](https://store.steampowered.com/app/1515210/The_Past_Within/) | 盒内房间与盒外装置分给不同玩家，两章后可换视角、换解法重玩。 | 首次掌握地图的人，下次走到路面解释临时围挡。 |
| We Were Here Forever · [检查点恢复说明](https://support.totalmayhemgames.com/hc/en-us/articles/23312705862301-I-lost-my-progress-I-need-to-select-a-checkpoint-in-We-Were-Here-Forever) | 多数检查点设在解谜完成并进入下一房间后。主持人可重选检查点。[The FriendShip 的规则不同](https://support.totalmayhemgames.com/hc/en-us/articles/23286195951773-I-lost-my-progress-I-need-to-select-a-checkpoint-in-We-Were-Here-Expeditions)，前进后不能这样回选。 | 在继续按钮旁明示保存到了哪一步，切案前说明哪些提交需重做。 |

### 场景怎样改变路线与目标

| 作品与证据 | 可核对的操作 | 可试的改法 |
| --- | --- | --- |
| 双人成行 · [雪景球流程](https://www.gamepur.com/guides/it-takes-two-snowglobe-gameplay-tips-and-walkthrough-guide) | 一方先把桥段转正，另一方接手保持位置，腾出人去拉另一段。 | 让伙伴先固定闸门，自己再改道过桥。提供可见的就绪状态，允许打字协商。 |
| 元气骑士 · [8.9.0 数据中心介绍与动图](https://www.taptap.cn/moment/879435302945424584) | 虚拟空间消耗算力，现实空间破坏机柜，影响后续战斗。[6.5.0 的起始关卡选择](https://www.taptap.cn/moment/568388930290844199)是历史设计。 | 让调度间的操作改变河岸侧的通路。不能由历史起点选择推断可任意回档。 |
| 胡闹厨房 2 · [官方 D、W 两节与动图](https://www.team17.com/news/the-a-z-of-overcooked-2) | 热气球厨房发生事故，着陆后增加寿司订单，分工需要调整。[通关后有额外星级](https://www.team17.com/news/overcooked-2-new-game-available-now-for-all-platforms)。 | 场景突变保留已查证词，改派任务。重玩可增加可选挑战。 |
| 耀西的手工世界 · [任天堂 The Flip-Side](https://yoshiscraftedworld.nintendo.com/explore/) | 部分关卡可从背面反向走，目标换成找小狗。 | 重访时从出口带路，宠物提示遗漏地点，另给无声提示。 |
| 超级马力欧兄弟 惊奇 · [主创访谈](https://www.nintendo.com/en-gb/News/2023/October/Ask-the-Developer-Vol-11-Super-Mario-Bros-Wonder-Chapter-3-2461479.html)与[收集说明](https://www.nintendo.com/us/whatsnew/super-mario-bros-wonder-heres-a-few-tips-for-secret-seekers/) | 可在多个关卡之间选择。绿色勾号表示收集完整。 | 分开表示主线已过、当前存档和纪念物，给卡关者另一条能走的路。 |
| 死亡细胞 · [开发者谈关卡生成](https://www.gamedeveloper.com/design/building-the-level-design-of-a-procedurally-generated-metroidvania-a-hybrid-approach-)与[下水道路线](https://www.gamepressure.com/dead-cells/the-toxic-sewers/z29ebb) | 区域有不同的手工房间库与连接规则，取得藤蔓符文后重返旧区域能走新路。 | 给重访站台增加一条可选检修路，用已有车票解锁。 |

### 证据和语言怎样改变操作

| 作品与证据 | 可核对的操作 | 可试的改法 |
| --- | --- | --- |
| 巴别塔圣歌 · [水渠](https://intoindiegames.com/walkthroughs/chants-of-sennaar-walkthrough-part-1/)与[要塞](https://intoindiegames.com/walkthroughs/chants-of-sennaar-walkthrough-part-4-finding-the-disguise/)流程 | 先根据符号拨杆排水，后观察巡逻、寻找伪装。 | 让词意对应可见结果，方向讲对就能找到路，变更说清就能改对告示。 |
| 黄金偶像案 · [首案](https://gameluster.com/the-case-of-the-golden-idol-case-1-guide/)与[次案](https://gameluster.com/the-case-of-the-golden-idol-case-2-guide/)流程 | 从远岛推断地点，换案后通过污迹与口袋工具判断衣物用途。 | 保留观察手势，改变证据类型。让玩家试一次「描述痕迹」而非报颜色。 |
| 逃离方块：悖论 · [两章流程，查找 globe](https://www.walkthroughking.com/text/cubeescapeparadox.aspx) | 同一地球仪，第一章内部要组合器物，第二章变成阻挡昆虫。 | 复用候车牌时，第一次查通知，下一次亲手修正路线。 |
| Festival in Gefahr · [IJAB 多语线下活动](https://ijab.de/en/language-services/escape-game) | 音乐节突发状况，队伍合并不同语言的材料，决定是否继续活动。 | 允许改述、翻译和追问。多人决策可观察，语言学习增益另测。 |

## 现有四章的改造提案

以下是可独立试做的操作原型，保留原章名与故事线。若只做一次小实验，优先试第二章的「图上能走，现场封路」。

| 章节 | 第一个动作 | 对方怎样改变局面 | 结束画面 |
| --- | --- | --- | --- |
| 午夜列车 | 翻检行李，描述缝补位置 | 同伴按凭条拨动分拣挡板 | 邮包滑出，露出停用站台图 |
| 不存在的站台 | 调度员在高处读旧地图 | 同伴从岸边报告封路，两人改道开闸 | 水位下降，浮桥靠岸 |
| 未寄达的信 | 转动档案架查旧区名 | 同伴区分临时转交与永久迁址 | 架子滑开，露出新的投递轨道 |
| 最后一班列车 | 核对到达下限与延误通知 | 同伴更新接车安排，双方确认同一班车 | 车门打开，旧站墙上多了一张合照 |

测试时请玩家先指出目标，再描述需要同伴提供什么，最后指出自己的操作改变了哪里。辨不出地点，先改轮廓和动线。认得地点却只会等密码，先改操作。做对了仍反复点击，先改反馈。记录具体行为，别用背景像素差替代试玩。
