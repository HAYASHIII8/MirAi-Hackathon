import {useLayoutEffect,useRef,useState} from 'react'
import {createPortal} from 'react-dom'
import type {GameState,Language,Profile} from '../../shared/index'
import type {CaseView,Selection} from '../../shared/cases'
import {caseList} from '../../shared/cases'
import {partyName,useHub} from './Hub'
import {FirstPost,type TrialSave} from './firstPost'
import {read,save,type Session} from './session'
import {caseWords} from './caseWords'
import {CaseVista,type Vista} from './CaseVista'
import './casePicker.css'

const groups=['quick','story0','story1','story2','story3','dynamic','post'] as const
const group=(id:string):Vista=>id.startsWith('story:')?groups[Math.floor(Number(id.slice(6))/3)+1]:id.split(':')[0] as Vista
const show=()=>window.dispatchEvent(new Event('mirai:cases'))
const names=(g:GameState,ids:string[])=>ids.map(id=><bdi key={id}>{partyName(g,id,g.roster?.find(p=>p.id===id)?.name)}</bdi>)
function Flag({index=0}:{index?:number}){
 const color=['#ffad65','#81dcd6','#ef9db2','#a9b5ff','#ffd17f','#acdc8b','#95d3fc'][index]
 return <svg viewBox="0 0 25 22" width="36" aria-hidden="true" shapeRendering="crispEdges">
   <path fill="#18182d" d="M1 18h2V4h1V2h10v2h6v1h3v11h-4v-1h-5v-2H7v5h4v2H1z"/>
   <path fill="#c18e77" d="M4 3h2v15H4zM2 18h7v1H2z"/>
   <path fill={color} d="M6 3h7v2h6v1h3v8h-3v-1h-5v-2H6z"/>
   <path fill="#fff7cd" d="M4 2h2v2H4zm5 3h2v1h1v2h-1v1H9V8H8V6h1zm8 5h2v2h-2z"/>
   <path fill="#59405a" d="M6 10h7v1H6zm8 2h5v1h-5zM7 19h4v1H7z"/>
 </svg>
}
export function CaseEntry({menu,id='cases',voting}:{menu:Language;id?:string;voting?:boolean}){
 return <button type="button" data-testid={id} className="case-entry" aria-haspopup="dialog" onClick={show}>
   <Flag/>{caseWords(menu).t(voting?'alert':'choose')}
 </button>
}
export function Departure({g,menu}:{g:GameState;menu:Language}){
 const {t,title}=caseWords(menu),v=g.cases
 if(!v)return null
 return <div className="case-plan" data-testid="case-plan">
   {g.party?<><b>{t('travelling')}</b> {names(g,v.travelling)} · {t('here')} {names(g,v.staying)}</>:
    <><b>{t('plan')}</b> {v.plan.stage?title(v.plan.stage,true):t(v.plan.mode)} · {t('change')}</>}
 </div>
}

type SoloLog={now?:TrialSave;last?:TrialSave;won?:boolean}
type Props={g:GameState;s:Session;menu:Language;profile:Profile}
function Index({g,s,menu,profile,v,close}:Props&{v:CaseView;close:()=>void}){
 const {t,title,chapter,stop}=caseWords(menu)
 const modal=useRef<HTMLDialogElement>(null)
 const focus=useRef<HTMLHeadingElement>(null)
 const initial=v.current??(v.plan.stage&&v.stops[v.plan.stage]?.stop?v.plan.stage:caseList.find(id=>v.stops[id]?.stop))??v.plan.stage??v.nextStory??'story:0'
 const [expanded,set]=useState(()=>new Set<Vista>([group(initial)]))
 const [review,select]=useState<(Selection&{ticket:string})>()
 const [solo,play]=useState<{p:Profile;trial?:TrialSave}>()
 const store='case:trial:'+g.me
 const trial=read<SoloLog>(store,{})
 const vote=v.vote,active=vote??(review?.ticket===v.ticket?review:undefined)
 const current=v.current&&v.stops[v.current]
 const mine=v.team.includes(g.me)
 const reason=s.status!=='online'?t('offline'):v.pendingMail?t('invitation'):!mine?t('outside'):v.team.length<2?t('need'):''
 const canBoard=!mine&&g.party&&(g.party.phase==='station'||g.party.phase==='split'||g.party.phase==='reunion'&&g.party.size===1)
 const previousVote=useRef(vote?.id)
 const [changed,mark]=useState(false)
 const last=useRef<HTMLButtonElement>(null)
 const wasDetail=useRef(false)
 const back=()=>{select(undefined);play(undefined)}
 useLayoutEffect(()=>{
   const d=modal.current!
   d.showModal()
   return ()=>d.close()
 },[])
 useLayoutEffect(()=>{
   if(vote){select(undefined);play(undefined)}
   if(!vote&&previousVote.current)back()
   previousVote.current=vote?.id
   if(active)focus.current?.focus({preventScroll:true})
   // Return focus only after React has exposed the list again. A queued
   // animation frame can fire while the selected button is still hidden.
   if(!active&&!solo&&wasDetail.current){
     const target=last.current
     if(target?.isConnected&&!target.disabled)target.focus()
     else modal.current?.querySelector<HTMLButtonElement>('[data-testid=case-close]')?.focus()
   }
   wasDetail.current=!!active||!!solo
 },[vote?.id,active?.stage,!!solo])
 useLayoutEffect(()=>{
   if(review&&review.ticket!==v.ticket){select(undefined);mark(true)}
 },[v.ticket])
 const solvedHere=g.phase==='solved'&&!!v.current
 const activeRun=!!v.current&&!solvedHere
 const saved=caseList.filter(id=>v.stops[id]?.stop&&id!==v.current)
 const showSaved=!v.current&&saved.length>0
 const outstanding=v.nextStory
 const solved=caseList.filter(id=>id.startsWith('story:')&&v.stops[id]?.done).length
 const dateTitle=(id:string)=>title(id,true)
 const modeOf=(id:string)=>t(id.startsWith('story:')?'story':id.startsWith('post:')?'post':id.startsWith('dynamic:')?'dynamic':'quick')
 const ticket=(stage:string,way:Selection['way'],key?:string,label?:string)=><button type="button"
   key={way} className={way==='again'&&v.stops[stage]?.stop?'restart':way==='previous'?'older':'go'}
   data-testid={key??'case-'+way+'-'+stage} disabled={!!reason||v.restricted.includes(stage)}
   aria-label={(label??t(way))+' · '+dateTitle(stage)}
   onClick={e=>{last.current=e.currentTarget;mark(false);select({stage,way,ticket:v.ticket})}}>{label??t(way)}</button>
 const resume=(id?:string)=><button type="button" className="go" data-testid={id} onClick={close}>
   {t(id?'resume':'continue')}</button>
 const row=(id:string)=>{
   const e=v.stops[id],point=e?.stop,other=v.other?.[id]
   const theatre=id==='quick:2'||id==='dynamic:2'
   const rooms={control:'box',platform:'stage',archive:'lamps',office:'pit'} as const
   const now=e?.current&&!solvedHere
   const restricted=v.restricted.includes(id)
   const mode=id.startsWith('story:')&&id!==v.nextStory&&!point&&!e?.done
   return <li key={id} data-case={id} data-here={!!e?.current} data-done={!!e?.done}>
     <div className="route-name">
       <strong>{title(id)}</strong>
       <div className="case-status">
        {e?.current&&<em>{t('current')}</em>}
        {!mine?t('private'):e?.done?<b>{t(point?'previouslyWon':'done')}</b>:point?t('working'):t('new')}
        {mode&&<span>{t('practiceTag')}</span>}
        {e?.done&&point&&now&&<span>{t('retrying')}</span>}
       </div>
     </div>
     <div className="case-buttons">
       {point?(now?resume():ticket(id,'continue')):!e?.done&&ticket(id,'begin')}
       {e?.previous&&ticket(id,'previous')}
       {(point||e?.done)&&ticket(id,'again')}
     </div>
     {(point||e?.previous||other||restricted)&&<div className="route-notes">
       {point&&<p>{t(now?'thisAttempt':'recorded')} · {stop(point)}</p>}
       {point?.rooms&&<p>{t('research')} · {point.rooms.map(([room,n,total])=>t(theatre?rooms[room]:room)+' '+n+'/'+total).join(' · ')}</p>}
       {e?.previous&&<p>{t('previous')} · {stop(e.previous)}</p>}
       {other&&<p>{t('other')} · {[other.done&&t('done'),other.paused&&t('working')].filter(Boolean).join(' · ')}</p>}
       {restricted&&<p>{t(v.team.includes(g.hostId??'')?'locked':'host')}</p>}
     </div>}
   </li>
 }
 const crew=new Set(v.team)
 const stay=v.staying.filter(id=>!crew.has(id)),travel=v.travelling.filter(id=>!crew.has(id))
 const together=v.team.length>0&&v.team.every(id=>v.travelling.includes(id))
 const home=v.team.length>0&&v.team.every(id=>v.staying.includes(id))
 const people=<div className="case-roster">
   {!vote&&<div><strong>{t(together?'teamTrip':home?'teamHome':'crew')} · {v.team.length}</strong> {names(g,v.team)}</div>}
   {!!travel.length&&<div>{t('travelling')} {names(g,travel)}</div>}
   {!!(stay.length||v.atHome?.length||v.homeCount>v.staying.length)&&<div>{t('here')} {stay.length?names(g,stay):v.atHome?.map((n,i)=><bdi key={i}>{n}</bdi>)??v.homeCount}</div>}
   {!!v.away.length&&<div>{t('away')} {names(g,v.away)}</div>}
 </div>
 const destination=active&&v.stops[active.stage]
 const checkpoint=active?.way==='previous'?destination?.previous:active?.way==='continue'?destination?.stop:undefined
 const single=active&&(active.way==='again'||active.way==='begin'&&active.stage!==v.nextStory||checkpoint?.practice)
 const warning=s.error&&<p role="alert" className="route-warning">{s.error}</p>
 const confirm=active&&<section className="case-check" data-testid="case-review">
   <div className="route-dest">
    <CaseVista kind={group(active.stage)} active/>
    <div><strong>{t(active.way)} · {modeOf(active.stage)}</strong>
     <h3 ref={focus} tabIndex={-1}>{title(active.stage)}</h3>
     {checkpoint&&<p>{stop(checkpoint)}</p>}
     {active.stage.startsWith('story:')&&<p>{t(single?'practice':'chapter')}</p>}
    </div>
   </div>
   {warning}
   {v.current&&current&&<div className="route-source">
      <strong>{t(solvedHere?'reached':'savedFrom')} · {modeOf(v.current)}</strong> <span>{title(v.current)}</span>
      {!solvedHere&&current.stop&&<p>{stop(current.stop)}</p>}
   </div>}
   <div className="route-voters">
    {vote&&<div aria-live="polite" className="route-votes">
      <strong>{t('votesNow')} {vote.yes.length}/{v.team.length}</strong>
      <div>{v.team.map(id=><span key={id} data-yes={vote.yes.includes(id)}>
       {names(g,[id])}<em>{vote.yes.includes(id)?'✓ ':'… '}{t(vote.yes.includes(id)?'agreed':'pending')}</em>
      </span>)}</div>
    </div>}
    {people}
    {!vote&&<p>{t('crewVote')}</p>}
   </div>
   <div className="route-terms">
    {active.way==='again'&&<p>{t('fresh')}</p>}
    {activeRun&&<><p>{t('archiveNote')}</p><p>{t('resetNote')}</p></>}
    {reason&&<p role="status">{reason}</p>}
   </div>
 </section>
 const controls=active&&<div className="case-buttons route-decision">
   {vote?<><button data-testid="case-no" disabled={s.status!=='online'} onClick={()=>s.send({type:'case',ticket:v.ticket,op:'no',vote:vote.id})}>{t(vote.yes.includes(g.me)?'cancel':'no')}</button>
     {!vote.yes.includes(g.me)?<button data-testid="case-yes" className="go" disabled={!!reason}
      onClick={()=>s.send({type:'case',ticket:v.ticket,op:'yes',vote:vote.id})}>{t('yes')}</button>:<b role="status">{t('wait')}</b>}
   </>:<>
    <button data-testid="case-back" onClick={back}>{t('back')}</button>
    <button data-testid="case-offer" disabled={!!reason||review?.ticket!==v.ticket} className="go"
      onClick={()=>s.send({type:'case',ticket:v.ticket,op:'offer',stage:active.stage,way:active.way})}>{t('offer')}</button>
   </>}
 </div>
 const startSolo=(keep?:TrialSave)=>{
   save(store,{...trial,last:keep===trial.now&&keep?trial.last:trial.now??trial.last,now:keep})
   play({p:{...profile,target:keep?.target??profile.target},trial:keep})
 }
 const launchSolo=(node:HTMLButtonElement,keep?:TrialSave)=>{last.current=node;startSolo(keep)}
 const subhead=(key:Vista)=>key==='quick'?t('quickHelp'):key==='dynamic'?t('dynamicHelp'):key==='post'?t('postHelp'):t('storyHelp')
 const mainLabel=activeRun&&outstanding===v.current?'onward':'next'
 const lead=initial
 const record=v.stops[lead]
 const more=saved.filter(id=>id!==lead)
 const spotlight=!!(v.current||showSaved||v.canPlan&&v.plan.stage)
 const subtitle=v.current?t(solvedHere?'reached':'current'):showSaved?t('recorded'):v.canPlan?t('readyAt'):t('library')
 const goTo=(id:string)=>{
   const k=group(id)
   set(old=>new Set([...old,k]))
   requestAnimationFrame(()=>{
     const item=modal.current?.querySelector<HTMLElement>('[data-case="'+id+'"]')
     const destination=item?.querySelector<HTMLButtonElement>('button:enabled')??modal.current?.querySelector<HTMLButtonElement>('[data-testid=case-group-'+k+']')
     destination?.focus({preventScroll:true})
     item?.scrollIntoView({block:'center',behavior:'instant'})
   })
 }
 const dismiss=()=>{if(review||solo)back();else close()}
 return <dialog ref={modal} className="case-book" data-view={active?'switch':solo?'trial':'catalogue'} aria-labelledby="book-heading"
  onKeyDown={e=>{
   e.stopPropagation()
   if(e.key!=='Escape'||e.nativeEvent.isComposing||e.keyCode===229||e.defaultPrevented)return
   e.preventDefault()
   if(!e.repeat)dismiss()
  }}
  onCancel={e=>{e.preventDefault();dismiss()}}
  onClose={e=>{if(!e.currentTarget.open)close()}}>
   <div className="case-top">
     <h2 id="book-heading">{t(active?'review':solo?'solo':'choose')}</h2>
     <span className="route-caption">{t('atlas')}</span>
     <button data-testid="case-close" onClick={close}>{t('close')} ×</button>
   </div>
   <div className="case-scroll route-spread" hidden={!!active||!!solo}>
    <section className="case-intro" aria-label={t('progress')}>
     {warning}
     <div className="route-cover">
      <CaseVista kind={group(lead)} active={!active&&!solo}/>
      <div className="route-now" data-testid="route-current">
       <b>{subtitle}{spotlight&&<> · {modeOf(lead)}</>}</b>
       <strong>{spotlight?title(lead):v.canPlan&&!v.nextStory?t('final'):t('choose')}</strong>
      </div>
      {record?.stop&&!solvedHere&&<p className="route-last">{t(activeRun?'thisAttempt':'recorded')} · {stop(record.stop)}</p>}
      {(activeRun||showSaved)&&<div className="case-buttons route-resume">
       {activeRun?resume('route-resume'):ticket(lead,'continue','route-restore',t('resumeSave'))}
       {record?.previous&&ticket(lead,'previous','route-previous')}
      </div>}
      {record?.previous&&<p className="route-last">{t('previous')} · {stop(record.previous)}</p>}
      {showSaved&&v.canPlan&&v.plan.stage&&lead!==v.plan.stage&&<p className="route-last">{t('readyAt')} · {dateTitle(v.plan.stage)}</p>}
     </div>
     {!!more.length&&<details className="route-saves">
      <summary>{t('savedList')} · {more.length}</summary>
      {more.map(id=><button type="button" key={id} onClick={()=>goTo(id)}>{dateTitle(id)} ›</button>)}
     </details>}
     {mine&&<section className="route-progress">
       <div data-testid="route-main"><b>{t('passed')}</b><strong>{v.main}/12</strong></div>
       <div className="route-bar" aria-hidden="true">{Array.from({length:12},(_,i)=><i data-lit={i<v.main} key={i}/>)}</div>
       <div data-testid="route-solved"><span>{t('extra')}</span><b>{solved}/12</b></div>
       {outstanding?<button type="button" data-testid="route-next" onClick={()=>goTo(outstanding)}>
         <b>{t(mainLabel)}</b><span>{title(outstanding)}</span><span aria-hidden="true">›</span>
       </button>:<strong data-testid="route-next">{t('final')}</strong>}
     </section>}
     <div className="route-manifest">
      {people}
      <p>{t('browse')}</p>
      {v.other&&<p>{t('regroup')}</p>}
      {v.reason||changed?<p role="status">{t(changed||v.reason==='changed'?'changed':'reject')}</p>:null}
      {reason&&<p role="status">{reason}</p>}
      {canBoard&&<button data-testid="case-board" onClick={()=>s.send({type:'board'})}>{t('board')}</button>}
      {mine&&!!g.party&&!['home','solved'].includes(g.phase)&&<button data-testid="case-retreat" onClick={()=>s.send({type:'retreat'})}>{t('leave')}</button>}
     </div>
    </section>
    <div className="route-list">
     <div className="case-tally"><h3>{t('library')}</h3><button data-testid="case-expand" onClick={()=>set(new Set<Vista>(expanded.size===groups.length?[]:groups))}>{t(expanded.size===groups.length?'less':'all')}</button></div>
     {groups.map((k,i)=>{
      const ids=caseList.filter(id=>group(id)===k),open=expanded.has(k)
      const count=ids.filter(id=>v.stops[id]?.done).length
      const story=k.startsWith('story')
      const label=k==='quick'||k==='post'||k==='dynamic'?t(k):chapter(i-1)
      return <section className="case-group" key={k} data-selected={group(lead)===k}>
       <button type="button" aria-expanded={open} aria-controls={'list-'+k} data-testid={'case-group-'+k} onClick={()=>{
        const next=new Set(expanded);if(open)next.delete(k);else next.add(k);set(next)
       }}>
        <CaseVista kind={k}/>
        <span className="route-group-name">
         {story&&<b>{t('chapterName').replace('#',String(i))}</b>}
         <strong>{label}</strong>
         {!story&&<span>{subhead(k)}</span>}
        </span>
        {mine&&<span className="route-count" aria-label={t('tally')+' '+count+'/'+ids.length}><b>{count}/{ids.length}</b><span className="case-lights" aria-hidden="true">{ids.map(id=><i key={id} data-light={v.stops[id]?.done?'won':v.stops[id]?.stop?'on':''}/>)}</span></span>}
        <span aria-hidden="true" className="route-arrow">{open?'−':'+'}</span>
       </button>
       <ul id={'list-'+k} hidden={!open}>
        <li className="route-help">{t('players')} · {story?t('storyHelp'):t('crewVote')}</li>
        {ids.map(row)}
       </ul>
      </section>
     })}
     <section className="case-group route-solo">
      <div className="route-solo-inner">
       <div className="route-solo-name"><CaseVista kind="solo"/><div>
        <strong>{t('solo')}</strong><p>{t('local')}</p><p>{t('soloHelp')}</p>
       </div></div>
       <div className="route-solo-state">
        {trial.won&&<span data-testid="solo-history">{t('previouslyWon')}</span>}
        <p data-testid="solo-progress">{t('thisAttempt')} <b>{trial.now?.step??0}/3</b></p>
       </div>
       <div className="case-buttons">
        <button data-testid="case-solo" className="go" onClick={e=>launchSolo(e.currentTarget,trial.now)}>{t(trial.now?.step===3?'viewResult':trial.now?'continue':'begin')}</button>
        {trial.last&&<button data-testid="case-solo-previous" onClick={e=>launchSolo(e.currentTarget,trial.last)}>{t('previous')}</button>}
        {trial.now&&trial.now.step>0&&<button data-testid="case-solo-again" onClick={e=>launchSolo(e.currentTarget)}>{t('again')}</button>}
       </div>
      </div>
     </section>
    </div>
   </div>
   {active&&<><div className="case-scroll route-review" key={vote?.id??'proposal'}>{confirm}</div>{controls}</>}
   {solo&&<div className="case-scroll route-trial"><FirstPost p={solo.p} edit={p=>play({...solo,p})} trial={solo.trial}
    onTrial={now=>save(store,{...trial,now,won:trial.won||now.step===3})} close={back}/></div>}
 </dialog>
}
export function CasePicker(props:Props){
 const {g,s,menu}=props
 const v=g.cases
 const [open,set]=useState(false)
 const hub=useHub()
 const prev=useRef(v?.epoch)
 useLayoutEffect(()=>{
   const launch=()=>{s.interrupt('background');set(true)}
   window.addEventListener('mirai:cases',launch)
   return ()=>window.removeEventListener('mirai:cases',launch)
 })
 useLayoutEffect(()=>{
   if(prev.current!==v?.epoch){
    prev.current=v?.epoch
    if(open)hub.open('game')
    set(false)
   }
 },[v?.epoch])
 if(!v)return null
 return createPortal(open?<Index {...props} v={v} close={()=>set(false)}/>:v.vote?
   <button type="button" className="case-alert" data-testid="case-alert" onClick={show}>
     {caseWords(menu).t('alert')} · {caseWords(menu).title(v.vote.stage,true)} · {v.vote.yes.length}/{v.team.length}
   </button>:null,document.body)
}
