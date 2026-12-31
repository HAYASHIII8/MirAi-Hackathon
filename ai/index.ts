import type {Scene, Profile, Language} from '../shared/index.ts'
import {cats, languages, pair, prompts} from '../content/catalog.ts'
import type {Review, Companion} from './profile.ts'
import {assignments, type Focus} from './profile.ts'
import {storyCue} from './coachCues.ts'
export * from './profile.ts'
export {selectCat} from '../content/catalog.ts'

export type Level = 1|2|3
export type Skill = 'beginner'|'intermediate'|'advanced'
export interface Lesson {
  scene:Scene
  profile:Profile
  level:Level
  skill?:Skill
  bodyOnly?:boolean
  tone?:Companion['tone']
  storyStep?:number
}
export type Tutor = (input:Lesson)=>string

// No case, other room, chat, answer or member history enters this rule set.
const lessons = {
  direction:[
    pair('找方位词。','Find the direction words.'),
    pair('“从……往……走”先说起点，再说方向。','“From …, head …” gives a starting point and direction.','「由……向……行」先講起點，再講方向。'),
    pair('先描述起点，再让伙伴逐步复述方向。','Describe the starting point. Have your partner repeat each direction in order.')
  ],
  sequence:[
    pair('注意表示先后的词。','Look for sequence words.'),
    pair('“先……再……”表示顺序。','“Before” tells you which event happens earlier.'),
    pair('按先后说出两件事，再与同伴核对对应的标记。','Name the events in order. Ask your partner to match each one to a mark.')
  ],
  date:[
    pair('留意日期的单位。','Look for date units.'),
    pair('“……指的是哪一项？”用来核对日期里的单位。','Ask “What does … stand for?” to check a date unit.','問「……係指邊一項？」嚟核對日期單位。'),
    pair('向同伴问清记录方式，别根据国籍猜测。','Ask how the date was recorded. Check the evidence instead of guessing.')
  ],
  agreement:[
    pair('圈出限制条件。','Find the limits.'),
    pair('“既……又……”要求同时满足两个条件。','“Both” means the conditions must hold together.'),
    pair('试着问“这个选择能满足你的条件吗？”','Try asking, “Would this option work for you too?”')
  ],
  schedule:[
    pair('找一找“原定”。','Look for “due”.'),
    pair('“原定于＋时间＋动作”说的是计划。','“Was due to” + a verb describes a plan. “At” introduces a time.'),
    pair('把“原定于”换成“本来计划在”。试着说“原定于……，后来呢？”','Replace “was due to” with “was scheduled to”. Ask, “Was that the plan or what actually happened?”')
  ],
  delay:[
    pair('注意“晚了”或“推迟”。','Look for “delayed”.'),
    pair('“晚了＋时长”表示推迟多久。“额外”表示再加一次。','“Was delayed by” + a duration tells you how much later. “Additional” means extra.'),
    pair('圈出“分钟”前的数。试着说“往后推……分钟”，再问伙伴从几点算起。','Find the number before “minutes”. Say “It was … minutes later.” Ask your partner where to start counting.')
  ],
  zone:[
    pair('留意“当地”。','Find “local”.'),
    pair('“无需”就是“不必”。','“No … is needed” means you can skip that step.'),
    pair('用“不必换算”向同伴解释时区。','Explain why your team can use the local clock as it is.')
  ],
  once:[
    pair('找次数。','Look for “once”.'),
    pair('“只……一次”限定次数。','“Once” here means one time.'),
    pair('问问同伴，有没有重复计算同一条通知？','Ask whether anyone counted the same notice twice.')
  ],
  field:[
    pair('先找物品旁的提示。','Look beside the object for a clue.'),
    pair('用“我看到……”描述特征。','Use “I can see …” to describe a detail.'),
    pair('请伙伴复述发现，对比两边的条件再做选择。','Ask your partner to repeat their findings. Compare both conditions before choosing.')
  ],
  common:[
    prompts.practice,
    pair('“实际”指真正发生的情况。','“Actual” means what really happened.'),
    pair('问同伴：“你读到的是时刻，还是时长？”','Ask your partner, “Did you find a time or a duration?”')
  ]
}
function fallbackSteps(scene:Scene){
  const text = scene.items[0]?.text ?? ''
  const key = /原本喺|原定于|予定だった|예정이었|was due to/.test(text) ? 'schedule'
    : /遲咗|押後|晚了|推迟|分遅れ|늦었|was delayed/.test(text) ? 'delay'
    : /時區|时区|時差|시차|time zone/.test(text) ? 'zone'
    : /淨係生效|只生效|一度だけ|한 번뿐|applied once/.test(text) ? 'once'
    : /地圖|橋頭|月台編號|地图|入口|桥头|站台编号|entrance|bridge|hidden platform/i.test(scene.task) ? 'direction'
    : /先後|次序|先后|顺序|chronological|in order/i.test(scene.task) ? 'sequence'
    : /日期|年份|date|year/i.test(scene.task) ? 'date'
    : /約定|雙方|约定|双方|心愿|promise|agree|wishes/i.test(scene.task) ? 'agreement'
    : /實際|实际|実際|실제|actual/.test(scene.task + text) ? 'common' : 'field'
  return lessons[key]
}
export const getCatHint:Tutor = ({scene,profile,level,skill='intermediate',tone,bodyOnly,storyStep})=>{
  const {target,cat} = profile
  const companion = cats[cat]
  if (!languages.includes(target) || !companion || !Number.isInteger(cat) || ![1,2,3].includes(level)) throw new RangeError('Bad lesson')
  const cue=storyCue(storyStep)
  const steps=cue?[cue.brief,cue.frame,cue.guide]:fallbackSteps(scene)
  const guidance = skill === 'beginner' ? steps.slice(0,level) : [steps[level-1]!]
  if (skill === 'advanced') guidance.push(pair('换一种说法，保留原意。','Paraphrase without changing the meaning.'))
  const greeting = tone==='curious' ? pair('你注意到了什么？','What did you notice?')
    : tone==='gentle' ? pair('慢慢来。','Take your time.') : companion.greeting
  if(bodyOnly)return guidance.map(line=>line[target]).join(' ')
  return [companion.name[target],greeting[target],...guidance.map(line=>line[target])].join(' ')
}

export function getHint(scene:Scene,profile:Profile,level:Level):string {
  return getCatHint({scene,profile,level})
}

function reviewSummary(target:Language, highest:0|Level):string {
  if (!languages.includes(target) || ![0,1,2,3].includes(highest)) throw new RangeError('Invalid review')
  return [
    pair('本次未请求案件线索提示。','No case clue hints requested.','今次冇要求案件線索提示。'),
    pair('使用了关键词提示。','You used a keyword hint.'),
    pair('使用了句型提示。','You used a grammar hint.'),
    pair('使用了详细提示。','You used a detailed hint.')
  ][highest]![target]
}

export function getReview(target:Language, highest:0|Level):string {
  const summary = reviewSummary(target,highest)
  const prompt = [
    pair('下次试着向伙伴解释推理过程。','Next time explain your reasoning to a partner.'),
    pair('下次先自己圈出关键词。','Try spotting key words on your own next time.'),
    pair('下次先自己划分句子。','Try breaking up the next sentence independently.'),
    pair('下次先用自己的话向伙伴复述。','Next time try retelling the clue in your own words first.')
  ][highest]![target]
  return summary + (target==='en'||target==='ko'?' ':'') + prompt
}

// Pass the just-completed zero-based story step, before advancing the checkpoint.
const practiceByStep:Focus[] = [
  'description','condition','time','direction','direction','direction',
  'time','question','time','condition','diplomacy','diplomacy'
]
export function getNextGuide(target:Language, highest:number, step?:number, focus?:Focus):string {
  if (![0,1,2,3].includes(highest)) throw new RangeError('Invalid hint level')
  const skill = focus ?? (step===undefined ? 'time' : practiceByStep[step])
  if (!skill) throw new RangeError('Invalid story step')
  const next = highest===0
    ? pair('下次挑战：请伙伴说出理由。','Next challenge: ask a partner to explain why.')[target]
    : pair('下一局先独立尝试：','Try this independently next round: ')[target] + assignments[skill][target]
  return reviewSummary(target,highest as 0|Level)+(target==='en'||target==='ko'?' ':'')+next
}

export interface LearningRecord {
  chapter:1|2|3|4
  review?:Review
  target:Language
  level:Level
  skill:Skill
}
export function createNotebook() {
  const entries = new Map<string,LearningRecord[]>()
  return {
    record(owner:string, lesson:LearningRecord) {
      entries.set(owner,[...(entries.get(owner)??[]),structuredClone(lesson)])
    },
    read(actor:string) {
      return structuredClone(entries.get(actor)??[])
    }
  }
}
