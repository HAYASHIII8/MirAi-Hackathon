import {useMemo,useLayoutEffect,useRef,useSyncExternalStore} from 'react'
import {piece} from '../../shared/decor.ts'
import {anchor,approach,bounds,floor,gap,nearest,obstacles,wire,type Box} from '../../shared/path.ts'
import type {GameState,Player,Position as P} from '../../shared/index.ts'
import type {Session} from './session'
import {animate,rhythm} from './clock'
import {paintActor} from './ActorSprite'
import {strideCells,facings} from './actorMotion'
import {Travel,type Body} from './motion'

type Destination={at:P;look?:P;item?:string;prop?:string;npc?:boolean}
type Actions={g:GameState;send:Session['send'];discover:(id:string)=>void;recall:(id:string)=>void;active:boolean}
const held:Record<string,P>={w:{x:0,y:-1},arrowup:{x:0,y:-1},s:{x:0,y:1},arrowdown:{x:0,y:1},a:{x:-1,y:0},arrowleft:{x:-1,y:0},d:{x:1,y:0},arrowright:{x:1,y:0}}
class Driver{
 travel:Travel
 pending?:Destination
 keys=new Set<string>()
 private keyDistance=0
 private notify=()=>{}
 current=''
 private selected=''
 private lastAct=-Infinity
 private walking=false
 subscribe=(fn:()=>void)=>{this.notify=fn;return ()=>{this.notify=()=>{}}}
 read=()=>this.current
 private mark(key:string){if(this.current!==key){this.current=key;this.notify()}}
 private candidates(){
  const {g}=this.ctx
  const list:{id:string;at:P;look:P;r:number}[]=[]
  for(const it of g.scene?.items??[]){
   // Any physically adjacent stance is usable, including the middle lane.
   for(const lane of new Set([0,g.players.findIndex(p=>p.id===g.me)]))
    list.push({id:it.id,at:approach(it,lane),look:anchor(it),r:12})
  }
  if(g.phase!=='home'&&g.phase!=='lobby')list.push({id:'clerk',at:{x:80,y:151},look:{x:62,y:133},r:14})
  if(g.phase==='home')for(const o of g.placements)list.push({id:'prop:'+piece(o),at:nearest(anchor(o),this.travel.walls),look:anchor(o),r:12})
  const p=this.travel.actor.p
  return list.filter(o=>gap(o.at,p)<=o.r).sort((a,b)=>
   Number(b.id===this.selected)-Number(a.id===this.selected)||gap(a.at,p)-gap(b.at,p))[0]
 }
 interact=(expected:string)=>{
  const {g,active,send}=this.ctx
  if(!active||!g.walk||!expected||expected!==this.current||this.pending||this.travel.moving||
   this.travel.actor.walking||this.dirty||document.hidden||!document.hasFocus()||
   document.querySelector('dialog[open],[aria-modal=true]')||performance.now()-this.lastAct<210)return
  if(this.candidates()?.id!==expected)return
  this.lastAct=performance.now()
  if(expected.startsWith('prop:')){
   const key=expected.slice(5),id=key.split('#')[0]
   if(g.souvenirs.some(s=>s.id===id))this.ctx.recall(id)
   else send({type:'use',item:key,walk:g.walk})
   return
  }
  if(expected==='clerk'){send({type:'inspect',id:expected,walk:g.walk});return}
  if(g.inspected.includes(expected)){
   const el=document.getElementById('found-'+expected)
   el?.focus({preventScroll:true});el?.scrollIntoView({block:'center'})
   return
  }
  if(send({type:'inspect',id:expected,walk:g.walk}))this.ctx.discover(expected)
 }
 visit=(key:string)=>{
  const o=this.ctx.g.placements.find(q=>piece(q)===key)
  if(o)this.go({at:nearest(anchor(o),this.travel.walls),look:anchor(o),prop:key})
 }
 private release?:{x:number;y:number;remaining:number}
 ctx:Actions
 sent:P
 elapsed=100
 dirty=false
 constructor(a:Actions,at:P,walls:Box[]){
  this.ctx=a
  this.travel=new Travel(at,walls)
  this.sent=at
 }
 cancel=()=>{
  this.keys.clear();this.release=undefined
  this.pending=undefined
  this.travel.stop();this.selected='';this.mark('')
 }
 go=(target:Destination)=>{
  if(!this.ctx.active)return
  this.keys.clear();this.release=undefined
  this.selected=target.item??(target.npc?'clerk':target.prop?'prop:'+target.prop:'')
  this.mark('')
  const dest=this.travel.go(target.at)
  this.pending=gap(target.at,dest)<1?target:undefined
 }
 approachItem=(i:P)=>approach(i,this.ctx.g.players.findIndex(p=>p.id===this.ctx.g.me))
 guide=(id:string|null)=>{
  if(!id||!this.ctx.active)return
  const item=this.ctx.g.scene?.items.find(o=>o.id===id)
  if(!item&&id!=='npc')return
  // The guide can move the camera, never the traveller or the interaction.
  const el=id==='npc'?document.querySelector('#map .npc'):document.querySelector('[data-testid="item-'+CSS.escape(id)+'"]')
  el?.scrollIntoView({block:'nearest',inline:'center',behavior:'instant'})
 }
 inspect=(item:P&{id:string})=>this.go({at:this.approachItem(item),look:anchor(item),item:item.id})
 npc=()=>this.go({at:{x:80,y:151},look:{x:62,y:133},npc:true})
 spot=(p:P)=>this.go({at:bounds(p)})
 step=(x:number,y:number)=>{
  if(!this.ctx.active)return
  const here=this.travel.actor.p
  this.spot({x:here.x+x*13,y:here.y+y*13})
 }
 steer=(x:number,y:number)=>{
  if(!this.ctx.active)return
  this.pending=undefined
  this.selected='';this.mark('');this.travel.steer(x,y)
 }
 key=(key:string,down:boolean)=>{
  if(!held[key]||!down&&!this.keys.has(key))return
  if(down){this.keys.add(key);this.keyDistance=this.travel.actor.distance}
  else this.keys.delete(key)
  let x=0,y=0
  for(const k of this.keys){x+=held[k].x;y+=held[k].y}
  // A diagonal chord is released one key at a time. Keep the old tangent
  // for a brief partial release, never defer a new press or a full stop.
  this.release=undefined
  if(!down&&this.keys.size&&this.travel.axis){
   this.release={x,y,remaining:26}
   return
  }
  // Minimum travel per short key tap, independent of which frame delivered up.
  const short=13-(this.travel.actor.distance-this.keyDistance)
  if(!down&&!this.keys.size&&this.travel.axis&&short>0){
   const a=this.travel.axis
   this.step(a.x*short/13,a.y*short/13)
  }else this.steer(x,y)
 }
 send:Session['send']=m=>{
  if(m.type==='move'){this.spot(floor(m));return true}
  if(m.type==='use'){
   const o=this.ctx.g.placements.find(q=>piece(q)===m.item)
   if(!o)return false
   if(this.current==='prop:'+m.item)this.interact(this.current)
   else this.visit(m.item)
   return true
  }
  return this.ctx.send(m)
 }
 update(dt:number){
  const {g,active}=this.ctx
  const t=this.travel
  this.elapsed+=dt
  const d=this.pending
  const id=d?.item
  if(id&&!g.scene?.items.some(o=>o.id===id))this.cancel()
  if(!active&&(this.pending||t.moving))this.cancel()
  if(this.release&&(this.release.remaining-=dt)<=0){
   this.steer(this.release.x,this.release.y)
   this.release=undefined
  }
  t.advance(dt)
  const p=t.actor.p
  if(gap(this.sent,p)>.00001||this.walking&&!t.moving)this.dirty=true
  this.walking=t.moving
  if(this.pending&&!t.moving){
   if(gap(p,this.pending.at)>.1)this.selected=''
   this.pending=undefined
  }
  const stopped=!t.moving&&!t.actor.walking&&!this.pending
  const close=stopped&&active?this.candidates():undefined
  if(close&&this.current!==close.id){
   const previous=t.actor.face
   t.actor.look(close.look)
   if(previous!==t.actor.face)this.dirty=true
  }
  if(this.dirty&&(this.elapsed>=100||!t.moving&&this.elapsed>=32)){
   const ok=this.ctx.send({type:'move',...wire(p),halt:!t.moving,walk:g.walk,facing:t.actor.face})
   if(!ok){this.cancel();this.dirty=false;return}
   this.sent=p;this.elapsed=0;this.dirty=false
  }
  // No action is queued here. Only a new key or explicit button can interact.
  this.mark(stopped&&!this.dirty&&close?close.id:'')
 }
}
export function useWalk(ctx:Actions,status:Session['status']){
 const {g}=ctx
 const me=g.players.find(p=>p.id===g.me)
 const scope=JSON.stringify([g.me,g.walk,g.cases?.epoch,g.code,g.channel,g.phase,g.room,g.chapter,g.story?.step,status])
 const walls=useMemo(()=>obstacles(g.phase,g.placements),[scope,g.decor?.version])
 const driver=useMemo(()=>new Driver(ctx,floor(me??{x:50,y:72}),walls),[scope])
 useLayoutEffect(()=>{
  driver.ctx=ctx
  if(driver.travel.walls!==walls){driver.cancel();driver.travel.change(walls)}
  if(!ctx.active)driver.cancel()
 })
 useLayoutEffect(()=>{
  const up=(e:KeyboardEvent)=>driver.key(e.key.toLowerCase(),false)
  const blur=()=>driver.cancel()
  const exit=()=>{if(document.hidden)driver.cancel()}
  window.addEventListener('mirai:cases',driver.cancel)
  window.addEventListener('keyup',up)
  window.addEventListener('blur',blur)
  document.addEventListener('visibilitychange',exit)
  return ()=>{
   driver.cancel()
   window.removeEventListener('mirai:cases',driver.cancel)
   window.removeEventListener('keyup',up)
   window.removeEventListener('blur',blur)
   document.removeEventListener('visibilitychange',exit)
  }
 },[driver])
 const ready=useSyncExternalStore(driver.subscribe,driver.read)
 return {driver,scope,walls,ready}
}
function metadata(node:HTMLElement,b:Body){
 if(node.dataset.face!==b.face)node.dataset.face=b.face
 if(b.walking!==node.hasAttribute('data-walking'))node.toggleAttribute('data-walking',b.walking)
 const step=String(Math.floor(b.phase*16))
 if(node.dataset.stride!==step)node.dataset.stride=step
}
export function useClerk(active:boolean){
 const clerk=useRef<SVGSVGElement>(null)
 useLayoutEffect(()=>{
  if(active)return animate((time,dt,reduced)=>{paintActor(clerk.current,{facing:'S',timeMs:reduced?0:time})})
 },[active])
 return clerk
}
function illustrator(el:HTMLElement,b:Body,pet:boolean){
 const svg=el.querySelector<SVGSVGElement>('svg[data-actor-motion]')!
 b.stride=strideCells
 let weight=0,turn=0,lag=0,prev=b.face,distance=b.distance
 return (time:number,dt:number,reduced:boolean)=>{
  const speed=dt?(b.distance-distance)*1000/dt:0
  distance=b.distance
  const angle=(facings.indexOf(b.face)-facings.indexOf(prev)+12)%8-4
  if(angle)turn=Math.max(-1,Math.min(1,angle/2))
  else turn=Math.sign(turn)*Math.max(0,Math.abs(turn)-dt/120)
  lag+=(turn-lag)*(1-Math.exp(-dt/64))
  prev=b.face
  const moving=speed>.01&&!el.closest('.sit,.tea,.admire,.hug,.hold,.dance')
  weight=reduced?0:Math.max(0,Math.min(1,weight+(moving?dt/92:-dt/160)))
  paintActor(svg,{timeMs:reduced?0:time,facing:b.face,moving,weight,speed,
   phase:reduced?0:b.phase,run:pet?b.run:0,turn:reduced?0:turn,lead:reduced?0:b.lead,lag:reduced?0:lag})
 }
}
export function useWalker(p:Player,self:boolean,driver:Driver,walls:Box[]){
 const node=useRef<HTMLDivElement>(null)
 const t=useMemo(()=>self?driver.travel:new Travel(floor(p),walls,p.facing),[self,driver,p.id])
 useLayoutEffect(()=>{
  if(!self){
   if(t.walls!==walls)t.change(walls)
   t.sample(floor(p),p.serial,p.facing)
  }
 },[t,walls,p.x,p.y,p.serial,p.facing,self])
 useLayoutEffect(()=>{
  const el=node.current!,pet=el.querySelector<HTMLElement>('.pet')!
  const offset=rhythm(p.id)*4000
  const human=illustrator(el,t.actor,false),companion=illustrator(pet,t.pet,true)
  t.actor.phase=rhythm(p.id)
  t.pet.phase=(rhythm(p.id)+.23)%1
  let x=-1,y=-1,u=NaN,v=NaN,previous='-'
  const stage=el.closest('.scene')
  function draw(time:number,dt:number,reduced:boolean){
   if(document.hidden)return
   if(self)driver.update(dt)
   else t.advance(dt)
   const a=t.actor,b=t.pet
   const ax=Math.round(a.p.x),ay=Math.round(a.p.y)
   if(x!==ax){x=ax;el.style.left=x+'px'}
   if(y!==ay){
    y=ay;el.style.top=y+'px';el.style.zIndex=String(Math.floor(y/20))
    el.toggleAttribute('data-near-sign',y<160)
   }
   const px=Math.round(b.p.x)-ax+2,py=ay-Math.round(b.p.y)
   if(px!==u){u=px;pet.style.left=px+'px'}
   if(py!==v){v=py;pet.style.bottom=py+'px'}
   if(self&&stage){
    const target=driver.current
    if(target!==previous){
     previous=target
     for(const marker of stage.querySelectorAll<HTMLElement>('.marker,.npc,.prop')){
      marker.toggleAttribute('data-reachable',marker.dataset.testid==='item-'+target||!!marker.dataset.piece&&target==='prop:'+marker.dataset.piece||target==='clerk'&&marker.classList.contains('npc'))
     }
    }
   }
   metadata(el,a);metadata(pet,b)
   human(time+offset,dt,reduced);companion(time+offset,dt,reduced)
  }
  draw(0,0,false)
  return animate(draw)
 },[driver,self,t,p.id])
 return node
}
