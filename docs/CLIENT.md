# 修改客户端、交互和像素动画

先按[仓库首页](../README.md)启动本地开发环境。用两个独立浏览器配置或普通窗口加隐私窗口，分别创建测试角色并加入同一家园。保留一个窗口观察队友视角。题库和语言内容另见[案件编辑指南](CONTENT.md)。

## 先找到负责这块界面的文件

| 要改的位置 | 组件和状态 | 样式 |
| --- | --- | --- |
| 入口、菜单语、旅人资料 | [App](../web/src/main.tsx)、[Editor](../web/src/Editor.tsx) | [entryPass.css](../web/src/entryPass.css)、[editor.css](../web/src/editor.css) |
| 游戏、社交、我的 | [Hub 的 useNavigation 与 Dock](../web/src/Hub.tsx)、[World](../web/src/world.tsx) | [hub.css](../web/src/hub.css)、[style.css](../web/src/style.css) |
| 选关目录、详情和同意切换 | [CasePicker](../web/src/CasePicker.tsx)、[CaseVista](../web/src/CaseVista.tsx) | [casePicker.css](../web/src/casePicker.css) |
| 地图、靠近后交互、方向键和摇杆 | [Stage](../web/src/stage.tsx)、[useWalk](../web/src/walk.ts)、[AdventureControls](../web/src/adventureControls.tsx) | [walk.css](../web/src/walk.css)、[adventureControls.css](../web/src/adventureControls.css) |
| 当前目标、提示、线索和机关 | [Guide](../web/src/motion/Guide.tsx)、[fieldView](../web/src/motion/fieldView.tsx)、[Ribbon](../web/src/Ribbon.tsx) | [guide.css](../web/src/motion/guide.css)、[field.css](../web/src/motion/field.css)、[ribbon.css](../web/src/ribbon.css) |
| 消息和宠物私教 | [Chat](../web/src/chat.tsx)、[CoachScope](../web/src/Coach.tsx) | [chat.css](../web/src/chat.css)、[chatSidebar.css](../web/src/chatSidebar.css)、[coach.css](../web/src/coach.css) |

[useSession](../web/src/session.ts) 接收 [GameState](../shared/index.ts)，并通过 `send` 统一发送操作。适用的消息会带当前 `caseEpoch`。改界面时沿用这条路径，避免新开连接或在本地宣布闯关成功。加控件时优先用原生 `button` 和可读名称，保留原有 `data-testid`、`aria-pressed` 和键盘路径。纯操作按钮放在表单里时写明 `type="button"`。

## 示例一　让“调查”按钮更容易找到

假设要让已经走到记录旁的玩家更清楚地看到“按 E 调查”。桌面入口在 [World](../web/src/world.tsx)，触屏入口在 [AdventureControls](../web/src/adventureControls.tsx) 的 `primary`。只改外观时先看 [walk.css](../web/src/walk.css) 的 `.directions .near-action` 和 `.h1-action[data-target]`。保留桌面按钮至少 44 像素高、长文字可换行。共用的动作名和对象名由 [interaction](../web/src/interaction.ts) 提供。改后按以下顺序核对。

1. **定位。** 点 `motion-find` 只高亮、滚动到目标。`driver.guide` 不能发移动或调查消息。保留定位按钮的键盘焦点。
2. **接近。** 点击场景标牌时先阻止事件冒泡到地面，再调用 `inspect(item)`。这里的 `Driver.inspect` 只设置前往目标的路线。点地、方向键、WASD、摇杆都能改变行进方向。途中改点别处、按 Esc、失焦或打开选关时，不应触发原目标。
3. **主动调查。** 停稳且当前位置已同步后，`walk.ready` 提供当前对象。按 E 或点交互按钮才走 `driver.interact`。触屏主键在远处先走近，到达后需再次点击。重复交互已读物件应聚焦 `found-<id>`。不要在到达回调里发调查。
4. **看服务器结果。** [game.ts](../server/game.ts) 的 `inspect` 校验本次 `walk`、停稳状态和距离。普通对象客户端可交互距离为 12 个场景单位，值班员为 14，服务端各留 0.01 容差。新线索以 `g.inspected` 和返回的正文为准。只完成本人调查时，若全队尚未就绪，仍不应出现集合按钮。

移动标牌时区分物件锚点和角色脚底。[shared/path.ts](../shared/path.ts) 的 `anchor` 定位标牌，`approach` 为不同席位算落脚点，`floor`、`wire` 转换角色坐标，`route`、`clear` 处理绕障。**改 CSS 只会改变画面。** 要搬动物件，还需同步场景里的 `x/y`，并用四个席位检查靠近距离、标签遮挡和按键响应。改家园家具时核对 `obstacles`。

## 示例二　让挂灯随风摆动

先确认进入了哪个绘制分支。[Backdrop](../web/src/H1Backdrop.tsx) 画 360 × 210 的静态底图，[bindSceneMotion](../web/src/sceneMotion.ts) 保存底图。每次绘制先清除画布、恢复底图，再叠加当前帧。移动物件不要在底图留下第二份静态轮廓。

- **第一章、家园和通用场景。** [sceneKinetics.ts](../web/src/sceneKinetics.ts) 的 `sceneRig` 选择配置。`rig.hall.lamps` 的每一项为 `[固定点 x, 固定点 y, 吊绳长度]`。例如把已有的 `[46,12,24]` 改为 `[46,12,28]`，观察支点固定、灯罩摆幅和地面反光是否协调。灯串用 `spans`，依次是两端坐标、下垂量和灯数。`cableAt` 计算绳上挂点，`pendulum` 计算灯端，`suspension` 画出灯和反光。炉火在 [sceneMotion.ts](../web/src/sceneMotion.ts) 的 `fire`。
- **故事第二至四章。** [storySet](../web/src/storyScenery.ts) 命中后直接走 `paintStorySet` 和 `moveStorySet`。港湾、邮局、温室分别由 `harbour/tide`、`postal/sorting`、`conservatory/sunrise` 绘制。要调港湾大厅的灯，改 `tide` 内的 `lantern` 调用。改通用 `rig.hall` 不会覆盖这些场景。共用像素画笔见 [storyPixel](../web/src/storyPixel.ts)。
- **同一章的不同阶段。** 公共区 `stage` 的 0、1、2 对应到站、汇合、结算。分房按 `platform/control/archive/office` 选择，`stage` 固定为 0。当前 `SceneOptions` 没有题号字段。如果要按章内每一道题改变画面，从 `World` 经 `Backdrop` 和 `SceneOptions` 显式传递公开的题序，同时更新绘制依赖、静态底图和动效分支。留意结算时主线题号可能已推进。不要用私证或答案来挑背景。

**帧率和循环。** [clock.animate](../web/src/clock.ts) 统一提供时间、帧间隔和减少动态效果偏好。[main.tsx](../web/src/main.tsx) 用 `setSceneMotionClock` 接到场景。普通环境采样 24 帧，每帧 80 毫秒，周期 1.92 秒。灯串和章节动效的 `rigPhase` 为 48 帧，周期 3.84 秒。沿用订阅并在卸载时退订。新循环建议在普通模式下至少检查 8 个不同画面，裁切目标本身比较，排除人物和镜头移动。检查首尾衔接、切后台返回和系统减少动态效果设置。

## 人物、宠物和机关

- [motion.ts](../web/src/motion.ts) 的 `Body.step` 根据位移更新朝向和步态相位。`Travel.footprint` 记录路线，`follow` 处理宠物跟随、转向和避让，`sample` 接收远端位置。[walk.ts](../web/src/walk.ts) 的 `illustrator` 将速度、转向与滞后交给 [paintActor](../web/src/ActorSprite.tsx)。调脚步看 [actorMotion.ts](../web/src/actorMotion.ts) 的 `strideCells`、`stepAt`、`pawStep`，当前为八向、16 档步态。改后两端检查斜走、急停、折返、绕家具、停稳朝向及尾巴是否自然跟上。
- 新增造型时一起检查 [look.ts](../shared/look.ts) 的 `limits/preset/validLook`、[layers.tsx](../web/src/layers.tsx) 的色板和造型预览、编辑器选项及 `actorPixels` 的动态表现。保留旧索引含义。字体、旗帜和明信片来源见[素材说明](WEB.md)。
- [SwitchReceipt.accept](../web/src/switchReceipt.ts) 只在同一上下文中收到本人从未激活到已激活的状态时记录动效起点。[useSwitchPair](../web/src/SwitchPair.tsx) 同步地图和操作区，[switchFrame](../web/src/switchMotion.ts) 默认 800 毫秒，终帧为 16。重连已激活、仅转告或减少动态效果时应能直接读到最终状态。按下、待确认和错误重试都不能提前播放成功动画。[AfterSwitch](../web/src/AfterSwitch.tsx) 依据 `relayOnly`、`voteRound` 和本人投票状态提示下一步。

## 屏幕、焦点和消息边界

| 场景 | 改动时保留的行为 |
| --- | --- |
| 缩放和旋转 | [Stage](../web/src/stage.tsx) 根据设备像素比缩放并调用 [placeLabels](../web/src/stageLabels.ts)。横屏拖动地图后应抑制误点。冒险控件先判定 `pointer: coarse`，横屏条件为宽 500–1100、宽大于高且高不超过 540，其他宽小于 600 的粗指针设备走竖屏布局。只缩小鼠标窗口无法覆盖这一分支 |
| 触摸和软键盘 | [Key / Pad](../web/src/adventureControls.tsx) 保留触点捕获、取消、释放和兼容点击去重。聊天用 [useComposerViewport](../web/src/useComposerViewport.ts)，私练和邮局用 [useStepVisibility](../web/src/stepVisibility.ts)。转屏后检查按钮中心可点、焦点及选区保留，用户主动滚动后不应被拉回 |
| 快捷键和输入法 | [lang.ts](../web/src/lang.ts) 保护组合输入。保留 `isComposing`、键码 229、组合起止和表单提交保护。聊天、私教、表单、弹窗内输入 E 或方向键不能驱动角色。关闭选关详情要能返回原按钮 |
| 汇合答题 | `World` 按身份、频道、题目和 `answerRound` 等信息给 `AnswerField` 设置键。提交读取当前仍挂载的输入框，携带 `revision` 和 `answerRound`。不要在绘制后的 effect 中清空共享值，以免覆盖刚输入的第一位 |
| 群聊和私聊 | [Chat](../web/src/chat.tsx) 在首字记录收件范围和起草轮次。[DraftReview](../web/src/DraftReview.tsx) 拦截跨题、错答重试后的旧稿。没有旧轮标记时先确认编辑再手动发送，收件范围变化时禁止直接转发。区分未发送草稿与[已发送待确认的消息](../web/src/pending.ts) |
| 语音 | 私聊仅文字，群组收听和开麦分别控制。[useVoice](../web/src/voice-control.ts) 维护请求和许可，[GroupAudio](../web/src/GroupAudio.tsx) 在离开群聊视图时保留状态和停止入口。没有其他收听者时不能新开麦。返回前台不能自动重启采集 |
| 私教 | [CoachScope](../web/src/Coach.tsx) 按本人、练习语、场景、任务和阶段标识隔离提示。[coachMemory](../web/src/coachMemory.ts) 管关闭、标签页与设备记忆。改提示时只重置私教控件，不能连带重建聊天框或将个人输入发给队友 |

## 验证一次客户端改动

在仓库根目录、安装项目依赖后运行。若当前机器没有对应浏览器，先用项目安装的 Playwright 安装 Chromium。

```sh
npx playwright install chromium
npm run build
npm run test:ui
```

[tests/ui.mjs](../tests/ui.mjs) 默认启动两个独立 Chromium 上下文，检查选关入口、定位、主动调查、收齐后汇合、私教隔离和合成语音等。完整故事分支需显式打开。以下二选一。

```powershell
# PowerShell，在新的终端中运行
$env:QA_STORY = '1'
npm run test:ui
Remove-Item Env:QA_STORY
```

```sh
# macOS / Linux
QA_STORY=1 npm run test:ui
```

改消息或语音时再跑 `node --test tests/contract.test.ts tests/voice-session.test.mjs`。合并前按[验证说明](QA.md)运行 `npm run verify`。另外单列以下人工检查结果，自动测试没有覆盖所有设备和画面。

- [ ] 桌面与触屏各做一次“高亮 → 改选目标 → 走近 → E 或点击 → 只收到一条调查结果”。另一名玩家未收齐时不出现集合按钮。
- [ ] 首次汇合、同题错答归零、换题三个时刻，答案框一出现就输入两位数字。检查两位都保留、只提交一次，搭档只看到一票。测试不要人为延时跳过首帧。
- [ ] 用触屏模拟或真机按 390×844 → 844×390 → 390×844 → 320×640 连续切换两遍，保留中文、假名或韩文草稿和非空选区。确认候选不发送，换题后的旧稿不直发。
- [ ] 比较两个客户端的人宠移动、机关确认和所改场景的完整循环。分别记录浏览器、设备、分辨率、语言组合、已通过和未测项。模拟触控、合成麦克风与真机实测分开写。
