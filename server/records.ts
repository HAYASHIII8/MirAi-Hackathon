import type {Language,Scene} from '../shared/index.ts'
import {slip} from './timetable.ts'
import {witness} from './witness.ts'
import {story} from '../content/story.ts'
import type {Run,Member} from './model.ts'

// Called only from the authenticated user's server projection. No other
// traveller's plaintext, puzzle code or private generator state is sent.
export function personal(run:Run,p:Member,scene:Scene){
  if(!run.story&&!run.slips&&run.team.length===2)return scene
  const item=scene.items[0]!
  const lang=p.profile.target
  if(run.story){
    const record=witness(run,p.id,lang)
    item.text=record.note
    scene.items[1].label=record.label
    scene.items[1].text=record.signal
  }else{
    const note=slip(run,p.id,lang)
    if(note)Object.assign(item,note)
    else scene.items=[]
  }
  return scene
}

export function recap(step:number,lang:Language){
  return story.flatMap(c=>c.puzzles).slice(Math.max(0,step-2),step).map(p=>p.task[lang])
}
