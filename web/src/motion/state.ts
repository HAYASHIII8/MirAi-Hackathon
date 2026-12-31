import type {GameState,Language} from '../../../shared/index.ts'
import {say,type Line} from './words.ts'

export type Reach='far'|'near'|'unknown'
export type Progress={
 // Lead may supply the actual interaction target + geometry result. No text or secrets.
 interaction?:{id:string;reach:Reach;x?:number;y?:number}
 // Optional, current projection only. Never reconstruct peers' votes from chat or old rounds.
 canRegroup?:boolean
 waitingFor?:readonly string[]
 signedIds?:readonly string[]
}
export type Options=Progress & {stamp?:number;online?:boolean;pin?:string}
export interface Task {
 kind:Line
 text:string
 done:boolean
 counter?:string
 target?:string
 marker?:{id:string;label:string;near:boolean;arrow:string;reach:Reach}
}
type Seat={name:string;id:string}
const crew=(g:GameState)=>g.squad??g.roster??g.players
export function label(g:GameState,id?:string){
 const list:readonly Seat[]=crew(g)
 const person=list.find(x=>x.id===id)
 if(!person||!id)return ''
 let n=4
 while(n<id.length&&list.some(p=>p.id!==id&&p.id.slice(0,n)===id.slice(0,n)))n++
 const dup=list.some(x=>x.id!==id&&x.name===person.name)
 return '\u2068'+person.name+(dup?' #'+id.slice(0,n):'')+'\u2069'
}
function waiting(g:GameState,l:Language,ids?:readonly string[],remaining?:number){
 const people=ids?.filter(id=>id!==g.me).map(id=>label(g,id)).filter(Boolean)
 if(people?.length)return people.join(' · ')
 if(remaining===1&&crew(g).length===2)return label(g,crew(g).find(p=>p.id!==g.me)?.id)||say(l,'group')
 return remaining?say(l,'remain',{n:remaining}):say(l,'group')
}

export function pendingMarker(g:GameState,pin?:string,focus?:Progress['interaction'],lang:Language='zh'){
 if(g.phase!=='station'&&g.phase!=='split')return
 const me=g.players.find(p=>p.id===g.me)
 const dist=(i:{x:number;y:number})=>me&&[me.x,me.y,i.x,i.y].every(Number.isFinite)?Math.hypot(i.x-me.x,i.y-me.y):Infinity
 const pending=g.scene?.items.filter(i=>!g.inspected.includes(i.id))??[]
 const m=focus?.id==='npc'?{id:'npc',label:say(lang,'npc'),x:focus.x??14,y:focus.y??28}:
  pending.find(i=>i.id===focus?.id)??pending.find(i=>i.id===pin)??pending.sort((a,b)=>dist(a)-dist(b))[0]
 if(!m)return
 const known=me&&Number.isFinite(dist(m))
 const reach:Reach=focus?.id===m.id?focus.reach:!known?'unknown':dist(m)<=12?'near':'far'
 const dir=known?Math.round(Math.atan2(m.y-me.y,m.x-me.x)*4/Math.PI):0
 const arrow=reach==='near'?'◎':known&&reach==='far'?['→','↘','↓','↙','←','↖','↑','↗'][(dir+8)%8]:'⌖'
 return {id:m.id,label:m.label,near:reach==='near',reach,arrow}
}

// An allowlist: never iterate the message feed or expose a server-projected but unopened text.
export function ownNotes(g:GameState):string[]{
 if(g.phase==='reunion')return g.personalNote?[g.personalNote]:[]
 if(g.phase!=='split'&&g.phase!=='station')return []
 return (g.scene?.items??[]).filter(i=>g.inspected.includes(i.id)).map(i=>i.label+' · '+i.text)
}

// The case catalogue already reports a public count of finished searches.
// Never infer a seat's evidence from messages, movement or a private mark.
export function waitLine(g:GameState):'awaitClues'|'awaitSwitch'{
 const v=g.cases
 const s=v?.current?v.stops[v.current]?.stop:undefined
 return g.story&&s?.phase==='split'&&s.size>=2&&s.count===s.size?'awaitSwitch':'awaitClues'
}

export function nextTask(g:GameState,l:Language,o:Options={}):Task{
 const {phase,party,story:s}=g
 const size=party?.size??crew(g).length
 const online=g.players.filter(x=>x.online)
 const row=(kind:Line,target?:string,done=false,counter?:string,who?:string):Task=>({
  kind,target,done,counter,text:say(l,kind,{who:who||say(l,'group'),from:label(g,s?.from)||say(l,'group'),to:label(g,s?.to)||say(l,'group'),
   fmt:say(l,s?.step===2?'time':s?.step===6?'year':s?.step===7?'month':'two')})})
 if(o.online===false)return row('offline')
 if(phase==='lobby')return g.matching?row('match','match'):row('lobby','create')
 if(phase==='home'){
  if(g.post?.busy)return row('tide','post')
  if(party)return ['station','split'].includes(party.phase)||party.phase==='reunion'&&size<2?row('board','board'):row('locked')
  if(online.length<2)return row('invite','room-code')
  const need=online.filter(p=>!g.prepared.includes(p.id))
  const tally=(online.length-need.length)+'/'+online.length
  if(!g.prepared.includes(g.me))return row('ready','ready',false,tally)
  if(!need.length)return row('depart','start',true,tally)
  return g.readyOffer?row('offer','ready-trip',true,tally):row('prepared',undefined,true,tally,waiting(g,l,need.map(p=>p.id)))
 }
 if(phase==='solved')return row('solved','home',true)
 if(size<2)return row('short')
 const missing=(g.roster??g.players).filter(x=>!x.online).map(x=>x.id)
 const away=party&&party.online<size?say(l,'away',{who:waiting(g,l,missing,size-party.online)}):''
 if(phase==='reunion'){
  if(!s)return away?{...row('away'),text:away}:row('quick','answer')
  const count=s.signedCount??0
  const valid=o.signedIds&&new Set(o.signedIds).size===count&&o.signedIds.includes(g.me)===!!s.signed&&o.signedIds.every(id=>crew(g).some(p=>p.id===id))
  const needed=valid?crew(g).filter(m=>!o.signedIds?.includes(m.id)).map(m=>m.id):undefined
  const task=row(count===size?'all':s.signed?'signed':s.step===11?'end':'answer',s.signed?undefined:'answer',!!s.signed,count+'/'+size,waiting(g,l,needed,size-count))
  if(s.retry&&!s.signed)task.text=say(l,'retry')+task.text
  if(away)task.text+=' · '+away
  return task
 }
 const m=pendingMarker(g,o.pin,o.interaction,l)
 if(m){
  const npc=m.id==='npc'
  const task=row(m.reach==='unknown'?(npc?'noNpc':'noPos'):m.near?(npc?'talk':'nearby'):'toward')
  if(task.kind==='toward')task.text=say(l,'toward',{mark:m.label})
  task.marker=m
  task.counter=phase==='station'?(g.discovered??0)+'/'+size:undefined
  return task
 }
 if(phase==='station'){
  const count=g.discovered??0
  const task=row(count===size?'split':'waitSign',count===size?'split':undefined,g.inspected.includes('sign'),count+'/'+size,waiting(g,l,o.waitingFor,size-count))
  if(away)task.text=away
  return task
 }
 if(s?.relayOnly)return row('relay','ribbon',true)
 if(s&&!s.activated){
  if(s.submitted){
   const task=row('lockedMark',undefined,true,undefined,waiting(g,l,o.waitingFor,size===2?1:undefined))
   if(waitLine(g)==='awaitClues'&&g.cases?.current)task.text=say(l,'awaitClues')
   if(away)task.text=away
   return task
  }
  const task=o.stamp===undefined?row('send','ribbon-select'):row('lock','motion-marks')
  if(s.retry||(s.ribbon?.round??1)>1)task.text=say(l,'again')+task.text
  if(away)task.text+=' · '+away
  return task
 }
 const tally=g.ready.length+'/'+size
 const voters=crew(g).filter(p=>!g.ready.includes(p.id)).map(p=>p.id)
 const task=o.canRegroup!==false&&g.ready.includes(g.me)?row('voted',undefined,true,tally,waiting(g,l,voters)):
  o.canRegroup===false?row('hold',undefined,true,undefined,waiting(g,l,o.waitingFor)):
  row(o.canRegroup?'vote':'voteWhen',o.canRegroup?'reunite':undefined,true,tally)
 if(s&&task.kind==='hold')task.text=say(l,waitLine(g))
 if(away)task.text=away
 return task
}

type Round=NonNullable<NonNullable<GameState['post']>['round']>
export function postTask(g:GameState,l:Language,o:{stamp?:number;cell?:number;from?:string;to?:string;card?:NonNullable<GameState['post']>['cards'][number]}={}):Task{
 const r:Round|undefined=g.post?.round
 const result=(kind:Line,done=false,who?:string):Task=>({kind,done,text:say(l,kind,{from:o.from??'',to:o.to??'',who:who||say(l,'group')})})
 if(!r&&o.card){
  const c=o.card
  if(c.archived||c.next!==undefined)return result('delivered',true)
  const state=result(c.votes===c.drops.length?'diffPost':c.vote===undefined?'votePost':'waitPost',c.vote!==undefined)
  state.counter=c.votes+'/'+c.drops.length
  return state
 }
 if(!r)return result(g.hostId===g.me?'host':'guest')
 if(!r.joined.includes(g.me))return result(r.stage==='invite'?'join':'locked')
 if(r.stage==='invite')return g.me===r.leader?result(r.joined.length>=2?'open':'moreCrew',true):result('sender',true,label(g,r.leader))
 const offline=r.joined.filter(id=>!g.players.find(m=>m.id===id)?.online)
 if(offline.length)return result('away',r.myCell!==undefined,waiting(g,l,offline))
 const left=r.joined.filter((_,i)=>!r.placed.includes(i))
 const t=r.myCell!==undefined?result('placed',true,waiting(g,l,left)):result(o.stamp===undefined?'postSeal':o.cell===undefined?'cell':'place')
 if(r.attempt>0&&!t.done)t.text=say(l,'again')+t.text
 t.counter=r.placed.length+'/'+r.joined.length
 return t
}
