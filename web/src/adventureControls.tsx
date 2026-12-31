import {useLayoutEffect,useRef,useState,type PointerEvent,type ComponentProps} from 'react'
import {approach,floor,gap} from '../../shared/path.ts'
import type {GameState,Position} from '../../shared'
import {CaseEntry} from './CasePicker'
import {jump,useCopy,type Inbox} from './journey'
import './adventureControls.css'

type Mode='landscape'|'portrait'|'standard'
const phone=()=>{
 if(!matchMedia('(pointer:coarse)').matches)return 'standard'
 if(innerWidth>=500&&innerWidth>innerHeight&&innerHeight<=540&&innerWidth<=1100)return 'landscape'
 return innerWidth<600?'portrait':'standard'
}
const editing=()=>document.activeElement?.matches('input,textarea,select,[contenteditable=true]')||
 !!document.querySelector('dialog[open],[aria-modal=true],.coach-card:focus-within,.h1-options')
function alignField(){
 const field=document.querySelector('#map .h1-field')
 if(!field||editing())return
 const dy=field.getBoundingClientRect().top-parseFloat(getComputedStyle(document.body).paddingTop)
 if(Math.abs(dy)>1)window.scrollBy({top:dy,behavior:'instant'})
}
export function useAdventureMode(active:boolean){
 const [mode,change]=useState<Mode>(phone)
 const rotatedFromMap=useRef(false)
 useLayoutEffect(()=>{
  // Capture the previous view before a resize reflows the party strip.
  let width=innerWidth,height=innerHeight,viewingField=false
  function remember(){
   if(!active||width!==innerWidth||height!==innerHeight)return
   const field=document.querySelector('#map .h1-field')?.getBoundingClientRect()
   viewingField=!!field&&field.top<height*.65&&field.bottom>height*.45
  }
  function sync(){
   const next=phone()
   if(mode!==next){
    rotatedFromMap.current=viewingField&&!editing()
    change(next)
   }else{
    if(viewingField&&mode==='landscape'&&width!==innerWidth)alignField()
    width=innerWidth;height=innerHeight
    remember()
   }
  }
  remember()
  window.addEventListener('scroll',remember,{passive:true})
  window.addEventListener('resize',sync)
  sync()
  return ()=>{window.removeEventListener('scroll',remember);window.removeEventListener('resize',sync)}
 },[active,mode])
 useLayoutEffect(()=>{
  if(!active)return
  const root=document.documentElement
  root.dataset.h1Adventure=mode
  const map=document.getElementById('map')
  const rect=map?.getBoundingClientRect()
  if(mode==='landscape'&&rotatedFromMap.current)alignField()
  else if(rect&&rect.y<=40&&rect.y>-innerHeight*.6&&!editing())map?.scrollIntoView()
  rotatedFromMap.current=false
  // On keyboard close a send button can own focus after its input blurs.
  // Wait for the stage to reflow before checking the visible composer row.
  let frame=0
  const viewport=window.visualViewport
  function reveal(){
   cancelAnimationFrame(frame)
   frame=requestAnimationFrame(()=>{
    const node=document.activeElement
    if(!viewport||!node?.matches('[data-testid=answer],[data-testid=submit],[data-testid=chat],[data-testid=send]'))return
    const r=node.getBoundingClientRect(),safe=getComputedStyle(document.body)
    const top=viewport.offsetTop+parseFloat(safe.paddingTop)+8
    const bottom=viewport.offsetTop+viewport.height-parseFloat(safe.paddingBottom)-8
    if(r.bottom>bottom)window.scrollBy(0,r.bottom-bottom)
    else if(r.top<top)window.scrollBy(0,r.top-top)
   })
  }
  if(mode!=='standard'){
   viewport?.addEventListener('resize',reveal)
   document.addEventListener('focusin',reveal)
  }
  return ()=>{
   delete root.dataset.h1Adventure
   cancelAnimationFrame(frame)
   viewport?.removeEventListener('resize',reveal)
   document.removeEventListener('focusin',reveal)
  }
 },[active,mode])
 return active&&mode!=='standard'?mode:null
}

type Step=(x:number,y:number)=>void

// Secondary fingers do not reliably produce a compatibility click. Activate
// on a clean release, retaining native mouse, keyboard and assistive clicks.
function Key({act,...props}:ComponentProps<'button'>&{act:()=>void}){
 const touch=useRef<{id:number,x:number,y:number}|null>(null)
 const last=useRef(-Infinity)
 const cancel=(e:PointerEvent)=>{if(touch.current?.id===e.pointerId)touch.current=null}
 return <button {...props} type="button" onPointerDown={e=>{
  if(e.pointerType!=='touch'||touch.current)return
  e.preventDefault()
  touch.current={id:e.pointerId,x:e.clientX,y:e.clientY}
  e.currentTarget.setPointerCapture(e.pointerId)
 }} onPointerMove={e=>{
  const start=touch.current
  if(start&&start.id===e.pointerId&&Math.hypot(start.x-e.clientX,start.y-e.clientY)>14)cancel(e)
 }} onPointerCancel={cancel} onLostPointerCapture={cancel}
 onPointerUp={e=>{
  if(e.pointerType!=='touch')return
  last.current=performance.now()
  if(touch.current?.id!==e.pointerId)return
  cancel(e)
  if(e.currentTarget.contains(document.elementFromPoint(e.clientX,e.clientY)))act()
 }} onClick={e=>{
  if(!e.detail||performance.now()-last.current>700)act()
  else e.preventDefault()
 }}/>
}

function Pad({move,label}:{move:Step,label:string}){
 const handle=useRef<HTMLButtonElement>(null)
 const next=useRef(move)
 next.current=move
 const id=useRef<number|null>(null),timer=useRef(0)
 const vector=useRef({x:0,y:0})
 function stop(){
  const node=handle.current
  window.clearInterval(timer.current)
  timer.current=0
  const last=id.current
  if(last!==null)next.current(0,0)
  id.current=null
  if(last!==null&&node?.hasPointerCapture(last))node.releasePointerCapture(last)
  node?.style.removeProperty('--dx')
  node?.style.removeProperty('--dy')
  node?.removeAttribute('data-moving')
 }
 useLayoutEffect(()=>{
  const cancel=()=>{if(id.current!==null)stop()}
  const leave=(e:Event)=>{if(!(e.target instanceof Element&&handle.current?.contains(e.target)))cancel()}
  const events=['blur','pagehide','resize','scroll','mirai:open-social','mirai:open-profile']
  events.forEach(n=>window.addEventListener(n,cancel))
  document.addEventListener('visibilitychange',cancel)
  document.addEventListener('focusin',leave)
  document.addEventListener('click',leave,true)
  return ()=>{
   cancel()
   events.forEach(n=>window.removeEventListener(n,cancel))
   document.removeEventListener('visibilitychange',cancel)
   document.removeEventListener('focusin',leave)
   document.removeEventListener('click',leave,true)
  }
 },[])
 function follow(e:PointerEvent<HTMLButtonElement>){
  if(id.current!==e.pointerId)return
  const node=e.currentTarget,r=node.getBoundingClientRect()
  const x=e.clientX-r.x-r.width/2,y=e.clientY-r.y-r.height/2
  const length=Math.hypot(x,y)
  if(length<r.width*.12){
   if(timer.current)next.current(0,0)
   window.clearInterval(timer.current);timer.current=0
   node.style.removeProperty('--dx');node.style.removeProperty('--dy')
   node.removeAttribute('data-moving')
   return
  }
  vector.current={x:x/length,y:y/length}
  const radius=Math.min(length,r.width*.28),d=devicePixelRatio
  node.style.setProperty('--dx',Math.round(x/length*radius*d)/d+'px')
  node.style.setProperty('--dy',Math.round(y/length*radius*d)/d+'px')
  node.setAttribute('data-moving','')
  next.current(vector.current.x,vector.current.y)
  if(!timer.current){
   const tick=()=>{
    if(id.current===null||document.hidden||!node.hasPointerCapture(id.current)||document.querySelector('dialog[open],[aria-modal=true],.studio:not([hidden]),.coach-card:focus-within')){stop();return}
   }
   timer.current=window.setInterval(tick,112)
   tick()
  }
 }
 const release=(e:PointerEvent)=>{if(e.pointerId===id.current)stop()}
 return <button type="button" ref={handle} className="h1-pad" data-testid="adventure-stick" aria-label={label}
  onPointerDown={e=>{
   if(id.current!==null||e.button!==0)return
   // WebKit can otherwise focus the enclosing tabIndex=-1 article
   // after down, causing our outside-focus guard to release capture.
   e.preventDefault()
   e.currentTarget.focus({preventScroll:true})
   id.current=e.pointerId;e.currentTarget.setPointerCapture(e.pointerId);follow(e)
  }} onPointerMove={follow} onLostPointerCapture={release} onPointerUp={release} onPointerCancel={release}>
  <svg viewBox="0 0 40 40" shapeRendering="crispEdges" aria-hidden>
   <path fill="#15162bcc" d="M12 0h16v2h4v3h3v3h3v4h2v16h-2v4h-3v3h-3v3h-4v2H12v-2H8v-3H5v-3H2v-4H0V12h2V8h3V5h3V2h4z"/>
   <path fill="#937492" d="M12 2h16v2h4v3h2v3h2v3h2v14h-2v3h-2v3h-2v3h-4v2H12v-2H8v-3H6v-3H4v-3H2V13h2v-3h2V7h2V4h4z"/>
   <path fill="#343153" d="M12 4h16v2h3v3h2v3h2v3h1v10h-1v3h-2v3h-2v3h-3v2H12v-2H9v-3H7v-3H5v-3H4V15h1v-3h2V9h2V6h3z"/>
   <path fill="#ffde9f" d="M19 5h2v2h2v2h-6V7h2zM19 35h2v-2h2v-2h-6v2h2zM5 19v2h2v2h2v-6H7v2zM35 19v2h-2v2h-2v-6h2v2z"/>
  </svg><i/>
 </button>
}

type Props={guideText?:string;actionText:import("./interaction").ActionText,interact:(k:string)=>void,g:GameState,move:Step,inspect:(item:Position&{id:string})=>void,step:Step,inbox:Inbox}
export function AdventureControls({g,move,inspect,step,inbox,actionText:action,interact,guideText}:Props){
 const c=useCopy()
 const [menu,show]=useState(false)
 const me=g.players.find(p=>p.id===g.me)
 const slot=g.players.findIndex(q=>q.id===g.me)
 const dist=(p:Position)=>me?gap(approach(p,slot),floor(me)):Infinity
 const item=g.scene?.items.filter(i=>!g.inspected.includes(i.id)).sort((a,b)=>dist(a)-dist(b))[0]
 const target=g.phase==='station'||g.phase==='split'?item:undefined
 const near=!!action.key
 const heading=target&&me&&!near?['→','↘','↓','↙','←','↖','↑','↗'][
  (8+Math.round(Math.atan2(approach(target,slot).y-floor(me).y,approach(target,slot).x-floor(me).x)*4/Math.PI))%8
 ]:''
 const station=g.phase==='station',split=g.phase==='split'
 const waiting=station&&g.discovered!==g.players.length||split&&(g.ready.includes(g.me)||!g.voteRound&&(!g.story?.buttons.length||g.story.activated||g.story.submitted))
 const choose=split&&g.story?.buttons.length&&!g.story.activated
 const label=near?action.action:target?action.move:
  waiting?c('进度','Status','進度'):choose?c('机关','Switch','機關'):
  station?c('分头','Split','分頭'):split?c('汇合','Regroup','會合'):
  g.phase==='reunion'?c('解谜','Solve','解謎'):c('收藏','Collect','收藏')
 const objective=near?action.label:target?action.short:waiting?c('等伙伴','Waiting','等拍檔'):
  choose?c('和伙伴核对','Compare notes','同拍檔核對'):split?c('交换线索','Share clues','交換線索'):label
 const count=inbox.count()+inbox.count('')
 function primary(){
  if(action.key){interact(action.key);return}
  if(!target){jump('case');return}
  inspect(target)
 }
 const open=(place:'profile'|'social')=>{
  show(false)
  if(!window.dispatchEvent(new CustomEvent('mirai:open-'+place,{cancelable:true})))return
  if(place==='social'){jump('messages');return}
  const btn=document.querySelector<HTMLButtonElement>('[data-testid=profile]')
  if(btn?.getAttribute('aria-expanded')!=='true')btn?.click()
  btn?.scrollIntoView({block:'start'})
 }
 function pet(){
  const btn=document.querySelector<HTMLButtonElement>('#coach [data-testid=hint]')
  if(btn?.getAttribute('aria-expanded')!=='true')btn?.click()
  btn?.scrollIntoView({block:'start'})
 }
 return <div className="h1-controls" onKeyDown={e=>{if(e.key==='Escape')show(false)}}>
  <Key className="h1-more" data-testid="adventure-menu" aria-expanded={menu} aria-label={c('更多操作','More actions','更多操作')} act={()=>show(!menu)}><i/></Key>
  <Key className="h1-objective" data-testid="adventure-notes" act={()=>jump('case')}>
   <b lang={me?.target}>{action.label??target?.label??g.scene?.title}</b><span>{near?'E · '+label:guideText??objective}</span>
  </Key>
  <span className="h1-turn" aria-live="polite">{near?<bdi lang={me?.target}>{action.label}</bdi>:action.short}</span>
  {menu?<div className="h1-options">
   {g.cases&&!g.cases.vote&&phone()==='landscape'&&<CaseEntry menu={document.documentElement.lang as import('../../shared').Language} id="cases-mobile"/>}
   <button onClick={()=>open('social')}>{c('社交','Social','社交')}</button>
   <button onClick={()=>open('profile')}>{c('我的','Profile','我嘅')}</button>
   <button onClick={()=>{show(false);jump('h1-nav')}}>{c('队伍','Party','隊伍')}</button>
   <div>{['←','↑','↓','→'].map((v,i)=><button key={v} onClick={()=>step([-1,0,0,1][i],[0,-1,1,0][i])}>{v}</button>)}</div>
  </div>:<Pad move={move} label={c('拖动行走，也可在更多中点方向','Drag to walk. More has arrow buttons.','拖動行路，亦可喺更多撳方向')}/>}
  <Key className="h1-chat" data-testid="adventure-chat" act={()=>document.querySelector<HTMLButtonElement>('#case [data-testid=exchange]')?.click()}>
   <i/>{c('消息','Chat','訊息')}{count>0&&<strong>+{count}</strong>}
  </Key>
  <Key className="h1-pet" data-testid="adventure-pet" act={pet}>{c('问伙伴','Ask pet','問寵物')}</Key>
  <Key key={action.key||"route"} className="h1-action" data-target={action.key||undefined} aria-label={label+(action.label?" · "+action.label:target?" · "+target.label:"")} data-testid="adventure-action" act={primary}>
   {heading?<b className="h1-bearing">{heading}</b>:<svg aria-hidden viewBox="0 0 16 16" shapeRendering="crispEdges">
    <path fill="#53273c" d={target?'M4 1h6v1h2v2h1v6h-1v1h1v1h2v3h-3v-2h-1v-1h-1v1H4v-1H2v-2H1V4h1V2h2z':'M2 1h11v2h2v12H2z'}/>
    <path fill="#8de1cf" d={target?'M4 3h6v1h1v6h-1v1H4v-1H3V4h1z':'M4 3h7v2h2v8H4z'}/>
    <path fill="#fff3cd" d={target?'M5 4h3v1H6v2H4V5h1z':'M5 6h7v2H5zM5 10h5v1H5z'}/>
   </svg>}{label}
  </Key>
 </div>
}
