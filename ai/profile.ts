import {selectCat, pair, type CatId, type Language} from '../content/catalog.ts'
import type {Skill, Level} from './index.ts'

export const assignments = {
  direction: pair('用方位词引路','Guide using directions'),
  time: pair('给证词排序','Order the statements'),
  description: pair('描述物品特征','Describe the object'),
  listening: pair('听辨语音证词','Listen to testimony'),
  question: pair('向证人追问','Question the witness'),
  condition: pair('检验条件推理','Test a condition'),
  diplomacy: pair('委婉协商','Negotiate politely')
}
export type Focus = keyof typeof assignments
export interface Learner {
  country:string
  native:string
  fluent:string[]
  target:Language
  skill:Skill
  interests:('maps'|'theatre'|'trains')[]
  goal:Focus
  preference:'chat'|'adventure'|'both'
  assistance:Level
}
export interface Companion {
  owner:string
  catId:CatId
  nickname:string
  tone:'gentle'|'curious'
  activity:'follow'|'nap'|'play'
}
export function companionView(pet:Companion, actor:string) {
  if (actor!==pet.owner || !/^[\p{L}\p{M} ]{1,16}$/u.test(pet.nickname) || !pet.nickname.trim())
    throw new Error('Invalid companion')
  return {...selectCat(pet.catId),nickname:pet.nickname,tone:pet.tone,activity:pet.activity}
}

export interface Review {
  focus:Focus
  highestHint:0|Level
  independent:boolean
  context:'puzzle'|'conversation'
}
export function nextPractice(history:readonly Review[], learner:Learner) {
  const latest = new Map<Focus,Review>()
  for (const entry of history) latest.set(entry.focus, entry)
  const weak = [...latest.values()].filter(r=>!r.independent || r.highestHint>0)
    .sort((a,b)=>b.highestHint-a.highestHint)[0]
  const focus = weak?.focus ?? learner.goal
  return {focus,task:assignments[focus][learner.target]}
}
