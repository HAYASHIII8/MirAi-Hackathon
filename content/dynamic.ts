import {isDeepStrictEqual} from 'node:util'
import {ROOMS, LANGUAGES, type Language, type RoomId, type Scene} from '../shared/index.ts'
import {chapters, testimony, type Chapter} from './chapters.ts'
import {pair, type Localized} from './catalog.ts'
import {getScene, matchesTime} from './index.ts'

export interface Participant {id:string; country:string; target:Language}
export interface Consent {
  theme:'garden'|'campus'
  subjects:string[]
  authorizedBy:string[]
  consent:boolean
  expiry:number // Unix milliseconds
}
export const themes = {
  garden:pair('花园里飘来桂花香。','The scent of osmanthus drifts in from the garden.'),
  campus:pair('远处传来校园的钟声。','A bell rings across campus.')
}
export interface CaseInput {
  chapter:Chapter
  players:Participant[]
  seed?:number
  material?:Consent
}
export interface Evidence {
  room:RoomId
  members:string[]
  minutes:number
  text:Localized
}
export interface GeneratedCase {
  input:CaseInput
  evidence:Evidence[]
  answerMinutes:number
}

function requireRule(ok:boolean) {
  if (!ok) throw new Error('Invalid case or permission')
}
function exactKeys(value:object, keys:string[]) {
  requireRule(Object.keys(value).every(key=>keys.includes(key)))
}
function checkMaterial(m:Consent, ids:Set<string>, now:number) {
  exactKeys(m,['theme','subjects','authorizedBy','consent','expiry'])
  requireRule(m.consent===true && Number.isSafeInteger(m.expiry) && Number.isFinite(now) && m.expiry>now)
  requireRule(m.theme==='garden'||m.theme==='campus')
  requireRule(Array.isArray(m.subjects) && Array.isArray(m.authorizedBy) && m.subjects.length>0)
  requireRule(m.subjects.every(id=>ids.has(id) && m.authorizedBy.includes(id)) &&
    m.authorizedBy.every(id=>ids.has(id)))
}

export function generateCase(source:CaseInput, now=Date.now()):GeneratedCase {
  const input = structuredClone(source)
  exactKeys(input,['chapter','players','seed','material'])
  const {chapter,players,seed=0,material} = input
  requireRule(chapter===1 || chapter===2)
  requireRule(Number.isSafeInteger(seed) && seed>=0 && seed<=0xffffffff)
  requireRule(Array.isArray(players) && players.length>=2 && players.length<=4)
  const groups = new Map<string,string[]>()
  const ids = new Set<string>()
  for (const player of players) {
    exactKeys(player,['id','country','target'])
    const {id,country,target} = player
    requireRule(typeof id==='string' && /^[a-zA-Z0-9_-]{1,128}$/.test(id) && !ids.has(id))
    requireRule(typeof country==='string' && /^[A-Z]{2}$/.test(country) && LANGUAGES.includes(target))
    ids.add(id)
    const key = country+target
    groups.set(key,[...(groups.get(key)??[]),id])
  }
  requireRule(new Set(players.map(p=>p.country)).size<=3)
  if (material!==undefined) checkMaterial(material,ids,now)
  const rooms = [...groups.values()]
  if (rooms.length===1) rooms.push(rooms[0]!.splice(Math.ceil(players.length/2)))

  // Each change notice contributes a separate positive duration. All totals stay within the day.
  const c = chapters[chapter]
  const start = c.start - (seed%12)*5
  const delay = c.delay + (Math.floor(seed/12)%6)*3
  const parts = rooms.length-1
  const evidence = rooms.map((members,i)=>{
    const minutes = i===0 ? start : Math.floor(delay/parts) + (i<=delay%parts ? 1:0)
    const text = testimony(chapter,i,minutes,rooms.length)
    requireRule(LANGUAGES.every(lang=>!!text[lang]?.trim()))
    return {room:ROOMS[i]!,members,minutes,text}
  })
  const answerMinutes = evidence.reduce((sum,e)=>sum+e.minutes,0)
  requireRule(answerMinutes===start+delay && answerMinutes<1440)
  return {input,evidence,answerMinutes}
}

// Only canonical templates are accepted, including their exact translations and member lists.
export function validateCase(value:unknown, now=Date.now()):value is GeneratedCase {
  try {
    return isDeepStrictEqual(value,generateCase((value as GeneratedCase).input,now))
  } catch { return false }
}
export function getLocalizedCase(data:GeneratedCase, actor:string, now=Date.now()):Scene {
  requireRule(validateCase(data,now))
  const player = data.input.players.find(p=>p.id===actor)
  const clue = data.evidence.find(e=>e.members.includes(actor))
  if (!player || !clue) throw new Error('Not a participant')
  const {chapter,material} = data.input
  const lang = player.target
  const scene = getScene(chapter,'split',clue.room,lang)
  const item = scene.items[0]!
  item.text = clue.text[lang]
  if (clue.room!=='control') item.label = chapters[chapter].notice[lang]
  if (material) scene.task += ' '+themes[material.theme][lang]
  return scene
}
export function validateAnswer(data:GeneratedCase, answer:string, now=Date.now()) {
  return validateCase(data,now) && matchesTime(data.answerMinutes,answer)
}
