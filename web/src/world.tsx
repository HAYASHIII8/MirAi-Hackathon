import {TravelNote} from './TravelNote'
import {ActorSprite} from './ActorSprite'
import {useClerk,useWalker,useWalk} from './walk'
import {interaction} from './interaction'
import './walk.css'
import {useSwitchPair} from './SwitchPair'
import {useMotionGuide,type GuideHooks} from './motion/Guide'
import {say} from './motion/words'
import {waitLine} from './motion/state'
import {anchor,wire} from '../../shared/path.ts'
import {AfterSwitch} from './AfterSwitch'
import {AnswerTurn} from './AnswerTurn'
import {CaseEntry,Departure} from './CasePicker'
import {caseWords} from './caseWords'
import {Mantel} from './gallery/miniatures'
import {useHub,partyName} from './Hub'
import {Notice,useCopy,jump} from './journey'
import {Nameplate} from './nameplate'
import {ui as coachLabels} from './coachLines'
import {tidalPost} from './coachModel'
import {CasePet,CoachScope,opportunity} from './Coach'
import {PracticeTip} from './Editor'
import {menu5} from '../../shared/ui5'
import {Stage,Guide} from './stage'
import {useRibbon,Ribbon} from './Ribbon'
import {useState,useEffect,useRef,useLayoutEffect,useMemo} from 'react'
import {Actions,Interactions,Party,Seats,poseStyle,PoseLayer} from './living'
import {useDecor} from './decor'
import {type GameState,type Player,type Profile,type Position,type Mode,type Ending} from '../../shared/index.ts'
import {Backdrop} from './H1Backdrop'
import {Sprite} from './art'
import {People} from './social'
import {Chat} from './chat'
import {catName,type Prefs} from './main'
import {forbidden,type Session,type T} from './session'

import {PostOffice} from './post'
import {ReadyTrip} from './ReadyTrip'
import {WallPost} from './post-art'
import {AdventureControls,useAdventureMode} from './adventureControls'
import {progressOf,ui} from './motion/field'
import {FieldExchange,useFieldDestination,useFieldSigns} from './motion/fieldView'
import './motion/field.css'
import './r2Bridge.css'
type Props=GuideHooks&{menu:Profile['target'],remembered:boolean,state:GameState,s:Session,t:T,prefs:Prefs,profile:Profile}
function Stick({step,label}:{step:(dx:number,dy:number)=>void,label:string}){
 const move=useRef(step)
 move.current=step
 const pointer=useRef<number|null>(null)
 const handle=useRef<HTMLButtonElement>(null)
 const halt=()=>{
  const id=pointer.current,node=handle.current
  if(id===null)return
  pointer.current=null
  if(node?.hasPointerCapture(id))node.releasePointerCapture(id)
  move.current(0,0)
 }
 const release=(e:{pointerId:number})=>{if(e.pointerId===pointer.current)halt()}
 useEffect(()=>{
  const leave=(e:FocusEvent)=>{if(e.target!==handle.current)halt()}
  document.addEventListener('focusin',leave)
  window.addEventListener('resize',halt)
  window.addEventListener('blur',halt)
  document.addEventListener('visibilitychange',halt)
  window.addEventListener('pagehide',halt)
  return()=>{halt();document.removeEventListener('focusin',leave);window.removeEventListener('resize',halt);window.removeEventListener('blur',halt);document.removeEventListener('visibilitychange',halt);window.removeEventListener('pagehide',halt)}
 },[])
 return <button ref={handle} type="button" className="stick" aria-label={label}
   onPointerDown={e=>{
     if(pointer.current!==null||e.button!==0)return
     e.preventDefault()
     e.currentTarget.focus({preventScroll:true})
     pointer.current=e.pointerId
     e.currentTarget.setPointerCapture(e.pointerId)
   }}
   onPointerMove={e=>{
     if(pointer.current!==e.pointerId||!e.currentTarget.hasPointerCapture(e.pointerId))return
     const r=e.currentTarget.getBoundingClientRect()
     const x=e.clientX-r.left-r.width/2,y=e.clientY-r.top-r.height/2
     const length=Math.hypot(x,y)
     if(length<6)move.current(0,0)
     else move.current(x/length,y/length)
   }} onLostPointerCapture={release} onPointerCancel={release} onPointerUp={release}>✥</button>
}
const cell=(n:number)=>'calc(var(--u) * '+Math.round(n)+')'
const clamp=(x:number)=>Math.min(100,Math.max(0,x))
const point=({x,y}:Position)=>({left:cell((6+x*.88)*3.6),top:cell((12+y*.82)*2.1)})
const distance=(a:Position,b:Position)=>Math.hypot(a.x-b.x,a.y-b.y)

function Traveller({p,g,walk,close}:{p:Player;g:GameState;walk:ReturnType<typeof useWalk>;close:boolean}){
 const pose=poseStyle(g,p.id)
 const self=p.id===g.me
 const node=useWalker(p,self,walk.driver,walk.walls)
 return <div ref={node} className={['walker',pose.kind,pose.side,self?'self':''].join(' ')}>
 <Nameplate name={p.name} self={self}/><ActorSprite actorKey={p.id} n={p.avatar} look={p.look}/><PoseLayer kind={pose.kind}/><div className={'pet '+(close?'play':'')} style={{animation:'none'}}><ActorSprite actorKey={p.id} n={p.cat} look={p.look} cat/>{close&&<i>♥</i>}</div></div>
}

// Only the editor is keyed by ballot. Its state cannot outlive its own node;
// the tally, ending selection and chat stay mounted on a retry.
function AnswerField({t,focus,composing}:{
 t:T;focus:{current:boolean};composing:{current:HTMLInputElement|null}
}){
 const [answer,write]=useState('')
 const field=useRef<HTMLInputElement>(null)
 const finish=(e:{currentTarget:HTMLInputElement})=>{
  if(composing.current===e.currentTarget)composing.current=null
 }
 useLayoutEffect(()=>{
  const node=field.current!
  if(focus.current&&document.activeElement===document.body)node.focus({preventScroll:true})
  focus.current=false
  return ()=>{
   focus.current=document.activeElement===node
   if(composing.current===node)composing.current=null
  }
 },[focus,composing])
 return <input ref={field} name="combination" data-testid="answer" autoComplete="off" placeholder={t('输入密码','Enter combination')} value={answer} required maxLength={32} onChange={e=>write(e.target.value)}
  onCompositionStart={e=>composing.current=e.currentTarget} onCompositionEnd={finish} onBlur={finish}
  onKeyDown={e=>{if(e.key==='Enter'&&(e.repeat||e.nativeEvent.isComposing||e.keyCode===229))e.preventDefault()}}/>
}

// WebKit can focus a shortcut underneath the sticky title after tabbing back
// from the walking pad. Only repair that focus transition, never track scroll.
function revealHomeKey(el:EventTarget){
 if(!(el instanceof HTMLElement)||!el.matches('.field-depart button,.field-pad button,.field-depart select'))return
 requestAnimationFrame(()=>{
  if(document.activeElement!==el||document.querySelector('dialog[open]'))return
  const heading=document.querySelector('#map .field-head')
  const dock=document.querySelector('.hub-dock')
  const top=heading&&getComputedStyle(heading).position==='sticky'?heading.getBoundingClientRect().height+6:6
  const bottom=dock&&dock.getBoundingClientRect().width>innerWidth/2?dock.getBoundingClientRect().top-6:innerHeight-6
  const rect=el.getBoundingClientRect()
  const dy=rect.top<top?rect.top-top:rect.bottom>bottom?rect.bottom-bottom:0
  if(dy)window.scrollBy({top:dy,behavior:'instant'})
 })
}
export function World(props:Props){
 const {state:g,s,t,prefs,profile}=props
 const {send}=s
 const {scene,phase,players,story}=g
 const lobby=phase==='lobby',home=phase==='home'
 const hub=useHub()
 const mobile=useAdventureMode(hub.page==='game'&&!lobby&&!home)
 const [leaving,confirmLeave]=useState(false)
 const engaged=g.poses?.some(p=>p.actor===g.me||p.partner===g.me)
 const {stamp,choose:chooseSeal}=useRibbon(story?.ribbon)
 const round=JSON.stringify([g.me,g.walk,g.code,g.channel,g.phase,story?.step,g.party?.revision,story?.ribbon?.batch])
 const [choice,rememberChoice]=useState<{round:string;button:number}>()
 const chosen=choice?.round===round?choice.button:-1
 const machine=useSwitchPair(g,s.switchTime,chosen)
 useLayoutEffect(()=>{
  if(story?.submitted&&story.myButton!==undefined)rememberChoice({round,button:story.myButton})
 },[story?.submitted,story?.myButton,round])
 const [npc,talk]=useState(false)
 const [memory,recall]=useState('')
 const decor=useDecor(g,t,send,recall)
 const [code,setCode]=useState(()=>new URLSearchParams(location.search).get('code')?.slice(0,6).toUpperCase()??'')
 const [size,setSize]=useState<2|3|4>(2)
 const mode=g.cases?.plan.mode??'quick',plan=g.cases?.plan.id
 const [changingPlan,changePlan]=useState<string>()
 const awaitingPlan=!!changingPlan&&changingPlan===g.cases?.ticket
 useEffect(()=>{changePlan(undefined)},[g.cases?.ticket,s.error,s.status])
 const progress=progressOf(g,props.menu)
 const {practice}=progress
 const proposal=g.cases?.vote
 const waiting=g.cases?.team.filter(id=>proposal&&!proposal.yes.includes(id))??[]

 const marksReady=phase==='split'&&story&&g.inspected.includes('switch')&&g.inspected.includes('note')
 const haveReceipt=chosen>=0&&!!story?.buttons[chosen]
 const pickerText=caseWords(props.menu).t
 // Transfer existing edit focus only within this seat and question, never on arrival.
 const answerFocus=useMemo(()=>({current:false}),[g.me,g.channel,g.code,g.mode,phase,g.chapter,story?.step,g.party?.revision])
 const composing=useRef<HTMLInputElement|null>(null)
 const [ending,end]=useState<Ending>('garden')
 const me=players.find(p=>p.id===g.me)
 const online=players.filter(p=>p.online)
 const preparedCount=online.filter(p=>g.prepared.includes(p.id)).length
 const prepared=g.prepared.includes(g.me)
 const ready=g.ready.includes(g.me)
 const key=[g.code,g.channel,phase,g.chapter,story?.step,g.party?.revision,g.answerRound].join('/')
 const c=useCopy()
 const {inbox,page}=hub
 const active=page==='game'
 const discover=useFieldDestination(g,key,active)
 useFieldSigns(active&&phase==='split',key+profile.target)
 useEffect(()=>{if(!active)confirmLeave(false)},[active])
 const items=scene?.items??[]
 const walk=useWalk({g,active:active&&s.status==='online'&&!!me?.online&&!decor.label,send,discover,
   recall},s.status)
 const {driver}=walk
 const actionText=interaction(props.menu,g,walk.ready,decor.names)
 useEffect(()=>{
  if(s.clerk?.walk&&s.clerk.walk===g.walk){
   talk(v=>!v)
   if(mobile)jump('case')
  }
 },[s.clerk])
 const next=items.find(q=>q.id===walk.ready&&!g.inspected.includes(q.id))??items.find(q=>!g.inspected.includes(q.id))
 const focus=walk.ready==='clerk'&&!npc?'npc':next?.id
 const guide=useMotionGuide({g:scene?{...g,scene:{...scene,items:items.map(q=>({...q,...wire(driver.approachItem(q))}))}}:g,
  menu:props.menu,target:profile.target,stamp,active,online:s.status==='online',
  onGuideMarker:driver.guide,
  progress:{...props.progress,interaction:focus?{id:focus,reach:!me?'unknown':(walk.ready===focus||focus==='npc')?'near':'far'}:undefined,
   canRegroup:!!g.voteRound,waitingFor:g.investigating,signedIds:story?.missing?g.players.filter(q=>!story.missing!.includes(q.id)).map(q=>q.id):undefined}})
 const clerk=useClerk(!home&&!lobby&&active)
 const {inspect,step}=driver
 useLayoutEffect(()=>{if(decor.label)driver.cancel()},[decor.label,driver])
 useEffect(()=>{confirmLeave(false);talk(false);recall('')},[key])
 useEffect(()=>{
   if(!active)return
   const onKey=(e:KeyboardEvent)=>{
     if(e.isComposing||e.keyCode===229||document.querySelector('dialog[open],[aria-modal=true]')||(e.target as Element)?.closest('.travel-note,.studio,.profile-access,.tidal,.tidal-entry,.coach-card,.coach-trigger,.chat,.case-entry,.case-book,form,[contenteditable=true],dialog,[role=dialog]')||e.altKey||e.metaKey||e.ctrlKey||/INPUT|TEXTAREA|SELECT/.test((e.target as Element)?.tagName))return
     // Keep keyboard focus on Locate, including Enter/Space activation.
     // Only an active pin matching this seat's settled target admits E.
     const el=e.target instanceof Element?e.target:null
     if(el?.closest('.mg-bar')){
       const selected=guide.selected==='npc'?'clerk':guide.selected
       if(!el.closest('[data-testid=motion-find][aria-pressed=true]')||!selected||
         selected!==walk.ready||e.key.toLowerCase()!=='e'||e.repeat)return
     }
     const d:Record<string,[number,number]>={w:[0,-1],a:[-1,0],s:[0,1],d:[1,0],arrowup:[0,-1],arrowdown:[0,1],arrowleft:[-1,0],arrowright:[1,0]}
     const dir=d[e.key.toLowerCase()]
     if(home&&decor.key(e,dir))return
     if(dir){e.preventDefault();if(!e.repeat)driver.key(e.key.toLowerCase(),true)}
     if(e.key==='Escape')driver.cancel()
     if(e.key.toLowerCase()==='e'&&me&&!e.repeat&&!decor.label){
       e.preventDefault()
       driver.interact(walk.ready)
     }
   }
   window.addEventListener('keydown',onKey)
   return()=>window.removeEventListener('keydown',onKey)
 })
 const gift=g.souvenirs.find(o=>o.id===memory)
 const lesson:T=(zh,en)=>menu5(profile.target,zh,en)
 const title=lobby?t('星灯大厅','Starlight lobby'):home?t('我们的家','Our home'):scene?.title
 const partner=(id?:string)=>{
   const name=g.roster?.find(p=>p.id===id)?.name
   return id?partyName(g,id,name):name
 }
 const revision=g.party?.revision
 const pending=phase==='split'&&!g.voteRound?(
  scene?.items.some(i=>!g.inspected.includes(i.id))?t('请先调查本房的线索。','Inspect your clue first.'):
  story&&!story.activated&&!story.submitted?t('交换证词、标记和印记后一起开锁。','Trade clues, marks and seals to unlock together.'):
  say(props.menu,waitLine(g))
 ):undefined
 const thread=active&&g.mode==='story'&&story&&!practice
 const travel=thread&&<TravelNote key={key} step={story.step} chapter={g.chapter} menu={props.menu}
  target={profile.target} practice={!!practice} finished={phase==='solved'}/>
 const offerTravel=(phase==='station'||phase==='split')&&items.some(o=>!g.inspected.includes(o.id))
 const action=phase==='station'?t('分头搜证','Split up'):phase==='split'?t('投票汇合','Regroup'):t('收藏并回家','Collect & return')
 const [postVisible,setPostVisible]=useState(false)
 useEffect(()=>{setPostVisible(!!g.post?.round?.selected)},[g.code,phase,g.post?.round?.selected?g.post.round.id:''])
 useLayoutEffect(()=>{end('garden')},[g.channel])
 const post=home&&postVisible&&g.post?.round?.stage==='map'&&g.post.round.note?g.post.round:undefined
 const coach=post?tidalPost(profile.target):opportunity(g,profile.target)
 const together=(g.roster??players).some(p=>p.id!==g.me&&p.online&&g.hearing?.recipients.includes(p.id)&&(!post||post.joined.includes(p.id)))
 return <CoachScope {...coach} menu={props.menu} owner={g.me} remembered={props.remembered} epoch={post?.id??key} postAttempt={post?.attempt}
  collaborative={!lobby&&phase!=='solved'&&s.status==='online'&&together}
  pet={{cat:profile.cat,look:profile.look,name:catName(profile,prefs,lesson),tone:prefs.tone}}
  inspected={phase==='split'&&g.inspected.length>0}
  clue={home||lobby||coach.scene==='tidal'?undefined:{support:Number(prefs.support)||1,ask:level=>send({type:'hint',level}),response:s.hint}}>
 <div className="game-skips" id="h1-nav" tabIndex={-1}>
  <a href="#map">{t('探索','Explore')}</a><a href="#case">{t('冒险','Adventure')}</a>
  <a href="#messages">{t('消息','Messages')}</a>
  {!home&&!lobby&&<a href="#coach">{t('问伙伴','Ask pet')}</a>}
 </div>
 <Party {...{g,t,send}}/>
 <Seats {...{g,t,send}}/>
 {home&&engaged&&<Interactions {...{g,t,send:driver.send}}/>}
 <div className="layout field-layout"><article id="map" onFocusCapture={home?e=>revealHomeKey(e.target):undefined} tabIndex={-1} data-h1-view={mobile??undefined}>
 <div className="field-head">
  <div className="field-heading">
   <h2 lang={home||lobby?props.menu:profile.target}>{title}</h2>
   {lobby?<small>{t('在线','Online')} · {players.length}</small>:phase!=='solved'&&<small data-testid="field-progress" className="field-progress">
    {progress.current&&<b>{progress.current}</b>}
    {home&&progress.total&&<span>{progress.total}</span>}
    {home&&mode==='story'&&progress.upcoming&&<span>{progress.upcoming}</span>}
    {!home&&!story&&<b>{pickerText(g.mode==='dynamic'?'dynamic':'quick')}</b>}
   </small>}
  </div>
  {!lobby&&g.cases&&!proposal&&mobile!=='landscape'&&<CaseEntry menu={props.menu}/>}
 </div>
 {proposal&&<div role="status" className="field-vote" data-testid="field-vote">
  <strong>{pickerText('alert')} · {proposal.yes.length}/{g.cases!.team.length}</strong>
  {proposal.yes.includes(g.me)?<span>{ui(props.menu,'awaiting')}　{waiting.map(id=><bdi key={id}>{partner(id)} </bdi>)}</span>:ui(props.menu,'proposal')}
 </div>}
 {lobby?<section className="field-arrive" aria-label={t('约上语伴','Find a partner')}>
 <div className="field-create"><button className="primary" data-testid="create" onClick={()=>send({type:'create'})}>{t('创建家园','Create home')}</button>
 <select aria-label={t('人数','Players')} disabled={g.matching} value={size} onChange={e=>setSize(+e.target.value as 2|3|4)}>{[2,3,4].map(n=><option key={n} value={n}>{n}{t(' 人',' players')}</option>)}</select>
 <button data-testid="match" onClick={()=>send(g.matching?{type:'cancelMatch'}:{type:'match',size})}>{g.matching?t('匹配中 · 取消','Matching · Cancel'):t('随机匹配','Random match')}</button></div>
 <form className="field-join" onSubmit={e=>{e.preventDefault();send({type:'join',code})}}><input className="grow" data-testid="code" value={code} placeholder={t('6 位房间码','6-character code')} required pattern="[A-Z0-9]{6}" maxLength={6} onChange={e=>setCode(e.target.value.toUpperCase())}/><button data-testid="join">{t('加入家园','Join home')}</button></form>
 </section>:home?<section className="field-depart">
 <Departure g={g} menu={props.menu}/><div className="row departure"><select data-testid="mode" value={mode} disabled={!g.cases?.canPlan||awaitingPlan} onChange={e=>{if(g.cases&&send({type:'case',op:'plan',ticket:g.cases.ticket,mode:e.target.value as Mode}))changePlan(g.cases.ticket)}}><option value="quick">{t('教学快演','Tutorial')}</option><option value="story">{pickerText('story')}</option><option value="dynamic">{t('动态案件','Dynamic case')}</option></select>
 {!g.party&&<button data-testid="ready" disabled={!g.cases?.canPlan||awaitingPlan} aria-pressed={prepared} onClick={()=>send({type:'ready',ready:!prepared,plan})}>{prepared?t('已准备','Ready ✓'):t('准备','Ready')} {preparedCount}/{online.length}</button>}
 <button className="primary" data-testid="start" disabled={awaitingPlan||!g.cases?.canPlan||g.post?.busy||!!g.party||online.length<2||preparedCount!==online.length} onClick={()=>send({type:'start',mode,plan})}>{t('出发','Depart')} →</button>
 {proposal?null:g.readyOffer&&!awaitingPlan?<ReadyTrip key={g.readyOffer+mode} players={online} prepared={g.prepared} t={t}
   depart={()=>send({type:'start',mode,plan,readyOffer:g.readyOffer})}/>:!g.party&&!g.post?.busy&&online.length>=2&&
   <small data-testid="trip-status" role="status">{preparedCount===online.length
    ?c('人齐了，一起出发！','Everyone is ready. Depart together!','齊人喇，一齊出發！')
    :!prepared?online.length===2
     ?c('两人都准备好就能出发。','Tap Ready to set off together.','兩個都準備好就出得發。')
     :c('想同行就点「准备」，也可以留在家。','Tap Ready to join, or stay home.','想同行就撳「準備」，亦可以留喺屋企。')
    :c('已准备，等伙伴一起出发。','Ready. Waiting for your party.','準備好喇，等拍檔一齊出發。')}</small>}
 </div>

 {!proposal&&!g.party&&(g.post?.busy||online.length<2)&&<small className="field-callout">{guide.task.text}</small>}
 <div className="field-home-links"><PostOffice key={g.code} g={g} s={s} ui={props.menu} target={profile.target} visible={postVisible} open={setPostVisible}/> <button className="home-mail" type="button" data-testid="home-mail" onClick={()=>jump('messages')}>{c('家园消息','Home chat','家園訊息')}<Notice inbox={inbox}/></button>
</div>
 </section>:!guide.atCase&&guide.panel}
 <div className="h1-field">
 <Stage landscape={mobile==='landscape'} onClick={e=>{
   const r=e.currentTarget.getBoundingClientRect()
   const px=(e.clientX-r.left)/r.width*100
   const y=(e.clientY-r.top)/r.height*100
   if(home&&decor.label)decor.position({x:clamp((px-6)/.88),y:clamp((y-12)/.82)})
   else driver.spot({x:px*3.6,y:y*2.1})
 }}>
 <Backdrop storyChapter={g.mode==='story'?g.chapter:undefined} hasPost={home&&g.post?.wall!==undefined} memories={g.souvenirs.length} phase={phase} room={g.room} theatre={!home&&!lobby&&g.mode!=='story'&&g.chapter===2}/>
 {home&&g.gallery?.featured&&<Mantel item={g.gallery.featured}/>}
 {home&&g.post?.wall!==undefined&&<WallPost route={g.post.wall}/>}
 {home&&decor.props(point,driver.visit)}
 {players.filter(p=>p.online&&!s.blocked.includes(p.id)).map(p=>{
 const close=players.some(q=>q.id!==p.id&&q.online&&distance(p,q)<10)
 return <Traveller key={walk.scope+p.id} {...{g,p,walk,close}}/>})}
 {!lobby&&!home&&<button className="npc" {...guide.marker({id:'npc',label:lesson('值班员','Clerk')})} onClick={e=>{e.stopPropagation();driver.npc()}}><ActorSprite ref={clerk} actorKey="clerk" n={3}/><Nameplate name={lesson('值班员','Clerk')+' · ?'}/></button>}
 {items.map(item=><button lang={profile.target} className="marker" data-plate={Math.round(anchor(item).x)} {...guide.marker(item)} aria-pressed={g.inspected.includes(item.id)} key={item.id} data-testid={'item-'+item.id} style={point(item)} onClick={e=>{e.stopPropagation();inspect(item)}}>{phase==='split'&&story&&item.id==='switch'&&machine.map}{g.inspected.includes(item.id)?'✓':guide.task.marker?.id===item.id?(guide.task.marker.near?'◎':'⌖'):'✦'} {item.label}</button>)}
 </Stage>
 {mobile&&<AdventureControls key={key+mobile} guideText={guide.task.marker?guide.task.text:undefined} g={g} actionText={actionText} interact={driver.interact} move={driver.steer} step={step} inspect={inspect} inbox={inbox}/>}
 {!mobile&&<div className="row directions">{(decor.label||!lobby&&!home)&&<small>{decor.label?t('点击或方向键预览','Tap or use arrows to preview')+' · '+decor.label:actionText.help}</small>}
  {!decor.label&&actionText.key&&<button type="button" key={actionText.key} className="primary near-action" data-testid="interact" data-target={actionText.key} onClick={e=>{
    if(e.detail>1)return
    driver.interact(actionText.key)
  }}><kbd>E</kbd> {actionText.action} · <bdi lang={profile.target}>{actionText.label}</bdi></button>}
 <div className="field-pad" role="group" aria-label={ui(props.menu,'move')}>{!decor.label&&<Stick step={driver.steer} label={t('拖动行走','Drag to walk')}/>}
 {decor.controls??['←','↑','↓','→'].map((v,i)=><button key={v} onClick={()=>step([-1,0,0,1][i],[0,-1,1,0][i])} >{v}</button>)}</div></div>}
 </div>
 <section className="panel" id="case" tabIndex={-1} data-checked={!!story?.activated}>
 {guide.atCase&&phase!=='solved'&&guide.panel}
 {phase==='solved'&&<div className="field-result" data-testid="field-result">
   <div className="field-stamp" aria-hidden="true">✓</div>
   <div><strong>{practice?pickerText('done'):progress.current||pickerText('done')}</strong>
   {story&&<div data-testid="field-progress" className="field-progress"><b>{progress.total}</b><span>{practice?progress.current:progress.upcoming}</span></div>}
   {!practice&&items[0]&&<p lang={profile.target}>✦ {items[0].label}</p>}</div>
 </div>}
 {phase==='solved'&&travel}
 {lobby&&<div className="row tutor"><Sprite n={profile.cat} look={profile.look} cat/><PracticeTip target={profile.target} t={t}/></div>}
 {lobby?null:home?<>
 <div className="home-tools">
 {!post&&<CasePet/>}
 {!engaged&&<Interactions {...{g,t,send:driver.send}}/>}
 </div>
 {g.souvenirs.length>0&&<p className="souvenir">{c('上次带回','Last keepsake','上次帶返嚟')} · <span lang={profile.target}>{g.souvenirs.at(-1)?.name}</span></p>}
 <h3>{t('共同装修','Decorate together')}</h3>
 {decor.palette}
 <Actions {...{g,t,send:driver.send}} names={decor.names} select={decor.select}/>
 {memory&&<button onClick={()=>recall('')}>{[gift?.name,gift?.partners?.join(' + '),gift?.earnedAt&&new Date(gift.earnedAt).toLocaleDateString(profile.target),gift?.memory].filter(Boolean).join(' · ')} ×</button>}
 {gift?.signed&&<button data-testid="remove-signature" onClick={()=>send({type:'removeSignature',id:gift.id})}>{t('从这件纪念品移除我的署名','Remove my name from this keepsake')}</button>}
 {g.souvenirs.length>0&&<small>{t('章节进度已保存 · 选择纪念品后点墙面','Progress saved · Select a keepsake and tap a wall')}</small>}
 {g.review&&<p>{coachLabels.serverReview[props.menu]} · <span lang={profile.target}>{g.review}</span></p>}</>:<>
 {practice&&<small data-testid="case-practice">{pickerText('practice')}</small>}
 {phase==='solved'?story?.ending&&<h3 lang={profile.target}>{story.ending}</h3>:(!guide.atCase||!story)&&<h3 lang={profile.target}>{scene?.task}</h3>}
 {offerTravel&&travel}
 {g.personalNote&&<p className="clue">{t('本轮个人记录','Your current note')} · <span lang={profile.target}>{g.personalNote}</span></p>}
 {npc&&<p lang={profile.target}>{lesson('值班员：请先查看发光的标记，再向同伴确认你读到的内容。','Clerk: Check the glowing marker and compare what you read with your partner.')}</p>}
 {g.inspected.length>0&&<div className="field-evidence">{items.filter(i=>g.inspected.includes(i.id)).map(i=><p lang={profile.target} className="clue found" id={'found-'+i.id} tabIndex={-1} key={i.id}><b>{i.label}</b><span> · {i.text}</span></p>)}</div>}
 {guide.task.marker&&g.inspected.length>0&&<button type="button" className="mg-return" data-testid="motion-return" onClick={()=>jump('map')}>↑ {say(props.menu,'recorded')} · <span lang={profile.target}>{guide.task.marker.label}</span></button>}
 {phase==='station'&&!g.inspected.length&&<small>{actionText.tutorial}</small>}
 {phase==='split'&&story?.ribbon&&(story.relayOnly||!story.activated&&marksReady)&&<Ribbon signal={items.find(x=>x.id==='switch')?.text} relayOnly={story.relayOnly} lang={profile.target} from={partner(story.from)} to={partner(story.to)} view={story.ribbon} stamp={stamp} choose={chooseSeal}/>}
 {phase==='split'&&story&&(marksReady||story.activated||story.submitted)&&<div className="field-marks" data-fixed={!!(story.activated||story.submitted)} data-testid="motion-marks">{story.activated&&<AfterSwitch g={g} known={haveReceipt} menu={props.menu} to={partner(story.to)} title={t('机关已激活','Activated')}>{machine.row}</AfterSwitch>}{story.buttons.map((label,button)=>story.activated&&chosen!==button||story.submitted&&story.myButton!==button?null:<button lang={profile.target} data-testid={'activate-'+button} data-switch-confirmed={story.activated&&chosen===button||undefined} aria-label={profile.target==='ja'?'記号 · '+label:undefined} key={button} aria-pressed={story.submitted&&story.myButton===button} disabled={story.activated||story.submitted||stamp===undefined||g.inspected.length<items.length} onClick={()=>{rememberChoice({round,button});send({type:'activate',step:story.step,button,revision,stamp,batch:story.ribbon?.batch})}}>{(story.activated&&chosen===button||story.submitted&&story.myButton===button)?'✓ ':''}{label}</button>)}</div>}
 <FieldExchange inbox={inbox}/>
 {phase==='reunion'?<form className="row" onSubmit={e=>{e.preventDefault()
  const field=e.currentTarget.elements.namedItem('combination')
  if(!(field instanceof HTMLInputElement)||!field.isConnected||composing.current===field||!field.value||forbidden(field.value))return
  send({type:'answer',answer:field.value,revision,answerRound:g.answerRound,...(story?.step===11?{ending}:{})})
 }}>
 {story&&<AnswerTurn g={g} menu={props.menu}/>}
 <AnswerField key={JSON.stringify([g.me,g.channel,g.mode,key])} t={t} focus={answerFocus} composing={composing}/>
 {story?.step===11&&<select data-testid="ending" value={ending} onChange={e=>end(e.target.value as Ending)}><option value="garden">{lesson('花园','Garden')}</option><option value="station">{lesson('车站','Station')}</option></select>}
 <button className="primary" data-testid="submit">{t('验证','Unlock')}</button></form>:
 pending?<small role="status" data-testid="clue-wait" className="field-wait">{!marksReady&&!story?.activated?pending:
  <>{ui(props.menu,'roster')} {g.cases?.current?g.cases.stops[g.cases.current]?.stop?.count??0:g.inspected.length?1:0}/{g.party?.size}
   {story&&g.cases?.current&&<> · {ui(props.menu,'device')} {g.cases.stops[g.cases.current]?.stop?.activated??0}/{g.party?.size}</>}</>}</small>:
 <button className="primary" data-testid={phase==='station'?'split':phase==='split'?'reunite':'home'} disabled={phase==='station'?g.discovered!==players.length||players.length<2:phase==='split'&&ready} onClick={()=>send(phase==='split'?{type:'reunite',revision,voteRound:g.voteRound}:{type:phase==='station'?'split':'home'})}>{practice&&phase==='solved'?pickerText('back'):action}{phase==='split'?' · '+g.ready.length+'/'+(g.party?.size||'?'):''}</button>}
 <CasePet/></>}
 </section>
 {!(phase==='solved'&&practice)&&<Guide tutorial={actionText.tutorial} phase={phase} t={t} prompt={ui(props.menu,'help')}/>}
 </article>
 <aside id="messages" tabIndex={-1}><section className="panel hub-members">
 <small hidden={!active}>{active&&(lobby?c('公共大厅 · ','Public lobby · ','公共大廳 · '):home?c('家园住户 · ','Residents · ','家園住客 · '):'')}{t('2–4 人 · 最多 3 国','2–4 players · Up to 3 countries')}</small>
 <People {...{g,s,t}}/>
 </section>
 {!lobby&&<Chat menu={props.menu} key={g.code+String(home)} {...{s,g,t,inbox}}/>}
 <section className="panel"><h3>{t('我的家园','My homes')}</h3>
 {g.homes?.filter(h=>h.code!==g.code).map(h=><button key={h.code} onClick={()=>send({type:'switchHome',code:h.code})}>{h.standby?t('空位开放后可重返','Rejoin when a seat opens'):h.names.join(' + ')} · {h.code} · {h.chapter}</button>)}
 {!lobby&&<div className="row"><button data-testid="lobby" onClick={()=>send({type:'switchHome',code:null})}>{t('回大厅','Lobby')}</button>
 <button data-testid="leave" aria-expanded={leaving} onClick={()=>confirmLeave(!leaving)}>{leaving?t('取消','Cancel'):t('退出家园','Leave home')}</button>
 {leaving&&<div className="leave-confirm"><p><strong>{g.code}</strong> · {t('退出会腾出你的家园席位，队友可以继续。只想暂离，请选回大厅。','Leaving frees your seat. Your teammates can continue. Choose Lobby to step away.')}</p><button onClick={()=>send({type:'leave'})}>{t('确认退出','Confirm leave')}</button></div>}</div>}
 {lobby&&!g.homes?.length&&<p>{t('创建家园后，复制邀请链接给好友。','Create a home to copy an invitation link.')}</p>}</section>
 </aside></div></CoachScope>
}
