# 第一次接手一项修改

[项目首页](README.md) · [装好本机环境](docs/SETUP.md) · [运行原理](docs/ARCH.md) · [Agent 交接](AGENTS.md)

## 在自己的分支工作

新克隆请从 `main` 开始。已有工作目录先看 `git status -sb`，保留尚未提交的内容。工作区干净时可执行下面的示例，分支名按任务替换。

```sh
git switch main
git pull --ff-only origin main
git switch -c feature/station-hint
npm run doctor
npm run dev
```

还没安装依赖时先用 `npm run setup`。遇到分叉先比较双方提交，不覆盖队友历史。只有只读权限时可以在自己的 fork 开分支，向原仓库提交 Pull Request。开发游戏无需云站管理权限。

## 按要修改的行为找入口

| 玩家会看到什么变化 | 从哪儿动手 | 容易漏掉的地方 |
| --- | --- | --- |
| 按钮、翻译、角色编辑 | [客户端](docs/CLIENT.md)和[多语言](docs/CONTENT.md) | 界面语与练习语可不同，长昵称、320 宽、转屏和输入法组合 |
| 走路、宠物、机关和环境 | [渲染与镜头](docs/CLIENT.md)、[路径](shared/path.ts)、[美术工作台](web/workshop.html) | 地面碰撞、八向转身、远端停步、减弱动态、牌子遮头、点击命中 |
| 新案件、线索、判题、提示 | [案件编辑指南](docs/CONTENT.md)、[章表和设计目标](docs/design/README.md) | 两人确实需要问对方，三四人能分配，旧题序和恢复点稳定 |
| 选关、继续和练习 | [目录](server/cases.ts)、[进度](server/caseLog.ts)、[队伍](server/party.ts) | 同意换案、拒绝、减员、重进、已领收藏；历史最佳和本次进度分开 |
| 聊天、语音、重连 | [联机指南](docs/NET.md)、[浏览器连接](web/src/session.ts) | 私密投影、乱序批准、掉线换人、撤回、草稿与焦点 |
| 邮局、相框、家园 | [投递](server/post.ts)、[展示](server/gallery.ts)、[素材](docs/WEB.md) | 去返程差异、再次进入、装框对比度、已领物件不重复发放 |
| 存档模型和持久化 | [检查点](docs/CHECKPOINTS.md)、[并发写入](docs/WRITER_LOCK.md) | 新建、旧档、重启、第二次重启，Node 和 Worker 各跑一次 |
| 试玩站或入口门禁 | [部署](docs/DEPLOY.md) | 站名、存储绑定、来源、静态资源及 WebSocket 都受保护 |

## 一次具体修改的做法

例如「取消目标高亮之后，站在正确位置按 E 应能调查」。先开普通和隐私窗口，各建一个测试角色。用键盘和鼠标分别复现，记录停稳时的焦点和是否发出调查消息。沿 [引导组件](web/src/motion/Guide.tsx) 到 [现场界面](web/src/world.tsx) 查看焦点如何交回。保留聊天输入、长按、走路中、未到目标时的拒绝条件。用两端检查取消本身没有调查，新按一次只登记一次。导览文案改变时同步改五语及[试玩手册](docs/PLAYTEST.md)。

策划或美术同事也可以只改文档、选题表或素材。写清适用关卡、目标语、本人的可见信息、成功后下一步和失败时如何回到当前任务。给出小屏和桌面预览。请勿在公开问题或截图中包含真实玩家记录。

## 提交与评审

根据[测试矩阵](docs/QA.md)运行相关检查。把实际修改的文件逐个加入暂存区，下例只示范一个文件。

```sh
git diff --stat
git add web/src/motion/Guide.tsx
git diff --cached --check
git diff --cached --stat
npm run check:repo
git commit -m "Restore investigation focus after cancelling the marker"
git push -u origin feature/station-hint
```

在 GitHub 比较分支与 `main`，描述玩家问题、修改原因、复现步骤、验证环境和剩余风险。涉及协议或存档时补上兼容方案、回退限制。维护者合并前检查自动部署关联。没有被授权上线时，到提交评审即可。
