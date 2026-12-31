import {useLayoutEffect,useRef} from 'react'
import type {Profile} from '../../shared/index'
import type {Look} from '../../shared/look'
import {ActorSprite,paintActor} from './ActorSprite'
import {animate} from './clock'
import type {T} from './session'

// Use the same visible edges as Stage. Do not override its DPR or pan logic.
export function usePlatformEdges(show:boolean){
 const ref=useRef<HTMLElement>(null)
 useLayoutEffect(()=>{
   const article=ref.current,track=article?.querySelector<HTMLElement>('.track')
   if(!show||!article||!track)return
   function size(){
     if(!article||!track)return
     const a=article.getBoundingClientRect(),r=track.getBoundingClientRect()
     article.style.setProperty('--platform-inset',Math.max(0,r.left-a.left-3)+'px')
     article.style.setProperty('--platform-end',Math.max(0,a.right-r.right-3)+'px')
   }
   const watch=new ResizeObserver(size)
   watch.observe(article);watch.observe(track);size()
   return ()=>watch.disconnect()
 },[show])
 return ref
}

// A cutaway railway fitting room. Its grid and the moving figures are snapped
// to device cells. No assets or text are baked into the scenery.
function fit(el:HTMLDivElement,canvas:HTMLCanvasElement){
 const d=devicePixelRatio||1
 const r=el.getBoundingClientRect()
 if(r.width<1||r.height<1)return
 const tile=Math.max(1,Math.round(Math.min(3,r.width/151,r.height/94)*d))
 const w=Math.floor(r.width*d/tile),h=Math.floor(r.height*d/tile)
 const ctx=canvas.getContext('2d')!
 canvas.width=w;canvas.height=h;canvas.style.width=w*tile/d+'px';canvas.style.height=h*tile/d+'px'
 const ink='#171529',base='#322643',wood='#68394b',copper='#bb6f52',gold='#ffbf74',glow='#fff0ba',sea='#397d80'
 const box=(x:number,y:number,n:number,m:number,col:string)=>{ctx.fillStyle=col;ctx.fillRect(Math.round(x),Math.round(y),Math.round(n),Math.round(m))}
 const mid=Math.floor(w/2),floor=Math.round(h*.76)
 box(0,0,w,h,ink)
 for(let x=1;x<w;x+=9){
   box(x,1,8,floor,base);box(x,7,1,floor-10,'#49334d')
 }
 // Slatted floor, sill and scalloped drapes.
 for(let y=floor;y<h;y+=6)for(let x=-(y%12)*3;x<w;x+=31){
   box(x,y+1,30,5,'#583248');box(x,y+1,30,1,'#824454')
   box(x+5,y+3,11,1,'#452b43')
 }
 const left=Math.floor(w*.14),span=w-2*left
 box(left-4,4,span+8,floor-3,ink);box(left-2,5,span+4,floor-5,copper)
 box(left,6,span,floor-8,ink)
 for(let j=0;j<6;j++){
   box(left+2,8+j*(floor-12)/6,span-4,Math.ceil((floor-12)/6),['#25234a','#35335f','#45416c','#59496f','#79516d','#a46065'][j])
 }
 for(let i=0;i<35;i++){
   const x=left+5+(i*47)%(span-10),y=10+(i*29)%Math.max(4,Math.floor(floor*.58))
   box(x,y,1,1,'#e7b9aa')
   if(i%12===0){box(x-1,y,3,1,gold);box(x,y-1,1,3,glow)}
 }
 // The etched moon and low clouds occupy the upper glazing. Small panes
 // see only the sky, leaving the figure and the turn controls unobstructed.
 const radius=Math.min(11,Math.floor(floor*.078))
 if(radius>=4){
   const mx=mid+Math.floor(span*.19),my=Math.floor(floor*.27)
   for(let j=-radius;j<=radius;j++){
     const half=Math.round(Math.sqrt(radius*radius-j*j))
     const shadow=radius-1
     const inset=j+Math.floor(radius*.26)
     const cut=Math.abs(inset)<=shadow?Math.round(Math.sqrt(shadow*shadow-inset*inset)):0
     const length=cut?half-cut+Math.floor(radius*.42):half*2+1
     box(mx-half,my+j,Math.min(half*2+1,Math.max(0,length)),1,glow)
   }
   for(let i=0;i<3;i++){
     const x=left+12+i*13,y=Math.floor(floor*.35)-i
     box(x,y,12,1,'#a77a94');box(x+3,y-1,5,1,'#795679')
   }
 }
 for(let i=0;i<span-6;i+=7){
   const n=7+(i*19)%14
   box(left+2+i,floor-4-n,7,n,'#292545')
   for(let j=4;j<n-2;j+=5)box(left+4+i,floor-4-n+j,2,2,i%2?gold:'#8b6476')
 }
 for(const side of [-1,1]){
   const beam=mid+Math.floor(span*.32)*side
   box(beam,7,2,floor-10,ink);box(beam+1,7,1,floor-10,'#795063')
   for(let j=5;j<floor;j++){
     const v=j/floor
     const n=Math.round(9+14*(v-.64)**2*2.8)
     const x=side<0?left-6:left+span+6-n
     box(x,j,n,1,'#782e4a');box(x+2,j,Math.max(1,n-6),1,'#a04153')
     box(x+4,j,2,1,'#c75b5b');box(x+(side<0?n-1:0),j,1,1,'#e28764')
   }
   const u=side<0?left-7:left+span-5
   box(u,floor*.62,13,3,ink);box(u+1,floor*.62,11,2,gold)
 }
 box(0,floor-2,w,2,ink)
 box(0,2,w,2,copper);box(0,4,w,1,ink)
 for(let i=0;i<9;i++){
   const x=mid+Math.round((i-4)*w/10)
   const y=6+(i%2?0:3)
   box(x,4,1,y-3,ink);box(x-1,y,3,3,'#a05b4d')
   box(x-1,y,3,2,gold);box(x,y,1,2,glow)
 }
 const fw=Math.min(w-12,Math.round(w*.69))
 box(mid-fw/2,floor+5,fw,5,ink)
 box(mid-fw/2+1,floor+4,fw-2,3,sea)
 box(mid-fw/2+3,floor+4,fw-6,1,'#71bdab')
 box(mid-fw/2+5,floor+8,fw-10,1,'#22404c')
 // Keep a free 48 CSS px on both sides for the turn buttons.
 const unit=Math.max(1,Math.floor(Math.min((r.width-106)*d/33,(floor-12)*tile/19,11*d)))
 const x=Math.round((r.width*d-33*unit)/2),y=(floor+4)*tile
 for(const [selector,leftPx,size] of [['.person',x,16],['.cat',x+20*unit,13]] as const){
   const item=el.querySelector<SVGSVGElement>(selector)!
   item.style.width=size*unit/d+'px'
   item.style.left=(leftPx+Math.round(r.left*d)-r.left*d)/d+'px'
   item.style.top=(y-(size===16?19:9)*unit+Math.round(r.top*d)-r.top*d)/d+'px'
 }
}
export function Mirror({p,v,dir,turn,t}:{p:Profile,v:Look,dir:number,turn:(n:number)=>void,t:T}){
 const holder=useRef<HTMLDivElement>(null),sky=useRef<HTMLCanvasElement>(null)
 const actor=useRef<SVGSVGElement>(null),pet=useRef<SVGSVGElement>(null)
 useLayoutEffect(()=>{
   const el=holder.current!
   function size(){if(sky.current)fit(el,sky.current)}
   const observer=new ResizeObserver(size)
   observer.observe(el);window.addEventListener('resize',size)
   let ratio:MediaQueryList
   function watch(){
     ratio?.removeEventListener('change',watch)
     ratio=matchMedia('(resolution: '+devicePixelRatio+'dppx)')
     ratio.addEventListener('change',watch);size()
   }
   watch()
   return ()=>{observer.disconnect();window.removeEventListener('resize',size);ratio.removeEventListener('change',watch)}
 },[])
 useLayoutEffect(()=>{
   const facing=(['S','E','N','W'] as const)[dir]
   return animate((ms,_,reduced)=>{
     const pose={timeMs:reduced?0:ms,facing}
     paintActor(actor.current,pose);paintActor(pet.current,pose)
   })
 },[dir])
 return <div className="mirror" ref={holder}>
   <canvas ref={sky} aria-hidden="true"/>
   <button type="button" aria-label={t('左转','Left')} onClick={()=>turn((dir+3)%4)}>◀</button>
   <ActorSprite ref={actor} actorKey="fitting" n={p.avatar} look={v}/>
   <ActorSprite ref={pet} actorKey="companion" n={p.cat} look={v} cat/>
   <button type="button" aria-label={t('右转','Right')} onClick={()=>turn((dir+1)%4)}>▶</button>
   <div className="directions-pips" aria-hidden="true">{[0,1,2,3].map(i=><i key={i} data-on={i===dir}/>)}</div>
 </div>
}
