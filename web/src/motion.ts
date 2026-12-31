import type {Position as P} from '../../shared/index.ts'
import {bearing,bounds,clear,gap,nearest,open,route,type Box,type Face} from '../../shared/path.ts'
export const pace=46
const sub=(a:P,b:P)=>({x:a.x-b.x,y:a.y-b.y})
const unit=(x:number,y:number)=>{
 const n=Math.hypot(x,y)
 return n>.08?{x:x/n,y:y/n}:null
}
const plus=(a:P,v:P,d:number)=>({x:a.x+v.x*d,y:a.y+v.y*d})
const zero={x:0,y:0}
function toward(n:number,to:number,nudge:number){return n<to?Math.min(to,n+nudge):Math.max(to,n-nudge)}
export class Body {
 p:P
 face:Face='S'
 distance=0
 walking=false
 phase=0
 stopped=0
 stride?:(face:Face,pet:boolean,run:number)=>number
 run=0
 lead=0
 constructor(p:P){this.p=p}
 step(p:P,span:number){
  const d=gap(this.p,p)
  if(d<.00001)return
  this.face=bearing(p.x-this.p.x,p.y-this.p.y,this.face)
  this.distance+=d
  this.phase=(this.phase+d/(this.stride?.(this.face,span===19,this.run)??span))%1
  this.walking=true
  this.stopped=0
  this.p=p
 }
 look(p:P){this.face=bearing(p.x-this.p.x,p.y-this.p.y,this.face,true)}
 age(dt:number){
  this.stopped+=dt
  if(this.stopped>.045)this.walking=false
 }
}
export class Travel{
 actor:Body
 pet:Body
 walls:Box[]
 path:P[]=[]
 velocity=0
 axis:P|null=null
 private lastAxis=zero
 private trail:P[]=[]
 private following=false
 private settle?:P
 private flank?:P
 private lastFoot?:P
 private separated=false
 private petSpeed=0
 private remoteSpeed=0
 private remoteFacing?:Face
 private serial=-1
 private lastReceived?:P
 private remote=false
 constructor(at:P,walls:Box[],dir?:Face){
  this.walls=walls
  const start=nearest(at,walls)
  this.actor=new Body(start)
  this.actor.face=dir??'S'
  const offsets=[{x:17,y:1},{x:-17,y:1},{x:0,y:14},{x:0,y:-14}]
  const beside=offsets.map(o=>plus(start,o,1)).find(q=>open(q,walls)&&clear(start,q,walls))
  this.pet=new Body(beside??start)
 }
 get moving(){return !!(this.axis||this.velocity||this.path.length)}
 stop(){
  this.axis=null;this.velocity=0;this.path=[];this.remoteSpeed=0
 }
 change(walls:Box[]){
  this.stop()
  this.walls=walls;this.trail=[];this.settle=undefined;this.flank=undefined;this.lastFoot=undefined;this.separated=false;this.lastReceived=undefined
  this.go(this.actor.p)
  this.trail=route(this.pet.p,this.actor.p,walls)
  this.following=!!this.trail.length
 }
 go(goal:P){
  this.axis=null;this.remote=false
  this.path=route(this.actor.p,goal,this.walls)
  if(!this.path.length)this.velocity=0
  return this.path.at(-1)??this.actor.p
 }
 steer(x:number,y:number){
  this.remote=false;this.path=[]
  this.axis=unit(x,y)
  if(this.axis)this.lastAxis=this.axis
 }
 sample(goal:P,serial?:number,face?:Face){
  if(serial!==undefined&&serial<=this.serial)return
  if(serial!==undefined)this.serial=serial
  if(this.lastReceived&&gap(this.lastReceived,goal)<.0001&&this.remoteFacing===face)return
  this.lastReceived=goal
  this.remote=true;this.remoteFacing=face;this.axis=null
  this.path=route(this.actor.p,goal,this.walls)
  const d=this.path.reduce((n,p,i)=>n+gap(p,this.path[i-1]??this.actor.p),0)
  // Sample at ~10 Hz, chase the most recent position in a bounded time.
  // Never enqueue the obsolete tail of a prior route.
  this.remoteSpeed=Math.min(1.45*pace,d/.11)
  if(!this.path.length){this.velocity=0;if(face)this.actor.face=face}
 }
 private travel(dt:number){
  const b=this.actor
  if(this.path.length){
   const d=this.path.reduce((n,q,i)=>n+gap(q,this.path[i-1]??b.p),0)
   const v=this.remote?this.remoteSpeed:Math.min(pace,Math.sqrt(2*1100*d))
   this.velocity=this.remote?v:toward(this.velocity,v,dt*560)
   let left=dt*this.velocity
   while(this.path.length&&left>0){
    const target=this.path[0],l=gap(target,b.p)
    if(left>=l-1e-6){
     b.step(target,28);left-=l;this.path.shift()
     this.footprint(true)
    }else{
     b.step(plus(b.p,sub(target,b.p),left/l),28)
     break
    }
   }
   if(!this.path.length){
    this.velocity=0
    if(this.remote&&this.remoteFacing)b.face=this.remoteFacing
   }
  }else if(this.axis||this.velocity){
   this.velocity=toward(this.velocity,this.axis?pace:0,dt*(this.axis?560:750))
   const to=bounds(plus(b.p,this.lastAxis,dt*this.velocity))
   const pts=[to,{x:to.x,y:b.p.y},{x:b.p.x,y:to.y}]
   const dest=pts.find(q=>gap(q,b.p)>.00001&&open(q,this.walls)&&clear(b.p,q,this.walls))
   if(dest)b.step(dest,28)
   else this.velocity=0
  }
 }
 private footprint(turn=false){
  const end=this.trail.at(-1)??this.pet.p
  const tail=this.actor.p
  if(gap(tail,end)<(turn?.01:4))return
  if(clear(end,tail,this.walls))this.trail.push(tail)
  else this.trail.push(...route(end,tail,this.walls))
  if(this.trail.length>64)this.trail=route(this.pet.p,tail,this.walls)
 }
 private follow(dt:number){
  const b=this.pet
  const distance=gap(b.p,this.actor.p)
  b.lead=0
  const pos=this.actor.p
  const foot=this.lastFoot
  this.lastFoot=pos
  // When the owner reverses toward the companion, yield to the free side
  // instead of waiting for the owner to walk through a stationary pet.
  if(foot&&!this.flank&&distance<20&&gap(foot,pos)>.001){
   const tangent=plus(zero,sub(pos,foot),1/gap(foot,pos))
   const normal={x:-tangent.y,y:tangent.x}
   const off=sub(b.p,pos)
   const forward=off.x*tangent.x+off.y*tangent.y
   const lateral=off.x*normal.x+off.y*normal.y
   if(forward>9&&Math.abs(lateral)<11){
    const sign=lateral>0?1:-1
    const side=[sign,-sign].map(k=>plus(b.p,normal,16*k-lateral))
     .find(p=>open(p,this.walls)&&clear(b.p,p,this.walls))
    if(side){this.flank=side;this.settle=undefined;this.trail=[];this.following=true}
   }
  }
  if(this.flank){
   const d=gap(b.p,this.flank)
   this.petSpeed=toward(this.petSpeed,Math.min(pace*1.22,Math.sqrt(1100*d)),dt*540)
   b.run=Math.min(1,Math.max(0,(this.petSpeed-21)/22))
   if(d<=this.petSpeed*dt+.001){
    b.step(this.flank,19)
    this.flank=undefined
    this.trail=route(b.p,pos,this.walls)
    this.following=false;this.petSpeed=0
   }else b.step(plus(b.p,sub(this.flank,b.p),dt*this.petSpeed/d),19)
   return
  }
  // If the owner stops over the pet, take a short step to a free flank.
  // Pick once. Never alternate sides while idle or step through a corner.
  if(this.actor.walking||this.moving){
   this.settle=undefined
   this.separated=false
  }else if(!this.separated&&distance<15){
   this.separated=true
   const dest=[0,Math.PI,Math.PI/4,-Math.PI/4,Math.PI*.75,-Math.PI*.75,Math.PI/2,-Math.PI/2]
    .map(a=>plus(this.actor.p,{x:Math.cos(a),y:Math.sin(a)},17))
    .filter(p=>open(p,this.walls)&&clear(b.p,p,this.walls))
    .sort((x,y)=>gap(x,b.p)-gap(y,b.p))
   if(dest[0]){this.settle=dest[0];this.following=true;this.trail=[]}
  }
  if(this.settle){
   const d=gap(this.settle,b.p)
   this.petSpeed=toward(this.petSpeed,Math.min(34,Math.sqrt(540*d)),dt*340)
   b.run=0
   if(d<=this.petSpeed*dt+.001){
    b.step(this.settle,19);this.settle=undefined;this.following=false;this.petSpeed=0
   }else b.step(plus(b.p,sub(this.settle,b.p),dt*this.petSpeed/d),19)
   return
  }
  this.footprint()
  if(!this.trail.length)return
  if(gap(b.p,this.actor.p)<21&&clear(b.p,this.actor.p,this.walls)){
   this.trail=[this.actor.p]
  }
  const len=this.trail.reduce((n,q,i)=>n+gap(q,this.trail[i-1]??b.p),0)
  const trapped=!open(b.p,this.walls)
  const leash=16+Math.min(1,this.velocity/pace)*4
  if(len>leash+2||trapped)this.following=true
  if(len<=16.01&&!trapped){this.following=false;this.petSpeed=0}
  if(!this.following)return
  const target=trapped?22:Math.min(1.42*pace,Math.sqrt(800*(len-16)),Math.max(10,(len-leash)*7+this.velocity*.8))
  this.petSpeed=toward(this.petSpeed,target,dt*480)
  // Look through a corner before the paws reach the vertex. The route
  // itself still uses every contact point, even in the reduced-motion mode.
  const [corner,next]=this.trail
  if(next&&gap(b.p,corner)<6){
   const a=sub(corner,b.p),c=sub(next,corner)
   b.lead=Math.atan2(a.x*c.y-a.y*c.x,a.x*c.x+a.y*c.y)/Math.PI
  }
  b.run=Math.max(0,Math.min(1,(this.petSpeed-21)/22))
  let left=Math.min(this.petSpeed*dt,trapped?len:len-16)
  while(left>0&&this.trail.length){
   const dest=this.trail[0],d=gap(b.p,dest)
   if(d<=left){b.step(dest,19);this.trail.shift();left-=d}
   else{b.step(plus(b.p,sub(dest,b.p),left/d),19);break}
  }
 }
 advance(dtMs:number){
  if(!this.moving&&!this.actor.walking&&!this.pet.walking&&!this.following&&gap(this.actor.p,this.pet.p)>=15)return
  let remaining=Math.max(0,Math.min(dtMs,90))/1000
  while(remaining>1e-9){
   const dt=Math.min(1/120,remaining)
   this.actor.age(dt);this.pet.age(dt)
   this.travel(dt);this.follow(dt)
   remaining-=dt
  }
 }
}
