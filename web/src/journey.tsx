import {createContext,useContext,useEffect,useLayoutEffect,useRef,useState} from 'react'
import type {GameState} from '../../shared'

import {menu5} from '../../shared/ui5'
export const copy=(lang:string)=>(zh:string,en:string,yue:string)=>menu5(lang,zh,en,yue)
export const JourneyLocale=createContext(copy('zh'))
export const useCopy=()=>useContext(JourneyLocale)

// Use existing, server-filtered history. No DM text, identities or read
// receipts are sent or persisted by this per-tab indicator.
export function useInbox(g:GameState|undefined,blocked:string[]){
 const channel=g?.channel??g?.code
 const messages=g?.messages??[]
 const ids=messages.flatMap(m=>m.id?[m.id]:[])
 const [read,mark]=useState(()=>({channel,ids:new Set(ids)}))
 useEffect(()=>{
  if(channel!==read.channel)mark({channel,ids:new Set(ids)})
 },[channel])
 const unread=messages.filter(m=>channel===read.channel&&m.id&&!read.ids.has(m.id)&&m.from!==g?.me&&!blocked.includes(m.from)&&(!m.to||m.to===g?.me))
 const count=(from?:string)=>unread.filter(m=>from===undefined?!!m.to:from?m.to&&m.from===from:!m.to).length
 const seen=(to:string)=>{
  if(!count(to))return
  const updated=new Set(ids.filter(id=>read.ids.has(id)))
  for(const m of unread)if(m.id&&(to?m.to&&m.from===to:!m.to))updated.add(m.id)
  mark({channel,ids:updated})
 }
 return {count,seen}
}
export type Inbox=ReturnType<typeof useInbox>
export function Notice({inbox}:{inbox:Inbox}){
 const c=useCopy()
 const direct=inbox.count(),group=inbox.count('')
 return <>{group>0&&<span className="signal" aria-live="polite"> +{group}</span>}
 {direct>0&&<span className="signal" role="status" data-testid="private-signal"> {c('私信','DM','私訊')} +{direct}</span>}</>
}
export function useReadLog(box:{current:HTMLDivElement|null},to:string,inbox:Inbox){
 const n=inbox.count(to)
 // Movement snapshots should not reset the visibility observer.
 const latest=useRef(inbox)
 useLayoutEffect(()=>{latest.current=inbox},[inbox])
 useEffect(()=>{
  const el=box.current
  if(!el||!n||!('IntersectionObserver' in window))return
  let visible=false
  const check=()=>{
   if(visible&&el.getClientRects().length&&document.visibilityState==='visible'&&el.scrollHeight-el.scrollTop-el.clientHeight<3)latest.current.seen(to)
  }
  const watch=new IntersectionObserver(entries=>{
   visible=entries[0].intersectionRatio>=.5
   check()
  },{threshold:.5})
  watch.observe(el)
  document.addEventListener('visibilitychange',check)
  el.addEventListener('scroll',check)
  return()=>{watch.disconnect();el.removeEventListener('scroll',check);document.removeEventListener('visibilitychange',check)}
 },[box,to,n])
}

export function jump(id:string,block:ScrollLogicalPosition='start'){
 const node=document.getElementById(id)
 if(!node)return
 node.focus({preventScroll:true})
 node.scrollIntoView({block})
}
export function returnToCase(){
 jump('case')
 // The keyboard can close asynchronously after focus leaves the composer.
 requestAnimationFrame(()=>document.getElementById('case')?.scrollIntoView({block:'start'}))
}
function bottomInset(){
 return Math.max(parseFloat(getComputedStyle(document.body).paddingBottom)||0,
   parseFloat(getComputedStyle(document.documentElement).scrollPaddingBottom)||0)
}
export function useDestinations(g:GameState,key:string,active=true){
 const previous=useRef('')
 const waiting=useRef('')
 useLayoutEffect(()=>{
  if(!active){waiting.current='';return}
  if(previous.current!==key){
   previous.current=key
   waiting.current=''
   // A teammate can advance the story while the player is composing a message.
   if(document.activeElement?.matches('.chat input,.chat textarea'))return
   // The replacement ballot can already own focus on a same-question retry.
   if(g.phase==='reunion'&&document.activeElement?.matches('[data-testid="answer"]'))return
   if(g.phase==='home'||g.phase==='lobby'){
    window.scrollTo(0,0)
   }else jump(g.phase==='solved'||g.phase==='reunion'?'case':'map')
  }else if(waiting.current&&g.inspected.includes(waiting.current)){
   const id=waiting.current
   waiting.current=''
   const found=document.getElementById('found-'+id)
   if(found){
    found.focus({preventScroll:true})
    // Preserve the world above the clue when it fits. Never scroll a
    // viewport's worth of controls past the player just to reveal one line.
    const action=document.querySelector('#case [data-testid=reunite],#case [data-testid=clue-wait],#case [data-testid=split],#case [data-testid=home]')
    const safe=getComputedStyle(document.body)
    const y=found.getBoundingClientRect().top-parseFloat(safe.paddingTop)-12
    const overflow=(action??found).getBoundingClientRect().bottom+bottomInset()+16-innerHeight
    if(y<0||overflow>0)window.scrollBy(0,Math.min(y,overflow>0?overflow:y))
   }
  }
 },[key,g.inspected,active])
 // A peer can reveal the vote after our own discovery has already scrolled.
 // Keep the current clue in view. Never take focus from a chat, guide or map.
 useLayoutEffect(()=>{
  if(!active||!g.voteRound||!document.activeElement?.matches('#case .found,#case [data-testid^=activate-]'))return
  const vote=document.querySelector('#case [data-testid=reunite]')
  if(!vote)return
  const safe=getComputedStyle(document.body)
  const overflow=vote.getBoundingClientRect().bottom+bottomInset()+16-innerHeight
  const space=document.activeElement.getBoundingClientRect().top-parseFloat(safe.paddingTop)-12
  if(overflow>0&&space>0)window.scrollBy(0,Math.min(space,overflow))
 },[active,g.voteRound])
 return (id:string)=>{waiting.current=id}
}
export function Exchange({inbox}:{inbox:Inbox}){
 const c=useCopy()
 return <div className="exchange">
 <button data-testid="exchange" onClick={()=>{
  const input=document.querySelector<HTMLInputElement>('[data-testid=chat]')
  input?.focus({preventScroll:true})
  input?.scrollIntoView({block:'center'})
 }}>{c('发消息','Message','傳訊息')}<Notice inbox={inbox}/></button>
 <button data-testid="map-back" onClick={()=>jump('map')}>{c('看现场','Map','睇現場')}</button>
 </div>
}
