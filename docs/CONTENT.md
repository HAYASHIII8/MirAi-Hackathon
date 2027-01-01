# 编辑案件、五语文案与练习

从[仓库首页](../README.md)完成本机安装。改按钮、移动、动画请看[客户端指南](CLIENT.md)。下面的例子使用虚构便笺，和正式谜底无关。

## 先选对入口

| 想改什么 | 从哪里开始 | 联机时再看哪里 |
| --- | --- | --- |
| 四章故事的任务、基础证词与判题 | [story.ts](../content/story.ts) 的 `story`、[campaign.ts](../content/campaign.ts) 的 `openStory` | [witness.ts](../server/witness.ts) 的 `witness`、`sign`，以及 [adventure.ts](../server/adventure.ts) 的 `projection`、`solve` |
| 教学快演 | [chapters.ts](../content/chapters.ts)、[index.ts](../content/index.ts) 的 `getScene`、`checkAnswer` | [records.ts](../server/records.ts) 的 `personal` 和 [timetable.ts](../server/timetable.ts) 的 `slip` |
| 动态案件 | [dynamic.ts](../content/dynamic.ts) 的 `generateCase`、`validateCase`、`getLocalizedCase`、`validateAnswer` | 新生成、恢复旧局、多人重分证词时都应能还原同一组事实。种子和完整解留在服务端 |
| 选关标题、章间叙事、案外练习 | [caseWords.ts](../web/src/caseWords.ts)、[storyThread.ts](../web/src/storyThread.ts)、[packs.ts](../web/src/lessons/packs.ts) | 公开文案可以进浏览器。不要在这里导入故事题库、答案或他人线索 |

## 改一句话

菜单语 `menu` 决定控件，个人练习语 `profile.target` 决定案件内容。支持的键见 [LANGUAGES](../shared/index.ts)。普通话 `zh`、粤语 `yue`、英语 `en`、日语 `ja`、韩语 `ko` 各自维护。**不要用枚举顺序推测不同文案表的列顺序。**

例如给故事任务加一句公开指引。在 [story.ts](../content/story.ts) 的目标 `task` 位置使用 `t`，它是 [pair](../content/catalog.ts) 的别名。下面三行分别放入对应位置，字典行是对象成员。

```ts
// content/story.ts 的任务表达式
t('查看窗边的便笺。', 'Read the note by the window.')

// content/yue.ts 的 scenes
'查看窗边的便笺。': '睇吓窗邊張字條。',

// content/east.ts 的 east，先日语后韩语
'查看窗边的便笺。': ['窓辺のメモを読もう。', '창가에 있는 쪽지를 읽어 보세요.'],
```

- [yue](../content/yue.ts) 和 [message](../content/east.ts) 按中文原句查表，标点、空格也算。改中文先查旧键还有谁在用。第三个显式参数能覆盖粤语，日、韩仍需补齐。动态时间模板另有正则，改格式时一起核对。
- 如果改的是联机私证，在 [witness.ts](../server/witness.ts) 按 `中文|English|粵語` 写一行中的一个片段，并给中文片段补 `east`。选关文案 [caseWords](../web/src/caseWords.ts) 则按 `zh|en|yue|ja|ko` 排列。
- 普通控件走 [menu5](../shared/ui5.ts)，粤语查 [menus](../shared/menus.ts) 或调用处的覆盖值，日、韩查 [uiEast](../shared/uiEast.ts)。控制台出现 `missing-ui` 或页面出现缺译占位都要修。移动指引另用 [five](../web/src/motion/words.ts)，保留每种语言里的替换字段。

## 改一题故事

以第二章第三题为例。界面显示第 6 题，内部 `step = (章号 - 1) * 3 + (章内题号 - 1)`，因此定位 `story[1].puzzles[2]`、`rows[5]` 和 `story:5`。先确认要改的题号，避免改到下一题。

1. **先列事实与未知量。** 例如一张虚构便笺分别说明查询哪一排、从哪边数、跳过哪一格、最后读取哪个字段。先在纸上核对四条齐全时能得到唯一结果。去掉任一席掌握的全部事实，尝试构造两个不同且合理的结果。去掉一席仍能唯一求解时，重新拆分信息。五语逐项对齐人物、左右、否定、时间上下限和编号位数。
2. **同步两处证词。** `puzzle(task, first, second, code)` 供 `openStory` 生成基础场景。联机分房时 `personal` 会用 `witness` 重写两件物品。按顺序保留 `items[0]` 的 `note` 和 `items[1]` 的 `switch`，同步 `rows[step]` 的四条事实、`tags[step]` 标签、`kinds[step]` 对应的 `sets`。现行 `clueEdition` 为 2，改动含义时核对 `previous` 及存档兼容策略。
3. **区分机关与谜底。** 调查两件物品后，向 `to` 传达自己的标记和印记，按 `from` 给出的两项操作。三人以上这两人不同。由 `submitSwitch` 统一判定，失败重抽时不能沿用旧批次。服务端 [canRegroup](../server/adventure.ts) 要求全队已收齐并激活，才发放集合投票凭据。汇合后故事队员各自提交，`sign` 集齐并核对后再由 `openStory.solve` 推进。
4. **保留输入格式。** `code` 使用字符串，保留前导零。[协议](../server/protocol.ts) 会规范全角数字和冒号。特别核对 `step === 2` 的时间写法、`7` 的长度检查和 `11` 的结局一致性。改格式还要检查 [Guide](../web/src/motion/Guide.tsx) 的格式提示、[world](../web/src/world.tsx) 的输入和 [AnswerTurn](../web/src/AnswerTurn.tsx) 的队员状态。
5. **同步公开提示。** [hints.ts](../web/src/motion/hints.ts) 每题连续三条，索引为 `topic * 3 + level - 1`。依次说明看哪里、怎样比较、怎样自检。可提示“确认从哪边开始数”，不要写出该看哪一格的答案。[storyCue](../shared/coachCues.ts) 和 [coachEast](../shared/coachEast.ts) 管沟通句架，[getNextGuide](../ai/index.ts) 的 `practiceByStep` 管复盘方向。私教只能引用本人已经查过的内容，见 [game.ts](../server/game.ts) 的 `hint` 分支。

`witness` 按队伍席位分发，一行四条事实在下表从 1 开始编号。用两个、三个、四个独立身份各查一次，尤其注意第三席合并两条的情况。

| 人数 | 第一席 | 第二席 | 第三席 | 第四席 |
| --- | --- | --- | --- | --- |
| 2 | 1、3 | 2、4 | — | — |
| 3 | 1 | 2 | 3、4 | — |
| 4 | 1 | 2 | 3 | 4 |

## 加题前先处理存档与续玩

[caseList](../shared/cases.ts) 公开 20 个稳定编号。教学与动态各用 `1..2`，故事用 `0..11`，邮局用 `0..3`。单人试寄由 [CasePicker](../web/src/CasePicker.tsx) 另管。原编号关联旧队伍的进度，插入、调序或用新谜面覆盖旧题都可能让存档指向错误的题。

- [Cases.act / enter](../server/cases.ts) 校验当前提议、队伍与票，全员同意后才切换。`begin` 开始，`again` 重来，`continue` 和 `previous` 取可用的保存位置。新开的故事只有符合 `nextStory` 且非 `again` 时推进主线。跳题、重开按单题练习处理。
- [caseLog](../server/caseLog.ts) 在同一家内按同一组成员 ID 记账。`done` 包含练习完成，`main` 只计主线。`park` 保存进行中的局，清空待定投票、答案提交和机关选择，恢复时 `rotate` 更新访问标识、版本和已有印记批次。换人不应继承其他队的私有断点。更换练习语恢复旧故事时还要验证重新分配与回站逻辑。
- **增加第 13 题属于结构变更。** 当前每章恰好三题，每三题结算一次。先设计新旧存档映射和终章规则，再改题库、证词、关卡列表、`nextStory`、协议上限、章节奖励和终局判断。同步选关分组、进度分母、场景、提示主题编号及测试。当前提示主题 12、13 已给两个计时场景，14 给邮局。可用下列命令找依赖，再人工区分题号和普通尺寸数字。

```sh
git grep -nE 'step ?===? ?11|step ?< ?12|step ?% ?3|step ?/ ?3|length: ?12|nextStory|practiceByStep|caseList' -- content server shared ai web/src tests
```

## 叙事和自愿练习

- [storyThread](../web/src/storyThread.ts) 的每个 `passages[step]` 给出公开情境和一个可选问题。章末另填 `travelBook` 的 `focus` 与 `notes`。[TravelNote](../web/src/TravelNote.tsx) 用练习语显示，菜单语可展开对照，单题练习不显示主线题记。问题可呼应上题发生的事，避免依赖玩家发过消息或说过话。
- [案外练习](../web/src/lessons/Practice.tsx) 先做带提示的选择，再换场景和角色自由输入。按 [packs](../web/src/lessons/packs.ts) 修改 `scene`、`line`、`help`、`slots`、`transfer`。每个槽是候选项、从 0 开始的正确索引和提示。英语用首槽作为可点词库，词块不可重复使用。
- 普通话练量词，粤语练复述方位再追问，英语练澄清变更，日语区分持续和期限，韩语练方向助词和礼貌表达。改换场题时同步 [checkForm](../web/src/lessons/review.ts) 的对应语言规则。用正确表达、意思颠倒、否定改口、同义改写各试一次。`form` 只报告形式匹配，`review` 说明需复核的点，`other` 保留判断。退出可清空，练习不应向队友发消息或阻止通关。

## 提交前复验

在仓库根目录运行。浏览器准备见[客户端指南](CLIENT.md)。

```sh
npm run typecheck
node --test tests/story.test.ts tests/travel.test.ts ai/test/content.test.ts server/test/story.test.ts
npm run test:ui
```

[基础故事测试](../tests/story.test.ts) 和[联机故事测试](../server/test/story.test.ts) 使用不同入口，两套都要跑。[题记测试](../tests/travel.test.ts) 检查五语与章节数量，[内容测试](../ai/test/content.test.ts) 覆盖动态案件和语言投影。另用原队在题中切走、返回、重开、再次继续，确认主线进度、纪念品和待提交状态正确。自动检查不能证明五种语言表达的含义一致，改证词请另附逐语言人工核读结果和未测项。
