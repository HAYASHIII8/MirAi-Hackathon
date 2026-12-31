import {randomUUID} from 'node:crypto'
import type {Home,Run,Member} from './model.ts'
import type {Letter} from './post.ts'
import {reverseTrip} from '../shared/gallery.ts'
import type {Mode} from '../shared/index.ts'
import type {Stop} from '../shared/cases.ts'
import {drawRelay} from './relay.ts'

type Page={team:string[];done:string[];main?:string[];saved:Record<string,Save[]>}
export type CaseLog={version:1;pages:Page[]}
export type Save={run:Run}|{mail:Letter}
export const same=(a:string[],b:string[])=>a.length===b.length&&a.every(id=>b.includes(id))
export const keyOf=(r:Run)=>r.mode+':'+(r.story?r.story.step-Number(r.phase==='solved'):r.chapter)
export const routeOf=(r:Pick<Letter,'route'|'chosen'>)=>'post:'+(r.route+(r.chosen&&reverseTrip(r.chosen)?2:0))
export function page(h:Home,team:string[]){
  return h.caseLog?.pages.find(p=>same(p.team,team))
}
function get(h:Home,team:string[]){
  const found=page(h,team)
  if(found)return found
  const p:Page={team:[...team],done:[],saved:{}}
  ;(h.caseLog??={version:1,pages:[]}).pages.push(p)
  return p
}
export function complete(h:Home,team:string[],stage:string,practice=false){
  if(team.length<2)return
  const log=get(h,team)
  if(!log.done.includes(stage))log.done.push(stage)
  if(!practice&&stage.startsWith('story:')&&!(log.main??=[]).includes(stage))log.main.push(stage)
}
export function migrate(h:Home){
  if(h.caseLog)return
  h.caseLog={version:1,pages:[]}
  const old=(h as Home&{completed?:number[]}).completed
  if(Array.isArray(old))for(const n of old)if(n===1||n===2)complete(h,h.members,'quick:'+n)
  for(const run of Object.values(h.runs)){
    if(run.team.length<2)continue
    if(run.story&&!run.practice){
      for(let i=0;i<Math.min(12,run.story.step);i++)complete(h,run.team,'story:'+i)
    }else if(!run.story&&run.chapter===2)complete(h,run.team,run.mode+':1')
    if(run.phase==='solved')complete(h,run.team,keyOf(run),run.practice)
    if(!run.team.some(q=>h.runs[h.current[q]]===run))park(h,{run})
  }
  for(const s of h.stamps??[])if(s.owners.every(id=>id&&h.members.includes(id)))
    complete(h,s.owners,'post:'+(s.route+(s.reverse?2:0)))
}
export function describe(save:Save):Stop{
  if('mail' in save){
    const {team,placed,attempt}=save.mail
    return {phase:'map',size:team.length,count:Object.keys(placed).length,retry:!!attempt}
  }
  const r=save.run,split=r.phase==='split'
  const inspected=(id:string)=>Number((r.inspected[id]?.length??0)>=(split&&r.story?2:1))
  return {
    phase:split?'split':r.phase==='reunion'?'reunion':'station',size:r.team.length,
    count:r.phase==='reunion'?Object.keys(r.seals??{}).length:r.team.filter(inspected).length,
    retry:r.failed||undefined,practice:r.practice,activated:split?r.story?.activated.length:undefined,
    votes:split?r.ready.length:undefined,
    rooms:!split?undefined:[...new Set(r.team.map(id=>r.rooms[id]))].map(room=>{
      const ids=r.team.filter(id=>r.rooms[id]===room)
      return [room,ids.filter(inspected).length,ids.length]
    })
  }
}
export function park(h:Home,save:Save){
  const r='run' in save?save.run:undefined
  if(r&&(r.phase==='home'||r.phase==='solved')||'mail' in save&&!save.mail.parcels.length)return
  const source='run' in save?save.run:save.mail
  if(source.team.length<2)return
  const entries=get(h,source.team).saved
  const stage='run' in save?keyOf(save.run):routeOf(save.mail)
  const slots=entries[stage]??=[]
  // Repeated saves of one delivery replace only that delivery. Preserve the
  // original story campaign in addition to the most recent practice resume.
  const copy=structuredClone(save)
  if('run' in copy){
    const run=copy.run
    run.ready=[]
    delete run.picks
    delete run.seals
    delete run.change
    delete run.returning
    if(run.relay)run.relay.sealed={}
  }
  const previous=slots.filter(s=>'mail' in s?'mail' in save&&s.mail.id!==save.mail.id:
    'run' in save&&(s.run.mode!=='story'||s.run.practice||save.run.practice)&&(!s.run.visit||s.run.visit!==save.run.visit))
  const list=[copy,...previous]
  entries[stage]=list.filter((s,i)=>i<2||'run' in s&&s.run.mode==='story'&&!s.run.practice)
}
export function take(h:Home,team:string[],stage:string,slot:Save){
  const saved=page(h,team)?.saved
  if(saved?.[stage])saved[stage]=saved[stage].filter(v=>v!==slot)
}
export function rotate(run:Run){
  run.visit=randomUUID()
  run.revision=(run.revision??0)+1
  if(run.relay)run.relay.batch=drawRelay(0).batch
}
export function pending(h:Home,team:string[],mode:Mode){
  return Object.values(page(h,team)?.saved??{}).flat().find((s):s is {run:Run}=>
    'run' in s&&!s.run.practice&&s.run.mode===mode)
}
export function freshEpoch(p:Member){
  p.caseEpoch=randomUUID()
}
