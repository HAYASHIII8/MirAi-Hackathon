import {useEffect} from 'react'
import './chatSidebar.css'

// The map, journal and sidebar change height at different times on rotation.
// Keep only the focused editing row in view. Never focus, remount or write to it.
export function useComposerViewport(){
 useEffect(()=>{
  const viewport=window.visualViewport
  let frame=0,second=0
  let editor:HTMLElement|null=null
  function cancel(){
   cancelAnimationFrame(frame)
   cancelAnimationFrame(second)
  }
  function reveal(){
   if(!editor||document.activeElement!==editor||!editor.getClientRects().length)return
   const panel=editor.closest<HTMLElement>('#messages')
   const row=editor.matches('[data-testid=chat]')?editor.closest('form')??editor:editor
   const safe=getComputedStyle(document.body)
   const dock=document.querySelector('.hub-dock')?.getBoundingClientRect()
   const top=(viewport?.offsetTop??0)+parseFloat(safe.paddingTop)+8
   const bottom=Math.min((viewport?.offsetTop??0)+(viewport?.height??innerHeight)-parseFloat(safe.paddingBottom),
    dock&&dock.width>innerWidth/2&&dock.height<120?dock.top:Infinity)-8
   const offset=(low:number,high:number)=>{
    const r=row.getBoundingClientRect()
    if(high-low<r.height)return 0
    if(r.bottom>high+1)return r.bottom-high
    if(r.top<low-1)return r.top-low
    return 0
   }
   if(panel&&getComputedStyle(panel).position==='sticky'){
    const bounds=panel.getBoundingClientRect()
    panel.scrollTop+=offset(bounds.top+8,bounds.bottom-8)
   }
   if(offset(top,bottom)){
    const rect=row.getBoundingClientRect()
    const above=Math.min(110,Math.max(0,bottom-top-rect.height))
    const desired=Math.max(top+above,(top+bottom-rect.height)/2)
    window.scrollBy({top:rect.top-desired,behavior:'instant'})
   }
  }
  function schedule(){
   if(!editor)return
   cancel()
   frame=requestAnimationFrame(()=>{
    reveal()
    // Browser scroll anchoring can finish after the first layout pass.
    second=requestAnimationFrame(reveal)
   })
  }
  // Ignore normal document scrolling. A panned visual viewport can change
  // its origin without a resize while a virtual keyboard is open.
  let origin=viewport?.offsetTop
  function pan(){
   if(viewport?.offsetTop===origin)return
   origin=viewport?.offsetTop
   schedule()
  }
  const changes=new ResizeObserver(schedule)
  function release(){
   cancel()
   changes.disconnect()
   editor=null
  }
  function focus(){
   release()
   const node=document.activeElement
   if(!(node instanceof HTMLElement)||!node.matches('[data-testid=chat],[data-testid=transcript]'))return
   editor=node
   const parent=node.closest('.layout')
   for(const el of [node.closest('form'),node.closest('.chat'),parent,parent?.querySelector('#map'),parent?.querySelector('#case'),document.querySelector('.hub-dock')]){
    if(el)changes.observe(el)
   }
   schedule()
  }
  focus()
  document.addEventListener('focusin',focus)
  document.addEventListener('focusout',release)
  window.addEventListener('resize',schedule)
  viewport?.addEventListener('resize',schedule)
  viewport?.addEventListener('scroll',pan)
  window.addEventListener('wheel',cancel,{passive:true})
  window.addEventListener('touchmove',cancel,{passive:true})
  return()=>{
   release()
   document.removeEventListener('focusin',focus)
   document.removeEventListener('focusout',release)
   window.removeEventListener('resize',schedule)
   viewport?.removeEventListener('resize',schedule)
   viewport?.removeEventListener('scroll',pan)
   window.removeEventListener('wheel',cancel)
   window.removeEventListener('touchmove',cancel)
  }
 },[])
}
