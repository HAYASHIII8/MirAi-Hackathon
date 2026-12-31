import {useLayoutEffect} from 'react'

// Only a resize starts a correction. Keep watching the same step while the
// map and fonts reflow, never chase an unrelated control after navigation.
export function useStepVisibility(){
 useLayoutEffect(()=>{
  let element:HTMLElement|null=null
  let editing:HTMLElement|null=null
  // A deliberate pan takes priority until the user re-engages with the step.
  let panned:Element|null=null
  const viewport=window.visualViewport
  const stop=()=>{observer.disconnect();element=null;editing=null}
  function reveal(){
   if(!element?.isConnected)return stop()
   const rect=element.getBoundingClientRect()
   const modal=element.closest('dialog[open]')
   const top=viewport?.offsetTop??0
   const height=viewport?.height??innerHeight
   if(!rect.width||!rect.height||editing&&document.activeElement!==editing)return stop()
   let start=top,edge=top+height
   const field=editing?.getBoundingClientRect()
   const ready=modal&&element.matches('[data-testid="post-place"]:enabled')
   if(modal){
    const box=modal.getBoundingClientRect()
    start=Math.max(start,box.top+modal.clientTop)
    edge=Math.min(edge,box.bottom-modal.clientTop)
    const form=modal.querySelector('form.tidal-row')
    if(form&&getComputedStyle(form).position==='sticky')edge=Math.min(edge,form.getBoundingClientRect().top)
   }else{
    const dock=document.querySelector('.hub-dock')?.getBoundingClientRect()
    if(dock&&dock.width>=innerWidth/2&&dock.height)edge=Math.min(edge,dock.top)
    else if(!field)return
   }
   // Keep the editor and its action together, even after a second shrink puts
   // both below the screen. On a very short keyboard viewport prefer the editor.
   let first=field?.top??rect.top,last=rect.bottom
   if(field){
    if(last-first>edge-start-12)last=field.bottom
   }else{
    // A ready, partially visible map can reveal its adjacent submit button.
    // No jumping to an unrelated, distant or already scrolled-past step.
    if(rect.y+rect.height/2<start)return
    if(rect.top>=top+height){
     const grid=ready&&modal.querySelector('.tidal-grid')?.getBoundingClientRect()
     if(!grid||grid.top>=edge||grid.bottom<=start||rect.bottom-edge>height/2)return
    }
   }
   if(last-first>edge-start-12)return
   const delta=last>edge-6?Math.ceil(last-edge+6):field&&first<start+6?Math.floor(first-start-6):0
   if(!delta||first-delta<start)return
   // Never change focus/selection or scroll the page behind a modal.
   if(modal)modal.scrollTop+=delta
   else window.scrollBy({top:delta,behavior:'instant'})
  }
  const observer=new ResizeObserver(reveal)
  function resized(){
   stop()
   const dialog=document.querySelector('dialog[open]')
   const view=dialog??document.querySelector('main[data-hub="game"]')
   if(!view)return
   const editor=view.querySelector('[data-testid="practice-transfer"]')
   if(editor)element=editor.closest('section')?.querySelector('[data-testid="practice-check"]')??null
   else if(dialog)element=dialog.querySelector('[data-testid="post-place"]:enabled')
   else if(!view.querySelector('.coach-card'))element=view.querySelector('.relay-box select:enabled')
   if(!element)return
   const focus=document.activeElement
   if(focus?.matches('input,textarea')&&focus!==editor)return stop()
   if(focus&&focus===editor)editing=editor as HTMLElement
   if(panned&&(panned===editing||panned===element))return stop()
   if(editing)observer.observe(editing)
   observer.observe(view)
   observer.observe(element)
   const map=view.querySelector('#map')
   if(map)observer.observe(map)
   reveal()
  }
  function takeOver(event:Event){
   if(event.type==='wheel'||event.type==='touchmove'||event instanceof KeyboardEvent&&['PageUp','PageDown','Home','End'].includes(event.key)){
    panned=document.activeElement?.matches('[data-testid="practice-transfer"]')?document.activeElement:
     document.querySelector('dialog[open] [data-testid="post-place"]:enabled')
   }else panned=null
   stop()
  }
  const manual=['pointerdown','touchstart','touchmove','wheel','keydown','input','focusin']
  for(const type of manual)window.addEventListener(type,takeOver,{passive:true,capture:true})
  window.addEventListener('resize',resized)
  viewport?.addEventListener('resize',resized)
  return ()=>{
   stop()
   for(const type of manual)window.removeEventListener(type,takeOver,true)
   window.removeEventListener('resize',resized)
   viewport?.removeEventListener('resize',resized)
  }
 },[])
}
