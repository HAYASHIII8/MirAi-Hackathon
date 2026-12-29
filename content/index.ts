import type {Language, Phase, RoomId, Scene, Souvenir} from '../shared/index.ts'
import {pair, prompts, souvenirs, languages} from './catalog.ts'
import {chapters, clock, testimony, type Chapter} from './chapters.ts'

export {chapters, type Chapter} from './chapters.ts'
export {cats, characters, furniture, prompts, selectCat, souvenirs, placeInFrame, type HomeSave} from './catalog.ts'
import {ROOMS as roomIds} from '../shared/index.ts'
export {roomIds}

function chapterId(n:number): Chapter {
  if (n !== 1 && n !== 2) throw new RangeError('Unknown chapter')
  return n
}

export function getReward(chapter:number, target:Language='zh'): Souvenir {
  if (!languages.includes(target)) throw new RangeError('Unknown language')
  const id = chapters[chapterId(chapter)].reward
  return {id, name:souvenirs[id].name[target]}
}

export function matchesTime(minutes:number, answer:string) {
  if (typeof answer !== 'string') return false
  const expected = clock(minutes)
  return [expected,expected.replace(':','')].includes(answer.trim())
}

export function checkAnswer(chapter:number, answer:string):boolean {
  const c = chapters[chapterId(chapter)]
  return matchesTime(c.start + c.delay, answer)
}

export function getScene(chapter:number, phase:Phase, room:RoomId|null, target:Language):Scene {
  const n = chapterId(chapter)
  const c = chapters[n]
  if (!languages.includes(target)) throw new RangeError('Unknown language')
  const scene = (title:string, task:string, id:string, label:string, text:string):Scene =>
    ({title,task,items:[{id,label,text,x:56,y:42}]})
  switch (phase) {
    case 'split': {
      if (!room || !roomIds.includes(room)) throw new Error('Missing room')
      const i = roomIds.indexOf(room)
      const clue = [
        testimony(n,0,c.start,2), testimony(n,1,c.delay,2),
        pair('档案注明：原定时刻采用当地时间，无需换算时区。','The schedule uses local time. No time zone conversion is needed.'),
        pair('值班员确认：变更单只生效一次，之后再无调整。','The clerk confirms that the notice applied once. Nothing changed afterwards.')
      ][i]!
      const label = [c.item,c.notice,pair('档案附注','Archive note'),pair('值班员证词','Clerk’s statement')][i]!
      return scene(c.rooms[i]![target],prompts.explore[target],room,label[target],clue[target])
    }
    case 'station':
      return scene(c.scene[target],c.task[target],'sign',pair('指路牌','Signpost')[target],c.dialogue[target])
    case 'reunion':
      return scene(c.title[target],prompts.meet[target],'lock',pair('密码锁','Combination lock')[target],c.task[target])
    case 'solved': {
      const prize = souvenirs[c.reward]
      return scene(c.title[target],prompts.collect[target],c.reward,prize.name[target],prize.description[target])
    }
    default:
      return {title:c.title[target],task:prompts.depart[target],items:[]}
  }
}
