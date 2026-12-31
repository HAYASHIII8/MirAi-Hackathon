import {useLayoutEffect,useRef} from 'react'
import type {GameState} from '../../../shared/index'
import {jump,Notice,useCopy,useDestinations,type Inbox} from '../journey'

// No camera, floor or walk changes. Place the two clickable plaques inside the
// actual cropped track. Keep both slots in integer coordinates of the 360px scene.
export function useFieldSigns(active:boolean,epoch:string){
 useLayoutEffect(()=>{
  if(!active)return
  const map=document.getElementById('map')
  const track=map?.querySelector<HTMLElement>('.track'),scene=track?.querySelector<HTMLElement>('.scene')
  const note=scene?.querySelector<HTMLElement>('[data-testid=item-note]')
  const device=scene?.querySelector<HTMLElement>('[data-testid=item-switch]')
  if(!scene||!track||!note||!device)return
  const set=(n:HTMLElement,k:string,v:number)=>{
    const value=v+'px'
    if(n.style.getPropertyValue(k)!==value)n.style.setProperty(k,value)
  }
  const fit=()=>{
    const bounds=scene.getBoundingClientRect(),port=track.getBoundingClientRect()
    const unit=bounds.width/360
    if(!unit||!port.width)return
    const start=Math.max(0,Math.ceil((port.left-bounds.left)/unit))
    const end=Math.min(360,Math.floor((port.right-bounds.left)/unit))
    const inset=Math.ceil(8/unit)
    const half=Math.min(146,Math.floor((end-start)/2)-2*inset)
    if(half<45)return
    const center=Math.round(Math.min(end-half-2*inset,Math.max(start+half+2*inset,180)))
    set(note,'--plate-width',half)
    set(device,'--plate-width',half)
    const first=note.offsetWidth,second=device.offsetWidth
    // Preserve each item's unshifted map anchor whenever the text fits there.
    const anchor=(el:HTMLElement)=>Number(el.dataset.plate)||center
    const a=Math.min(center-inset,Math.max(start+inset+first,Math.round(anchor(note)+first/2)))
    const b=Math.max(center+inset,Math.min(end-inset-second,Math.round(anchor(device)-second/2)))
    set(note,'--plate-x',a)
    set(device,'--plate-x',b)
  }
  fit()
  const observer=new ResizeObserver(fit)
  observer.observe(track)
  observer.observe(scene)
  observer.observe(note)
  observer.observe(device)
  track.addEventListener('scroll',fit,{passive:true})
  return ()=>{observer.disconnect();track.removeEventListener('scroll',fit)}
 },[active,epoch])
}

const wide=()=>window.matchMedia('(min-width: 761px)').matches&&!document.querySelector('#map[data-h1-view=landscape]')
const editor='input,textarea,select,[contenteditable=true]'
export function useFieldDestination(g:GameState,key:string,active:boolean){
 useLayoutEffect(()=>{
  const map=document.getElementById('map'),head=map?.querySelector<HTMLElement>('.field-head')
  if(!active||!map||!head)return
  const sync=()=>map.style.setProperty('--field-head-height',Math.ceil(head.getBoundingClientRect().height)+'px')
  sync()
  const observer=new ResizeObserver(sync)
  observer.observe(head)
  return ()=>observer.disconnect()
 },[active])
 const base=useDestinations(g,key,active)
 const request=useRef<{id:string;key:string}|null>(null)
 useLayoutEffect(()=>{
  const pending=request.current
  if(!active||pending?.key!==key){request.current=null;return}
  if(!g.inspected.includes(pending.id))return
  request.current=null
  if(!wide()||document.querySelector('dialog[open]')||document.activeElement?.matches(editor))return
  const note=document.getElementById('found-'+pending.id)
  const section=document.getElementById('case')
  if(!note||!section)return
  note.focus({preventScroll:true})
  const floor=section.querySelector('[data-testid=motion-marks]')??section.querySelector('.exchange')??note
  const top=note.getBoundingClientRect().top-12-(document.querySelector('.field-head')?.getBoundingClientRect().height??0)
  const extra=floor.getBoundingClientRect().bottom-innerHeight+12
  // A single synchronous adjustment per acknowledged investigation. Don't
  // re-center on renders, chat activity, manual scrolling or text input.
  const input=document.querySelector('#messages [data-testid=chat]')?.getBoundingClientRect()
  const safe=input?Math.max(0,input.top-110):Infinity
  const seal=section.querySelector('[data-testid=ribbon-select]')?.getBoundingClientRect()
  const required=seal?Math.max(0,seal.bottom+12-innerHeight):0
  const dy=top<0?top:Math.min(top,Math.max(required,Math.min(safe,Math.max(0,extra))))
  if(Math.abs(dy)>1)window.scrollBy({top:dy,behavior:'instant'})
 },[active,key,g.inspected])
 return (id:string)=>{
  if(wide())request.current={key,id}
  else base(id)
 }
}

export function FieldExchange({inbox}:{inbox:Inbox}){
 const c=useCopy()
 const focus=()=>{
  const field=document.querySelector<HTMLInputElement>('#messages [data-testid=chat]')
  if(!field)return
  if(!wide()){
    field.focus({preventScroll:true})
    field.scrollIntoView({block:'center'})
    return
  }
  // A sidebar owner may claim focus and scrolling as one operation.
  if(!field.dispatchEvent(new CustomEvent('mirai:field-chat-focus',{cancelable:true,bubbles:true})))return
  const r=field.getBoundingClientRect()
  const vv=window.visualViewport
  const top=(vv?.offsetTop??0)+parseFloat(getComputedStyle(document.body).paddingTop)+98
  const bottom=(vv?.offsetTop??0)+(vv?.height??innerHeight)-8
  // Respect the existing Chat focus guard (it reserves history above the input).
  const dy=r.top<top?r.top-top:r.bottom>bottom?r.bottom-bottom:0
  if(dy)window.scrollBy({top:dy,behavior:'instant'})
  field.focus({preventScroll:true})
 }
 return <div className="exchange">
  <button type="button" data-testid="exchange" onClick={focus}>{c('发消息','Message','傳訊息')}<Notice inbox={inbox}/></button>
  <button type="button" data-testid="map-back" onClick={()=>jump('map')}>{c('看现场','Map','睇現場')}</button>
 </div>
}
