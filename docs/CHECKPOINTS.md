# 本地检查点
## CP4 · 2026-12-29 12:58 +08:00 · CODEX-6.3-ASTRA 本地集成

### M2 待命写入限制与历史例外

- 锁为 ACTIVE CODEX-6.3-ASTRA 或 NEXUS-01 DSH 处于待命状态时，备用不得写入任何 local-nexus 文件，包括 local-nexus/STATUS.md。00 已停止向待命备用发送广播或写入许可。必要的待命通信一律只读，任何消息都不得附带写入许可。
- Lead 不自行激活备用。只有 00 核实原组已停写并释放锁、明确激活切换，且按写入锁与最新检查点授权后，NEXUS-01 DSH 才能在授权范围内写入。local-nexus/WATCH.md 仅限独立巡检员写入。既有 local-nexus/ACK-*.md 为逐人授权例外，原样保留，不覆盖、不删除。
- 2026-12-29 12:50:21（CP2）对 local-nexus/STATUS.md 的更新记为“00 一次性授权调度例外，无代码双写”。00 确认其广播措辞允许备用仅同步该文件的调度信息，未改动其他目录，未发生额度耗尽或切换。原记录不删除、不回滚。该许可已失效，今后不得重复。

### M3 巡检记录的来源与写入权限

- 仅独立 DSH 巡检员可写 local-nexus/WATCH.md。00 对该文件只有读取权限，不得代写、回写、追加、修改、标注、删除或重建。QA 和 00 均不得另建巡检员。既有 local-nexus/ACK-*.md 的逐人授权例外保留，不扩大到 WATCH.md。
- 首条记录（2026-12-29 12:46:57）由 00 总管按用户当轮指令一次性代写。保留原文、署名、时间及来源，不得改写或补注。该条不计入独立巡检员的记录，不能用于证明 15 分钟巡检周期，也不授予 00 后续写入权。
- M2 的待命只读限制继续有效。独立巡检员的权限不授予待命 NEXUS-01 DSH。STOP-WATCH 生效期间不恢复巡检。

### CP4 验收记录

- 开发快照，尚未冻结。切换须先完整读 local-nexus/GAME-HANDOFF-v06.md 和 docs/CHECKPOINTS.md 最新检查点。仅实际额度耗尽证据触发 00 调度，无活跃写入才能交接，恢复探活只读。遵循 FALLBACK_PROTOCOL 和模块锁。
- 变更包括根配置、README、run.mjs、shared 契约、server 游戏/分队/社交/存档、web 角色/身份/界面、content 与 ai 规则、tests 及 docs 记录。没有外发或推送。未激活备用。
- 根目录 PowerShell 设置 $env:QA_STORY='1' 和 $env:QA_DUPLICATE='1' 后执行 npm run verify。类型检查及构建成功，42/42 Node 用例和 1/1 浏览器集成通过。覆盖屏蔽匹配原子性、两人子队不覆盖三人进度、四章机关、音频模拟及拒权、分房和奖励。CP3 复制页断言已修正。Web Locks 保原页，无锁时仅新页接管一次。已验证关闭并恢复本机记住的角色。
- npm start 提供构建版 http://127.0.0.1:8787/ ，首页、/health、/pcm.js 均 200。开发另用 npm run dev，默认端口冲突时请先结束构建版进程。冻结时停止本地联机服务后核实进程状态。
- 限制见 STATUS。下一轮对照真人试听与真实游玩计时评估需要补充的教学内容，继续核对巡检记录归属。
## CP3 · 2026-12-29 12:56 +08:00 · CODEX-6.3-ASTRA 开发快照
遵循 CP2 自动接力及 Pro 调度。切换第一入口 local-nexus/GAME-HANDOFF-v06.md 全文，其次 docs/CHECKPOINTS.md 最新检查点。无活跃写入才能交接，当前非冻结。恢复探活只读。

- 根 README、package.json、vite.config.ts、run.mjs、shared，Web 的像素场景、交互、音频与身份，Net 的状态、存档、社交与分队，AI 的动态题、长故事和猫，QA 的协议、网络、故事和浏览器回归已联调。
- npm run build 通过。run.mjs 在隔离端口经浏览器创建房间成功。开发服实测拒绝从浏览器读取 content、server、ai、docs、local-nexus。服务端构建版双浏览器经真实 WS 从邀请到装框，模拟音源跑通语音留言、实时语音，拒权可打字。四端三国动态案实测 20:45 加 13、12、12 分钟，21:22 开锁。双浏览器通关四章 12 谜，取得四份纪念品。好友互邀、本机记住角色、关闭标签并恢复原身份与家园通过。
- npm test 阶段通过 38 项。新 Web Locks 使复制标签停在 setup、原页保留 home，经另一次真实浏览器复核正确。旧 QA_DUPLICATE 等待副本进 home 超时，已请 QA 适配。下一项为重跑扩展 npm run verify。限制见 STATUS。
## CP2 · 2026-12-29 12:49 +08:00 · CODEX-6.3-ASTRA 开发快照，不用于未冻结交接
据用户告知，已升级 GPT Pro，目前无五小时额度上限。不按固定五小时窗口暂停或等待。优先沿用原账号和原 GPT-6.3 Astra（gpt-6.3-astra）团队，架构与联机用 high，常规工作用 medium，简单工作用 low。仅同步调度信息，不重启、不重派、不增员，不改变模块写入边界。

首版试玩停点仍生效。STOP-WATCH 保留，开发、巡检和自动接力继续暂停。用户试玩反馈并恢复开发后，以下接力规则才适用。

激活与回切第一入口均为 local-nexus/GAME-HANDOFF-v06.md 全文，随后必读 docs/CHECKPOINTS.md 最新检查点。仅实际明确的额度耗尽提示（如 usage limit reached）触发 00 自动调度，巡检须转述该证据。普通错误、超时、时间推算、空闲或额度未知均不触发，双向切换无需人工确认。收到冻结指令 Lead 和各 owner 立即停止一切写入，包括代码、联调、存档、文档与后台进程。无活跃写入才能交接。00 核实停写后方可登记锁切换；全部耗尽由 00 核实停写后重建最新检查点再登记。恢复探活必须只读，不写代码、不改存档、不改锁、不抢写。确认可用后 DSH 写交接检查点、停写并释放锁，00 核实后自动切回原 Astra。Lead 不自行激活备用或切锁。
独立 DSH 每 15 分钟巡检，仅监控员可写 local-nexus/WATCH.md，其余操作只读和建议。既有 local-nexus/ACK-*.md 保留，不删除不覆盖，其他 local-nexus 文件只读。

- 根 run.mjs、README、vite.config.ts、package.json、shared/index.ts、docs/ARCH.md 与四份接力文档已更新。npm run dev 单进程，npm start 提供 dist。分工和锁归属不变。
- 在 v1 上经 Vite 代理双端邀请、共探、分房、猫提示、聊天、拒图、错答重试、22:05、回家放票全部实测。node --test tests/network.mjs 4/4。node --test tests/story.test.ts ai/test/content.test.ts 9/9，仅覆盖内容和教学层。
- v2 开发中，Net 正迁移 Home 到分队 Run，Web 接入组件。最新类型检查尚未通过。下一步重新 npm run build、npm test，浏览器双端走通后检查长故事与社交联调。
## CP1 · 2026-12-29 12:44 +08:00 · CODEX-6.3-ASTRA
交接遵从 CP2 修订协议。

五份 ACK 独立完成，原文 SHA256 F31323681E4352460690A7E085EACAE18F69D8596E58D550038DD8E2AA720D89。更新锁、交接协议和进度。shared/index.ts 增加 to、size、ready、hostId、prepared 和家具。npm run typecheck 通过当时已有源码，node --test tests/catalog.qa.mjs tests/contract.test.ts 通过 7 项。server 和 web 尚在接入。下一步 npm run build、npm test，双端走真实 WS /ws 后扩展多章和多人。

## CP0 · 2026-12-29 12:42 +08:00

- Lead 完成 docs/ARCH.md、根清单与锁、.npmrc、.gitignore、tsconfig.json、vite.config.ts、run.mjs、shared/ 及锁与交接文档。npm install --offline --ignore-scripts 新增 27 包，npm ls --depth=0 正常。无外部安装。ws 本地类型覆盖实际使用的接口。
- 四模块并行实现中。待启动 npm run dev，运行 npm run build、npm test 和隔离浏览器验收。优先双端完成午夜列车，再验多人、续玩、剧院和教学。
- 未推送、未激活 DSH。所有时间为中国标准时间。
