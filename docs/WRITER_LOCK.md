# 写入锁
2026-12-29 12:58 +08:00 · CP4 · ACTIVE
当前唯一写入者 = CODEX-6.3-ASTRA。NEXUS-01 DSH 未激活，无写入权。

| 同一写入组内的模块锁 | 唯一负责人 |
|---|---|
| 根配置、依赖、shared、集成启动、ARCH、STATUS、CHECKPOINTS、WRITER_LOCK、FALLBACK_PROTOCOL、Git 检查点 | MirAi-Lead |
| server | MirAi-Net |
| web | MirAi-Web |
| content、ai | MirAi-AI |
| tests、QA、MONITORING | MirAi-QA |

local-nexus 除巡检员独写 WATCH.md 和已有逐人 ACK 外只读。只允许 Lead 操作根依赖。换班须先按 FALLBACK_PROTOCOL 核实原组已停止。
据用户告知，已升级 GPT Pro，目前无五小时额度上限。不按固定五小时窗口暂停或等待。优先沿用原账号和原 GPT-6.3 Astra（gpt-6.3-astra）团队，架构与联机用 high，常规工作用 medium，简单工作用 low。仅同步调度信息，不重启、不重派、不增员，不改变模块写入边界。

首版试玩停点仍生效。STOP-WATCH 保留，开发、巡检和自动接力继续暂停。用户试玩反馈并恢复开发后，以下接力规则才适用。

激活与回切第一入口均为 local-nexus/GAME-HANDOFF-v06.md 全文，随后必读 docs/CHECKPOINTS.md 最新检查点。仅实际明确的额度耗尽提示（如 usage limit reached）触发 00 自动调度，巡检须转述该证据。普通错误、超时、时间推算、空闲或额度未知均不触发，双向切换无需人工确认。收到冻结指令 Lead 和各 owner 立即停止一切写入，包括代码、联调、存档、文档与后台进程。无活跃写入才能交接。00 核实停写后方可登记锁切换；全部耗尽由 00 核实停写后重建最新检查点再登记。恢复探活必须只读，不写代码、不改存档、不改锁、不抢写。确认可用后 DSH 写交接检查点、停写并释放锁，00 核实后自动切回原 Astra。Lead 不自行激活备用或切锁。
独立 DSH 每 15 分钟巡检，仅监控员可写 local-nexus/WATCH.md，其余操作只读和建议。既有 local-nexus/ACK-*.md 保留，不删除不覆盖，其他 local-nexus 文件只读。

### M2 待命写入限制与历史例外

- 锁为 ACTIVE CODEX-6.3-ASTRA 或 NEXUS-01 DSH 处于待命状态时，备用不得写入任何 local-nexus 文件，包括 local-nexus/STATUS.md。00 已停止向待命备用发送广播或写入许可。必要的待命通信一律只读，任何消息都不得附带写入许可。
- Lead 不自行激活备用。只有 00 核实原组已停写并释放锁、明确激活切换，且按写入锁与最新检查点授权后，NEXUS-01 DSH 才能在授权范围内写入。local-nexus/WATCH.md 仅限独立巡检员写入。既有 local-nexus/ACK-*.md 为逐人授权例外，原样保留，不覆盖、不删除。
- 2026-12-29 12:50:21（CP2）对 local-nexus/STATUS.md 的更新记为“00 一次性授权调度例外，无代码双写”。00 确认其广播措辞允许备用仅同步该文件的调度信息，未改动其他目录，未发生额度耗尽或切换。原记录不删除、不回滚。该许可已失效，今后不得重复。

### M3 巡检记录的来源与写入权限

- 仅独立 DSH 巡检员可写 local-nexus/WATCH.md。00 对该文件只有读取权限，不得代写、回写、追加、修改、标注、删除或重建。QA 和 00 均不得另建巡检员。既有 local-nexus/ACK-*.md 的逐人授权例外保留，不扩大到 WATCH.md。
- 首条记录（2026-12-29 12:46:57）由 00 总管按用户当轮指令一次性代写。保留原文、署名、时间及来源，不得改写或补注。该条不计入独立巡检员的记录，不能用于证明 15 分钟巡检周期，也不授予 00 后续写入权。
- M2 的待命只读限制继续有效。独立巡检员的权限不授予待命 NEXUS-01 DSH。STOP-WATCH 生效期间不恢复巡检。
