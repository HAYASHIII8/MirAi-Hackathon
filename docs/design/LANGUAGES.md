# 五语任务与反馈

[设计手册](README.md) · [关卡调研](RESEARCH.md) · [试玩手册](../PLAYTEST.md)

先确定玩家要共同办成的事，再挑每种语言值得练的一步。比如确认会议改期，实际结果是日历上只移动那一场约会。若两人都能选对日期，还要另看他们是自行澄清、依赖提示，还是碰巧猜中。[欧洲委员会的行动导向教学说明](https://www.coe.int/en/web/common-european-framework-reference-languages/action-orientation-in-the-classroom)可用于设计此类任务，无法据此断言游戏已改善语言能力。

## 哪些功能已经存在

- **主线题记和章末情境题**　[storyThread.ts](../../web/src/storyThread.ts)按十二题提供练习语背景与可问同伴的一句话。[TravelNote.tsx](../../web/src/TravelNote.tsx)按菜单语提供释义，章末可另练描述、地标、先后、约定。允许跳过，不影响收藏。
- **案外练习**　[packs.ts](../../web/src/lessons/packs.ts)定义每语一种练法。第一步有选项和可展开提示，第二步换场换角色，自行输入。[Practice.tsx](../../web/src/lessons/Practice.tsx)在本机核对，不给同伴发送草稿。英语首步有可选本机朗读，没有可用声音时仍能读文字。
- **单题练习**　从[关卡目录](../../web/src/CasePicker.tsx)跳选或重玩故事题，走联机解谜流程，不增加主线奖励。它与上面两项分开。

### 五种案外练法

| 练习语 | 有提示的第一步 | 换场后由本人表达 | 写题时可查 |
| --- | --- | --- | --- |
| 普通话 `zh` | 用「张」「把」搭配邮票和伞，可查看拼音声调 | 换成店员递词典，核对数量、量词和物品。可说「三本」或「三册」。 | [CSB/SJU 量词表](https://employees.csbsju.edu/hjakubowski/classes/ChinaStudyAbroad/list_of_chinese_measure_words.htm)列举张、把、本的类别。 |
| 粤语 `yue` | 街市复述雪柜与磅的相对位置，再追问哪一个 | 到泳池讲清毛巾在哪边，问「邊張凳」，也可给两张凳让对方选。 | [香港语言学学会粤拼工作小组](https://lshk.org/workgroups/jyutping-workgroup/)与[香港中文大学配词字库](https://humanum.arts.cuhk.edu.hk/Lexis/lexi-can/guide.php)供按词例核音。 |
| 英语 `en` | 在咖啡店重组问句，确认早午餐改到何时 | 在舞蹈室确认改期，旧日和新日都要提到。 | [British Council A1 确认理解练习](https://learnenglish.britishcouncil.org/free-resources/speaking/a1/checking-understanding)提供追问示范。 |
| 日语 `ja` | 泳池练习持续到某时的「まで」 | 酒店前台请求在指定上午时间前还钥匙，练「までに」。 | [国际交流基金的「まで・までに」说明](https://www.jpf.go.jp/j/project/japanese/teach/tsushin/grammar/200911.html)解释持续与完成期限。 |
| 韩语 `ko` | 对陌生人礼貌指路，练「은행으로」 | 先到学校再去教室。无收音或 ㄹ 收音接「로」，其余收音接「으로」。 | 韩国国立国语院词典的 [로](https://krdict.korean.go.kr/eng/dicSearch/SearchView?ParaWordNo=85761&nation=eng) 和 [으로](https://krdict.korean.go.kr/eng/dicSearch/SearchView?ParaWordNo=85784&nation=eng) 方向义。 |

## 11 条可复查的换场样本

在 Node.js 26.13.0 直接调用 [checkForm](../../web/src/lessons/review.ts)，下表左例均返回 `form`，右例均返回 `review`。前者只表示匹配到指定形式，后者提示复核具体冲突。以下是合成文本，未经过麦克风或浏览器。

| 语言 | 检出形式 | 应再核对 |
| --- | --- | --- |
| 普通话 | 这是您要的三册词典，请收好。 | 这是您要的三本练习册，请收好。 |
| 粤语 | 條毛巾喺張凳右邊，你指近門口嗰張定窗邊嗰張呀？ | 條毛巾唔係喺右邊，係喺左邊。你講緊邊張凳呀？ |
| 英语 | Has practice moved from Monday to Friday? | Is practice on Monday instead of Friday? |
| 日语 | 午前10時までに鍵をフロントへお持ちください。 | 午後10時までに鍵をお返しください。 |
| 韩语 | 학교로 오신 다음 교실로 가 주세요. | 학교로 오신 다음 교실으로 가 주세요. |

第 11 条「학교 쪽으로 오신 다음 교실 쪽으로 가 주세요.」返回 `indirect`。这句自然，但助词接在「쪽」后，无法检验地名本身的收音。另一个可能结果 `other` 表示规则未能确定。遇到多次改口、引语、省略或反问时，应允许玩家继续。文本匹配不能证明发音、语义或真实交付动作正确。

在仓库根目录可替换示例复查单条结果。

```sh
node --input-type=module -e "import {checkForm} from './web/src/lessons/review.ts'; console.log(checkForm('en','Has practice moved from Monday to Friday?'))"
```

## 新题提案 · D1 一封更正邮件

[选题表](chapters.csv)里的 D1 只改修复会，试映照常。五种问法要让收件人采取同一动作。以下是供审校的例句，尚未接入游戏。

| 语言 | 提示方向 | 示例 |
| --- | --- | --- |
| 普通话 | 对比「从……改到……」与「还是」 | 修复会从周一改到周五，试映还是周一，对吗？ |
| 粤语 | 指明改动范围并反问确认 | 淨係修復會改咗去星期五，試映照舊星期一，係咪呀？ |
| 英语 | 确认变动并保护未改项 | Did the restoration meeting move from Monday to Friday? Is the screening still on Monday? |
| 日语 | 用「だけ」限定对象 | 修復会議だけ月曜から金曜に変更で、試写会は月曜のままですか。 |
| 韩语 | 对照「만」与「그대로」 | 복원 회의만 월요일에서 금요일로 바뀌고 시사회는 그대로 월요일인가요? |

先提示到前台查预约，再提示谁看到了新邮件，仍卡住时才给「哪一场从哪天改到哪天，哪一场照旧？」的句架。提示只用本人可见的事实。第二次换成试映改期，撤掉句架，交换前台和剪辑师。

## 如何验证

1. **事实对齐。** 五语分别列出对象、数量、方向、时间下限、否定和未变项。只切菜单，练习语及队友内容应保持不变。两人、三人、四人各遮掉一席的私证，试写两个都说得通却结果不同的方案。合并证词再查是否只剩一个解。
2. **记录合作。** 经同意后只按匿名席位记录「提供独有事实」「另一人采用」「主动澄清」「最高提示层级」。没有观察到采用就留空。技术中断另记。勿在公开工单保留身份、原话、音频、房码或存档。
3. **分开看结果。** 通关记录说明游戏任务完成。换场、换人、撤提示后能否独立完成同类委托，才是迁移测试要观察的结果。再换一批材料和时间重测，单次成功不代表长期掌握。
4. **加语种前。** 同步准备菜单、口语文本、分席证词、私下反馈、无声替代和正反例。请熟悉目标语的使用者审读，检查字体、输入法候选回车和小屏换行。[题记测试](../../tests/travel.test.ts)可查五语覆盖，无法替代母语审校与真人试玩。
