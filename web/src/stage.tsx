import {useLayoutEffect,useRef,useState,type ReactNode,type MouseEventHandler} from 'react'
import {useCopy} from './journey'
import {placeLabels} from './stageLabels'
import {read,save,type T} from './session'
import type {Phase} from '../../shared/index.ts'

export function Emblem(){
 const rows=['..yyyyyy..','.yrrrrrry.','yr yy yyry','yr yy yyry','yrrrrrrrry','ywwrrrrwwy','.yyyyyyyy.','..rr..rr..','.yy....yy.']
 return <svg width="30" height="27" viewBox="0 0 10 9" shapeRendering="crispEdges" aria-hidden>{rows.map((r,y)=>[...r].map((v,x)=>v!==' '&&v!=='.'&&<rect key={x} x={x} y={y} width="1" height="1" fill={v==='y'?'#ffc56f':v==='w'?'#fff6da':'#bd5260'}/>))}</svg>
}

// Keep the stage at an integral number of device pixels per source cell.
// Narrow viewports pan across the stage. The inner rect is also the hit-test space.
export function Stage({children,preview=false,landscape=false,onClick}:{children:ReactNode,preview?:boolean,landscape?:boolean,onClick?:MouseEventHandler<HTMLDivElement>}){
 const frame=useRef<HTMLDivElement>(null)
 const stage=useRef<HTMLDivElement>(null)
 const drag=useRef<{id:number,x:number,y:number,moved:boolean}|null>(null)
 useLayoutEffect(()=>{
  const el=frame.current!,inner=stage.current!,aperture=el.parentElement!
  let previous='',pitch=1,centre=0,ratio=devicePixelRatio
  const snap=()=>{el.scrollLeft=Math.round(el.scrollLeft/pitch)*pitch}
  // Follow only when a move takes the player out of view. Keep manual pans
  // intact during chat, inspection and unrelated state updates.
  function follow(){
   const player=inner.querySelector('.walker.self')
   if(!player||el.scrollWidth<=el.clientWidth)return
   const view=el.getBoundingClientRect(),person=player.getBoundingClientRect()
   const pet=player.querySelector('.pet')?.getBoundingClientRect()??person
   if(landscape){
    // Reserve the thumb zones only when the traveller approaches an edge.
    // Moving the track preserves the same DOM-to-map inverse as a normal pan.
    const guard=Math.max(94,Math.min(120,innerHeight*.26))+Math.max(12,innerWidth*.03)+pitch+6
    const frame=aperture.getBoundingClientRect()
    const left=el.scrollLeft+Math.min(person.left,pet.left)-Math.max(view.left,frame.left+guard)
    const right=el.scrollLeft+Math.max(person.right,pet.right)-Math.min(view.right,frame.right-guard)
    el.scrollLeft=Math.max(right,Math.min(centre,left))
    snap()
    return
   }
   const l=Math.min(person.left,pet.left),r=Math.max(person.right,pet.right)
   const margin=Math.min(view.width*.33,96*inner.getBoundingClientRect().width/360)
   if(l<view.left+margin||r>view.right-margin){
    el.scrollLeft+=l<view.left+margin?l-view.left-margin:r-view.right+margin
    snap()
   }
  }
  function fit(){
   const d=devicePixelRatio,r=aperture.getBoundingClientRect()
   const changed=ratio!==d
   ratio=d
   // Allow a brief burst while moving across displays; hidden maps stay idle.
   if(changed){watchResolution();until=performance.now()+1500}
   // Size SVG cells outside the map on the same physical lattice.
   document.documentElement.style.setProperty('--compact-cell',Math.round(4*d)/d+'px')
   document.documentElement.style.setProperty('--mirror-cell',Math.round(5*d)/d+'px')
   document.documentElement.style.setProperty('--icon-cell',Math.round(2*d)/d+'px')
   document.documentElement.style.setProperty('--logo-cell',Math.round(3*d)/d+'px')
   // Keep the map legible on narrow screens even when only part of it fits.
   const limit=parseFloat(getComputedStyle(aperture).maxHeight)||Infinity
   // The handheld viewport can crop the sky, but keeps the entire walking strip.
   const k=landscape?Math.max(1,Math.min(Math.floor(r.height*d/154),Math.ceil((r.height-10)*d/210))):
    Math.max(1,Math.min(Math.floor(limit*d/210),Math.max(Math.ceil(.8*d),Math.floor(r.width*d/360))))
   const unit=k/d,w=360*unit
   const left=Math.max(0,(r.width-w)/2)
   // Lay out the SVGs and the backdrop together in source cells. Separately
   // sized CSS boxes can snap to different pixels before device scaling.
   const x=r.left+window.scrollX,y=r.top+window.scrollY
   const stride=[1,2,3,4,5,8].find(n=>Number.isInteger(n*d))??1
   pitch=Array.from({length:k},(_,i)=>stride*(i+1)).find(n=>Number.isInteger(n*d/k))??stride
   const ox=Math.max(Math.ceil(x/stride),Math.round((left+x)/stride))*stride-x
   const inset=Math.ceil(y/stride)*stride-y
   const h=landscape?Math.min(210*unit,Math.floor((r.height-inset)/pitch)*pitch):210*unit
   const oy=inset+(landscape?Math.max(0,Math.floor((r.height-inset-h)/2/stride)*stride):0)
   const crop=landscape?Math.max(0,Math.round((204*unit-h)/pitch)*pitch):0
   inner.style.transformOrigin='0 0'
   inner.style.transform='scale('+unit+')'
   inner.style.setProperty('--screen',1/unit+'px')
   const visible=Math.min(w,Math.floor((r.width-ox)/pitch)*pitch)
   el.toggleAttribute('data-pan',visible<w-.1)
   el.style.width=visible+'px'
   el.style.height=h+'px'
   el.style.marginLeft=ox+'px'
   el.style.marginTop=oy+'px'
   inner.parentElement!.style.width=w+'px'
   inner.parentElement!.style.height=210*unit+'px'
   inner.parentElement!.style.marginTop=-crop+'px'
   const buffer=landscape?Math.ceil(128/pitch)*pitch:0
   inner.parentElement!.style.marginInline=buffer+'px'
   centre=(w-visible)/2+buffer
   const size=w+':'+visible
   if(previous!==size){el.scrollLeft=centre;snap();follow();previous=size}
   else if(changed)snap()
   placeLabels(inner,el)
  }
  // Font swaps and expanded controls above the map can shift the page origin.
  // Changing the aperture also changes the observed document height.
  // Batch these writes outside ResizeObserver delivery (especially WebKit).
  let pendingFit=0
  const scheduleFit=()=>{
   cancelAnimationFrame(pendingFit)
   pendingFit=requestAnimationFrame(fit)
  }
  // A display change can keep both viewport and element sizes identical.
  // Re-arm against the new resolution so the next change is observable too.
  let resolution:MediaQueryList
  let check=0,frameCheck=0,visible=false,until=0,disposed=false
  function watchResolution(){
   resolution?.removeEventListener('change',scheduleFit)
   resolution=matchMedia('(resolution: '+devicePixelRatio+'dppx)')
   resolution.addEventListener('change',scheduleFit)
  }
  // Chromium can change only its backing scale, silently. During a display
  // transition sample briefly at frame rate. Idle visible maps only compare
  // DPR four times a second, with no layout read or write until it changes.
  function sample(){
   if(document.hidden||!visible)return
   if(devicePixelRatio!==ratio)fit()
   if(performance.now()<until)frameCheck=requestAnimationFrame(sample)
   else check=window.setTimeout(sample,250)
  }
  function refresh(){
   window.clearTimeout(check)
   cancelAnimationFrame(frameCheck)
   if(!disposed&&!document.hidden&&visible){
    until=performance.now()+600
    scheduleFit()
    frameCheck=requestAnimationFrame(sample)
   }
  }
  const presence=new IntersectionObserver(entries=>{
   visible=entries[entries.length-1].isIntersecting
   refresh()
  })
  presence.observe(aperture)
  watchResolution()
  window.addEventListener('pageshow',refresh)
  window.addEventListener('resize',refresh)
  document.addEventListener('visibilitychange',refresh)
  const observer=new ResizeObserver(scheduleFit)
  observer.observe(document.body)
  observer.observe(aperture);fit()
  const moves=new MutationObserver(records=>{
   if(records.some(r=>r.target instanceof Element&&r.target.matches('.walker.self')))follow()
   if(records.some(r=>r.type==='childList'&&!(r.target instanceof SVGElement)||r.target instanceof Element&&r.target.matches('.walker,.npc,.marker,.nameplate canvas')))placeLabels(inner,el)
  })
  moves.observe(inner,{subtree:true,childList:true,attributeFilter:['style','width','height']})
  const relabel=()=>placeLabels(inner,el)
  el.addEventListener('scroll',relabel)
  el.addEventListener('scrollend',snap)
  return()=>{
   disposed=true
   presence.disconnect()
   window.clearTimeout(check)
   cancelAnimationFrame(frameCheck)
   window.removeEventListener('resize',refresh)
   resolution.removeEventListener('change',scheduleFit)
   el.removeEventListener('scroll',relabel)
   window.removeEventListener('pageshow',refresh)
   document.removeEventListener('visibilitychange',refresh)
   observer.disconnect();cancelAnimationFrame(pendingFit);moves.disconnect()
   el.removeEventListener('scrollend',snap)
  }
 },[landscape])
 return <div className="aperture"><div className="track" ref={frame}><div style={{overflow:'clip',height:'100%'}}><div ref={stage} className={'scene'+(preview?' preview':'')} data-testid={preview?undefined:'scene'} onClick={onClick}
  onPointerDownCapture={e=>{if(landscape)drag.current={id:e.pointerId,x:e.clientX,y:e.clientY,moved:!e.isPrimary}}}
  onPointerMoveCapture={e=>{
   const start=drag.current
   if(start&&e.pointerId===start.id&&Math.hypot(e.clientX-start.x,e.clientY-start.y)>9)start.moved=true
  }}
  onClickCapture={e=>{
   if(landscape&&e.detail&&drag.current?.moved){e.preventDefault();e.stopPropagation()}
  }}>{children}</div></div></div></div>
}

export function Guide({phase,t,prompt,pending,tutorial}:{tutorial:string,phase:Phase,t:T,prompt?:string,pending?:string}){
 const c=useCopy()
 const [open,toggle]=useState(()=>phase==='lobby'&&!read('guideSeen',false))
 const first={lobby:0,home:1,station:2,split:3,reunion:4,solved:4}[phase]
 const [step,next]=useState(first)
 useLayoutEffect(()=>{if(phase!=='lobby')toggle(false)},[phase])
 const pages=[
 t('旅人档案里选练习语言，顶部切换菜单，偏好里填写母语。','Choose a practice language in your pass. Change menus above and native language in preferences.'),
 c('分享六位家园码。每人点「准备」后就能出发，也可以去邮局一起送信。','Share the six-character code. Each of you taps Ready before departure. Or deliver a letter together at Tide Post.','分享六位家園碼。個個撳咗「準備」就出得發，亦可以去郵局一齊送信。'),
 tutorial,
 pending??t('分头探索后，打开消息，用自己的话交换发现。完成机关后投票汇合。','When apart, share findings in Messages. Finish any switches and vote to regroup.'),
 c('会合后核对答案，一起完成这一章。回家后去潮汐邮局，试试刚练过的说法。','Compare answers and finish the chapter together. Back home, try the same expressions at Tide Post.','會合之後對答案，一齊完成呢一章。返屋企去潮汐郵局，試吓啱啱練過嘅講法。')]
 const goal={lobby:t('加入或创建家园','Join or create a home'),home:t('邀请朋友，准备出发','Invite a friend and get ready'),station:t('调查标记，再分头探索','Inspect markers, then split up'),split:t('交换发现，投票汇合','Compare clues and vote'),reunion:t('讨论并提交答案','Discuss and submit'),solved:t('收藏并回家','Collect and return')}
 function close(){save('guideSeen',true);toggle(false)}
 return <section className="guide"><div className="row"><b className="grow">◆ {phase==='solved'?c('回家看看纪念品','See your keepsake at home','返屋企睇紀念品'):prompt??goal[phase]}</b>
 <button onClick={()=>{if(open)close();else{next(first);toggle(true)}}}>{open?t('跳过','Skip'):t('新手引导','Guide')}</button></div>
 {open&&<div className="row"><p className="grow" aria-live="polite">{step+1}/5　{pages[step]}</p><button onClick={()=>step===4?close():next(step+1)}>{step===4?t('完成','Done'):t('下一步','Next')}</button></div>}</section>
}
