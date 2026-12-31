import {useLayoutEffect,useRef,useState} from 'react'
import type {GameState,Language} from '../../../shared/index.ts'
import {guidance} from './hints'
import {nextTask,ownNotes,postTask,type Progress,type Task} from './state'
import {ui} from './field'
import {say,type Line} from './words'
import './guide.css'

export interface GuideHooks {
 onGuideMarker?:(id:string|null)=>void
 onOpenCases?:()=>void
 progress?:Progress
}
type Context={g:GameState;menu:Language;target:Language}
export function useMotionGuide({g,menu,target,stamp,online,active,onGuideMarker,onOpenCases,progress}:Context&GuideHooks&{stamp?:number;online:boolean;active:boolean}){
 const [pin,set]=useState<{key:string;id:string}>()
 const scope=JSON.stringify([g.me,g.code,g.channel,g.phase,g.mode,g.chapter,g.story?.step,g.party?.revision,g.answerRound,g.story?.ribbon?.batch])
 const id=pin?.key===scope&&active?pin?.id:undefined
 const task=nextTask(g,menu,{...progress,online,pin:id,stamp})
 // Only celebrate a consecutive transition observed by this seat. A checkpoint,
 // chapter selector or fresh reconnect is not proof of a solve.
 const playerKey=JSON.stringify([g.me,g.code,g.mode])
 const previous=useRef<{playerKey:string;phase:string;step?:number}|undefined>(undefined)
 const [solvedKey,markSolved]=useState('')
 useLayoutEffect(()=>{
  const prior=previous.current
  if(g.phase==='split'&&prior?.phase==='reunion'&&prior.playerKey===playerKey&&
    prior.step!==undefined&&g.story?.step===prior.step+1)markSolved(scope)
  else if(g.phase!=='split'||g.inspected.length>0)markSolved('')
  previous.current={playerKey,phase:g.phase,step:g.story?.step}
 },[playerKey,g.phase,g.inspected.length,g.story?.step,scope])
 const m=task.marker
 const selected=id&&m?.id===id?id:undefined
 const last=useRef(onGuideMarker)
 last.current=onGuideMarker
 useLayoutEffect(()=>{
  if(!selected){if(pin)set(undefined);return}
  last.current?.(selected)
  return ()=>last.current?.(null)
 },[selected,scope,pin])
 const toggle=()=>{
  if(!m)return
  set(selected?undefined:{key:scope,id:m.id})
  if(!selected)document.getElementById('map')?.scrollIntoView({block:'start'})
 }
 const marker=(item:{id:string;label:string})=>{
  const found=g.inspected.includes(item.id)
  const mode=found?'done':selected===item.id?'pin':m?.id===item.id?(m.near?'near':'next'):'idle'
  const near=m?.id===item.id&&m.near
  const action=say(menu,found?'notes':item.id==='npc'?(near?'talk':'noNpc'):(near?'nearby':'noPos'))+' · '+item.label
  return {'data-motion':mode,title:action,'aria-label':action}
 }
 const read=ownNotes(g)
 const showLogic=g.phase==='reunion'||g.phase==='split'&&!m&&(g.story?g.inspected.includes('note'):read.length>0)
 const topic=g.story?.step??(g.chapter===2?13:12)
 const atCase=g.phase==='solved'||g.phase==='reunion'||(g.phase==='split'||g.phase==='station')&&!m
 const stream=atCase&&g.story&&(g.phase==='split'||g.phase==='reunion')&&g.scene
 const status=stream?(g.phase==='reunion'?ui(menu,'submit')+' · '+say(menu,g.story?.step===2?'time':g.story?.step===6?'year':g.story?.step===7?'month':'two'):g.story?.submitted?ui(menu,'locked'):g.story?.activated?ui(menu,'waiting'):ui(menu,'share')):undefined
 const panel=<GuideBar summary={stream?{title:status!,task:stream.task}:undefined} key={scope} {...{menu,target,task,read,onOpenCases}} topic={showLogic?topic:undefined}
    recorded={!!m&&g.inspected.length>0} showHelp={!!m||showLogic} locate={m?toggle:undefined} pinned={!!selected}
    progressed={solvedKey===scope&&!g.inspected.length}/>
 return {marker,task,atCase,panel,selected}
}

function reveal(target:string){
 const el=document.querySelector<HTMLElement>('[data-testid="'+target+'"]')
 if(!el||el.hidden)return
 // No click, submit, simulated key, focus transfer to the editor or network call.
 el.scrollIntoView({block:'center',inline:'nearest'})
 if(!matchMedia('(prefers-reduced-motion: reduce)').matches)
  el.animate([{outline:'3px solid #fff4aa',outlineOffset:'3px'},{outline:'2px solid #78efd9',outlineOffset:'1px'}],{duration:1100})
}
type BarProps=Omit<Context,'g'>&{
 summary?:{title:string;task:string}
 task:Task;topic?:number;read?:string[];locate?:()=>void;pinned?:boolean;showHelp?:boolean
 progressed?:boolean;recorded?:boolean;onOpenCases?:()=>void;post?:boolean
}
function GuideBar({task:t,menu:l,target,summary,topic,read=[],locate,pinned,showHelp,progressed,recorded,onOpenCases,post}:BarProps){
 const [page,open]=useState<0|1|2|3|4>(0)
 const [findFocus,setFindFocus]=useState(false)
 const text=(k:Line)=>say(l,k)
 const m=t.marker
 const jump=summary?undefined:t.target
 const help=page>0&&page!==4
 const steps=['where','ask','reason'] as const
 const toggle=(p:1|2|3|4)=>open(p===page?0:p)
 const review=()=>{
  const note=summary&&document.querySelector<HTMLElement>('#case .field-evidence .found,#case>.clue')
  if(!note){toggle(4);return}
  open(0)
  note.focus({preventScroll:true})
  note.scrollIntoView({block:'nearest'})
 }
 return <section lang={l} className="mg-bar" data-open={page!==0} data-testid={post?'post-task':'motion-task'} data-task={m?.id??t.kind} data-reach={m?.reach}
    onKeyDown={e=>{if(e.key==='Escape'&&page){e.stopPropagation();open(0)}}}>
  <div className="mg-body">
   {summary?<div className="mg-info" role="status"><b className="mg-title">{summary.title}</b>
     <strong data-testid="motion-instruction" lang={target}>{summary.task}</strong></div>:
   <div role="status" aria-atomic="true" className="mg-info">
    <span className="mg-title"><b>{t.done?'✓ ':progressed?'★ ':'▸ '}{progressed?text('prev'):text(recorded?'recorded':'next')}</b>
     {t.counter&&<span className="mg-count">{text('team')} {t.counter}</span>}
    </span>
    {m&&<span className="mg-where" lang={target}>{m.arrow} {t.kind==='toward'?'':m.label}</span>}
    <strong data-testid={post?'post-instruction':'motion-instruction'}>{findFocus&&!pinned&&m?.near?text('focusFind'):pinned&&m&&!m.near?text('pinned'):t.kind==='toward'&&m
      ?say(l,'toward',{mark:'\uFFFC'}).split('\uFFFC').map((s,i)=><span key={i}>{i>0&&<span lang={target}>{m.label}</span>}{s}</span>):t.text}</strong>
   </div>}
   <div className="mg-tools">
    {locate&&<button type="button" className="mg-find" data-testid="motion-find" aria-label={text(pinned?'cancel':'find')} aria-pressed={!!pinned}
      onFocus={e=>setFindFocus(e.currentTarget.matches(':focus-visible'))} onBlur={()=>setFindFocus(false)}
      onClick={e=>{
       locate()
       if(!pinned)return
       // Keyboard and assistive activation keep focus here. A mouse unpin
       // returns to the matching real action only. Never simulate a key or click.
       if(e.detail===0){setFindFocus(true);return}
       if(!m?.near||e.altKey||e.ctrlKey||e.metaKey||e.shiftKey)return
       const action=e.currentTarget.closest('#map')?.querySelector<HTMLButtonElement>('[data-testid=interact]:enabled')
       if(action&&action.dataset.target===(m.id==='npc'?'clerk':m.id)&&action.getClientRects().length)action.focus()
      }}>{pinned?'× ':'⌖ '}{text(pinned?'cancel':'find')}</button>}
    {jump&&<button type="button" data-testid="motion-go" onClick={()=>reveal(jump)}>{text('go')} ↓</button>}
    {showHelp&&<button type="button" data-testid={post?'post-guide-help':'motion-help'} aria-label={text(help?'close':'more')} aria-expanded={help} onClick={()=>open(help?0:1)}>？{text(help?'close':'more')}</button>}
    {!!read.length&&<button type="button" data-testid="motion-notes" aria-expanded={summary?undefined:page===4} onClick={review}>{text('notes')}</button>}
    {onOpenCases&&<button type="button" data-testid="motion-cases" onClick={onOpenCases}>{text('levels')}</button>}
   </div>
  </div>
  {page===4&&<div className="mg-detail"><b>{text('only')}</b>{read.map((x,i)=><p lang={target} key={i}>{x}</p>)}</div>}
  {page!==0&&page!==4&&<div className="mg-detail">
   {topic!==undefined&&<div className="mg-tabs">{steps.map((k,i)=>
    <button type="button" key={k} data-testid={'mg-level-'+(i+1)} aria-pressed={page===i+1} onClick={()=>open(i+1 as 1|2|3)}>{i+1} {text(k)}</button>)}</div>}
   {topic===undefined?<p>{text('movement')} {text('readFirst')}</p>:<p lang={target} data-testid="mg-tip">{guidance(topic,page,target)}</p>}
   <button type="button" className="mg-skip" onClick={()=>open(0)}>{text('skip')} ×</button>
  </div>}
 </section>
}

export function PostGuide({g,menu,target,stamp,cell,from,to,card}:Context&Parameters<typeof postTask>[2]){
 const r=g.post?.round
 const task=postTask(g,menu,{stamp,cell,from,to,card})
 // The live slip and Ribbon already identify the sender and receiver.
 if(task.kind==='postSeal'&&!r?.attempt)task.text=say(menu,'selectSeal',{from:from??''})
 return <GuideBar key={JSON.stringify([g.me,g.code,r?.id,r?.stage,r?.attempt,r?.ribbon?.batch])} post menu={menu} target={target}
   task={task} showHelp={!!r?.note} topic={r?.note?14:undefined}/>
}
