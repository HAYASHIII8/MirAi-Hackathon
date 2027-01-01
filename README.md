# MirAi · 五语合作解谜

**两到四个人拼起同一个故事。** 在《不存在的站台》，你能查到辨认站台的方法，队友手里有你看不到的现场信息。走到物件旁调查，用正在学的语言问清细节，确认彼此的发现，再决定往哪里走。全程可以只打字。

[新电脑从零开始](docs/SETUP.md) · [第一次试玩](docs/PLAYTEST.md) · [我要改一个功能](CONTRIBUTING.md) · [交给 Agent](AGENTS.md) · [当前进度](docs/STATUS.md)

![四章实际渲染的站台、海桥、信件大厅和玻璃花园](docs/media/chapters.png)

当前可玩版本为 **Motion R2.1**。包含四章十二谜、四道可选章后练习、教学快演、动态案件、单人预演、潮汐邮局、家园和收藏。菜单和练习语可分别选择普通话、粤语、英语、日语或韩语。选关可以查看进度、续玩及单独重玩。

## 先运行一次

准备 Git 和标准版 Node.js，建议 **26.13.0**，含 npm。新电脑在终端逐行执行。

```sh
git clone https://github.com/HAYASHIII8/MirAi-Hackathon.git
cd MirAi-Hackathon
npm run setup
npm run dev
```

打开 **[本机游戏](http://127.0.0.1:5173/)**。本地开发无需云账号、访问口令、外部数据库或 AI 密钥。首次安装要联网。先点「一个人先试试」，或用普通窗口和隐私窗口分别建角色，一边创建家园、另一边填六位码。选教学快演，双方准备，再出发。点击物件只会走近，**停稳后按 E 或点交互键**。终端按 Ctrl+C 停止。

[固定公网试玩站](https://mirai-5l-play.pages.dev/) 使用团队私下发放的进站口令，有独立云存档。家园码只在同一服务内有效。公开仓库不含口令、登录凭据或玩家存档。

## 从你的工作开始

| 想做的事 | 先看这里 | 第一次验证 |
| --- | --- | --- |
| 策划剧情、改谜题、写五种语言的提示 | [案件编辑](docs/CONTENT.md) · [设计目标](docs/design/README.md) | 对照两个视角，再跑 `npm run test:story` |
| 改界面、人物、宠物、场景、动画 | [前端地图](docs/CLIENT.md) · [素材和许可](docs/WEB.md) | 开发时打开 [美术工作台](http://127.0.0.1:5173/workshop.html) |
| 改社交、移动、机关、投票、语音 | [架构](docs/ARCH.md) · [联机契约](docs/NET.md) | `npm run verify`，检查两个角色的可见范围 |
| 改存档、续关、历史消息或云端 | [存档](docs/CHECKPOINTS.md) · [部署与回退](docs/DEPLOY.md) | 用临时档和 `npm run check:cloud` 验证 |
| 带人试玩、找问题、做展示 | [操作和验收](docs/PLAYTEST.md) · [研究资料与原型](research/README.md) | 记录操作、预期、实际和视口，使用虚构身份 |
| 查版本、已知限制和下一阶段 | [项目状态](docs/STATUS.md) · [验证清单](docs/QA.md) | 区分实装、原型和仍需真人验证的假设 |

## 交接前验证

第一次做自动化测试要另装 Chromium。以下命令在仓库根目录执行。

```sh
npm run setup:browser
npm run verify
npm run check:repo
```

`verify` 包含类型、构建、规则和浏览器双人测试。完整四章再跑 `npm run test:story`。云端工具按需安装，见[验证清单](docs/QA.md)。本机启动、构建和测试不会发布网站。

## 仓库怎么分

- `web/` 是玩家看到的画面。`shared/` 放前后端共同理解的事件、语言和行走规则。
- `server/` 作最终判定，`content/` 管案件，`ai/` 只根据允许的情境提供帮助。
- `worker/` 和 `cloudflare/` 管云端入口、联机与持久化。线上五语站有专用配置，根目录默认配置指向另一服务。
- `tests/` 和 `scripts/` 提供可执行检查。`docs/` 解释修改时需要保持的约定，`research/` 保留离线试验和研究方法。

请从最新版 `main` 开个人分支，提交前看[协作说明](CONTRIBUTING.md)。仓库历史含自动部署配置，合并前要确认目标环境。复制源文件即可换机器开发，角色身份、个人浏览器设置与线上发布权限须另外处理。
