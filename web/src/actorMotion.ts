import type {Look} from '../../shared/look'
import {dye,fur,hair,skin} from './layers'

// Screen space, clockwise. All lengths here are in the original 360 × 210 scene.
export const facings=['N','NE','E','SE','S','SW','W','NW'] as const
export type Facing=typeof facings[number]
export type ActorPose={
 facing:Facing
 timeMs:number
 phase?:number       // one full stride, advanced by actual distance in the caller
 moving?:boolean
 speed?:number       // cells/s, controls extension, never advances the clock
 weight?:number      // 1 = full gait, decay to 0 over 120–200 ms after stopping
 run?:number         // optional override, 0 = walk, 1 = catch-up trot
 lead?:number
 lag?:number
 turn?:number        // signed impulse [-1,1], positive clockwise, relax to zero
}
export const gaitFrames=16
const {floor,round,min,max,abs,sin,cos,PI}=Math
const unit=(x:number)=>min(1,max(0,x))
const wrap=(p:number)=>p-floor(p)
const wave=(p:number)=>sin(2*PI*p)
const ease=(p:number)=>p*p*(3-2*p)
const ledge=(x:number)=>round(min(1,max(-1,x)))
const ink='#271e39',cream='#fff5db',rose='#dc7469'
const ramps=new Map<string,string>()
function shade(col:string,amount=-.34){
 const id=col+amount
 const found=ramps.get(id)
 if(found)return found
 const dest=amount<0?ink:cream
 let rgb='#'
 for(let i=1;i<7;i+=2){
  const a=parseInt(col.slice(i,i+2),16),b=parseInt(dest.slice(i,i+2),16)
  rgb+=round(a+(b-a)*abs(amount)).toString(16).padStart(2,'0')
 }
 ramps.set(id,rgb)
 return rgb
}

// Only left/right counterparts share construction. Elevation, visible surfaces,
// joint projection and depth order differ for all five canonical views.
function view(f:Facing){
 const back=f.startsWith('N'),front=f.startsWith('S'),mirror=f.endsWith('W')
 const profile=!front&&!back,diagonal=f.length===2
 const dx=profile?1:diagonal?Math.SQRT1_2:0,dy=(back?-1:1)*(diagonal?Math.SQRT1_2:profile?0:1)
 return {back,front,mirror,profile,diagonal,dx,dy}
}
export function strideCells(f:Facing,pet=false,run=0){
 const {profile,diagonal}=view(f)
 // Shorter projected stride in depth. The two contacts are half a stride apart.
 return pet?(profile?8:diagonal?6:4)+unit(run)*(profile?3:2):(profile?12:diagonal?8:6)
}

export function actorTiming(key:string,pet=false){
 let seed=0
 for(const ch of key+(pet?'/pet':'/person'))seed=(Math.imul(seed,31)+ch.charCodeAt(0))>>>0
 seed=Math.imul(seed^(seed>>>16),0x9e3779b1)>>>0
 return {period:(pet?2440:3330)+seed%721,offset:(seed>>>8)/16777216}
}
type Timing=ReturnType<typeof actorTiming>
export function samplePose(p:ActorPose,clock:Timing){
 const weight=unit(p.weight??((p.moving??((p.speed??0)>0))?1:0))
 const run=unit(p.run??((p.speed??0)-21)/22)
 const stride=round(wrap(p.phase??0)*gaitFrames)%gaitFrames
 const breath=wrap(p.timeMs/clock.period+clock.offset+1e-10)
 const idle=floor(breath*16)
 const blink=breath>.778&&breath<.778+112/clock.period
 const turn=round(max(-1,min(1,p.turn??0))*4)/4
 return {facing:p.facing,gait:stride/gaitFrames,idle,idlePhase:idle/16,blink,
  weight:round(weight*8)/8,run:round(run*8)/8,turn,lead:round((p.lead??0)*4)/4,lag:round((p.lag??turn)*8)/8}
}
export type PoseSample=ReturnType<typeof samplePose>

// A dense, transparent pixel grid. Build the silhouette once after all of the
// internal occlusions, so there are no double outlines on moving joints.
function pixels(w:number,h:number,mirror:boolean){
 const data=Array<string>(w*h).fill('')
 function dot(x:number,y:number,c:string){
  if(x>=0&&y>=0&&x<w&&y<h)data[y*w+(mirror?w-1-x:x)]=c
 }
 function box(x:number,y:number,width:number,height:number,c:string){
  for(let j=y;j<y+height;j++)for(let i=x;i<x+width;i++)dot(i,j,c)
 }
 function line(x:number,y:number,endX:number,endY:number,col:string,width=1){
  const count=max(1,abs(x-endX),abs(y-endY))
  for(let i=0;i<=count;i++)box(round(x+(endX-x)*i/count),round(y+(endY-y)*i/count),width,1,col)
 }
 function finish(){
  const rim=data.slice()
  for(let i=0;i<data.length;i++)if(!data[i]&&(
   (i%w&&data[i-1])||(i%w!==w-1&&data[i+1])||data[i-w]||data[i+w]
  ))rim[i]=ink
  return rim
 }
 return {dot,box,line,finish}
}

// During support the foot travels backwards exactly as fast as the root moves
// forwards. Recovery curves over the ground and eases through heel strike.
export function stepAt(phase:number,stride:number,support=.5){
 const t=wrap(phase),swing=unit((t-support)/(1-support))
 const reach=stride*support
 const roll=stride*(1-support)*swing*(1-swing)*(2*swing-1)
 const travel=t<support?reach/2-t*stride:reach*(ease(swing)-.5)+roll
 return {travel,lift:sin(PI*swing),toe:t>=support&&swing<.5,ground:t<support}
}

function person(v:Look,m:PoseSample,legacy:boolean){
 const {front,back,profile,diagonal,dx,dy,mirror}=view(m.facing)
 const {dot,box,line,finish}=pixels(16,19,mirror)
 const {weight:w,gait:g,idlePhase:i,blink}=m
 const turn=m.turn*(mirror?-1:1)
 const s=skin[v.skin],f=hair[v.hairColor],a=legacy?'#ffce66':dye[v.accent]
 const t=legacy?['#ef7060','#4eb9ae','#ac87ef','#edab3e'][v.shirt]:dye[v.shirt]
 const p=legacy?'#494171':dye[v.pants],b=legacy?'#ffce66':dye[v.boots]
 const fd=shade(f),fh=shade(f,.34),sd=shade(s,-.22),td=shade(t),pd=shade(p),bd=shade(b)
 const side=dx>0
 const reach=cos(g*2*PI)*w
 const load=wave(g)*w
 const air=(1-w)*wave(i-.12)
 const rise=+(w>.4?wave(2*g-.22)>.32:air>.68)
 const sway=ledge((1-dx)*load*.75+turn*.75)
 const lean=ledge(dx*(.34+m.run*.55)*w+turn*dy*.7)
 const headX=lean+sway,headY=-rise
 const drift=(1-w)*wave(i-.30)+w*wave(g-.14)
 const flick=ledge(drift-turn*.6)
 const half=3+v.build-(profile?1:0)
 const l=8-half+sway,r=7+half+sway,top=10-rise
 const stride=strideCells(m.facing)
 const legs=[-1,1].map(side=>{
  // Negative side projects to the viewer's left in a south-facing pose.
  const phase=wrap(g+(side===1?.5:0))
  const step=stepAt(phase,stride)
  const near=side===-1
  const depth=-side*dx
  const len=step.travel*w
  const x=round(7+side*dy*2+len*dx)
  const groundY=17-w*abs(dy)*.8-dx*(near?0:1)+len*dy
  const y=min(17,round(groundY-step.lift*(1.12+.58*dx+.3*m.run)*w))
  return {side,near,step,x,y,depth,len,phase}
 })
 legs.sort((u,v)=>(u.depth-v.depth)*2+(u.len-v.len)*dy)
 for(const {side,step,near,x,y,phase} of legs){
  const shadow=dx>0?!near:step.travel*dy*w<-.3
  const hip=round(7+side*dy*1.6)+sway
  const knee=round((hip+x)*.5+dx*(step.lift*w*1.5+.3))
  const leg=v.bottom===1?shadow?sd:s:shadow?pd:p
  line(hip,13-rise,knee,min(15,y-1),leg,2)
  line(knee,min(15,y-1),x,y-1,leg,2)
  if(!v.bottom)dot(hip,14,pd)
  const toe=side*dy+dx*2>=0?x+2:x-1
  const push=step.toe&&w>.5
  if(v.shoe===1)box(x,y-1,2,1,shadow?bd:b)
  box(x,y,2,1,shadow?bd:b)
  dot(toe,y-(back&&!profile&&!push?1:0),shadow?bd:b)
  if(push){dot(x,y-1,bd);dot(toe,y,b)}
  if(v.shoe===2)dot(front?toe:x,y,cream)
  else if(back)dot(x+(side===1?1:0),y,bd)
  else if(!shadow)dot(x,y,shade(b,.26))
  // The leading toe tips up for first contact and settles under load.
  if(w>.5&&phase===0){dot(toe,y-1,b);dot(x,y,bd)}
 }

 // Far arm, tunic, near arm. Opposite the leg on the same side.
 function arm(side:number){
  const near=side===-1
  const armSide=dy*side
  const swing=side*reach
  const nearSide=side<0?1:-1
  const anchor=round(7+(half+.15)*armSide)+sway
  const idleHand=(1-w)*wave(i+(near?.04:-.16))
  const shoulder=top+1+(air<-.58&&near?1:0)
  const elbowX=round(anchor+dx*swing*1.25+armSide*.55)
  const handX=round(anchor+dx*(swing*(3.1+m.run*.5)+.45+idleHand*.75)+armSide*(.65+idleHand*.55)-turn*.6)
  const handY=round(13.6-rise+.35*nearSide*dx+idleHand*.54+dy*swing*.8-abs(swing)*.8)
  const sleeve=side===1&&dx?td:t
  line(anchor,shoulder-1,elbowX,shoulder+1,sleeve,2)
  if(v.top===1)line(elbowX,shoulder+1,handX,handY-1,sleeve,2)
  else line(elbowX,shoulder+1,handX,handY-1,side===1&&dx?sd:s,2)
  if(dx&&near){
   dot(anchor-1,shoulder,td)
   dot(elbowX-1,shoulder+1,td)
   dot(anchor,shoulder,shade(t,.36))
  }
  if(v.top===1)box(handX,handY-1,2,1,shade(sleeve,.28))
  box(handX,handY,2,1,side===1&&dx?sd:s)
  dot(handX+(armSide>0?1:0),handY,sd)
  if(swing*dy>.48)dot(handX+(armSide<0?1:0),handY+1,s)
 }
 arm(1)
 if(!side)arm(-1)
 const waist=13-(w>.4?rise:0)
 box(l,top,r-l+1,waist-top+1,t)
 box(r,top,1,waist-top+1,td)
 box(l,top,1,2,shade(t,.3))
 if(v.presentation===2)box(l-1,top,r-l+3,2,t)
 if(v.presentation===1)box(l-1,waist,r-l+3,1,td)
 if(v.top===2)box(l,waist-1,r-l+1,1,a)
 const centre=8+sway+round(dx*2+turn*.7)
 if(v.top===1){
  if(!back){
   box(centre-1,top,1,waist-top+1,cream)
   dot(centre,top+2,a)
  }else box(l+1,top+1,r-l-1,1,td)
 }
 if(v.top===3){
  box(l+1,waist-1,r-l-1,2,p)
  for(const x of [l+1,r-1]){box(x,top,1,3,p);dot(x,waist-1,cream)}
 }
 if(!back)box(centre-1,top,2,1,s)
 if(!back&&v.top===0){
  dot(centre-2,top,cream);dot(centre+1,top,cream)
  dot(centre-1,top+1,shade(t,.45))
 }
 box(l+1,waist+1,r-l-1,1,pd)
 const hem=ledge(w*wave(g-.08)+(1-w)*wave(i-.44))
 if(v.bottom){
  const edge=(v.bottom===2?16:15)-rise- +(w>.4&&!rise&&!profile)
  box(l,waist+1,r-l+1,edge-waist,p)
  box(l-1+hem,edge,r-l+3,1,v.bottom===2?cream:pd)
  dot(l+1+hem,edge-1,pd);dot(r-1+hem,edge-1,pd)
 }else{
  box(l+1,waist,r-l-1,1,td)
  dot((hem<0?l:r),waist+(hem?1:0),t)
 }
 if(side)arm(-1)
 if(v.accessory===3){
  const end=round(5+sway-dx*1.8)+flick
  line(5+sway,top,end,top+2+ +(drift<-.25),shade(a),2)
  box(end,top+2+ +(drift<-.25),2,1,a)
  box(l,top,r-l+1,1,a)
  dot(l+1,top,cream)
 }

 // Head coordinates stay local. Rear and rear-quarter views never enter the
 // eye/eyewear branch. The exposed ear, nape and fringe define the turn.
 function patch(x:number,y:number,n:number,h:number,c:string){box(headX+x,headY+y,n,h,c)}
 function pin(x:number,y:number,c:string){dot(headX+x,headY+y,c)}
 const locks=ledge((1-w)*wave(i-.04)+w*wave(g-.32))
 const bangs=ledge((1-w)*wave(i-.56)+w*wave(2*g-.31))
 const left=profile?3:2,right=profile?11:12
 if(v.hair===1){
  patch(left,5,right-left+1,5,fd)
  for(const x of [left,right-1]){
   if(side&&x>7&&!back)continue
   patch(x,8,2,3,f)
   patch(x+flick,11,2,1,fd)
   pin(x+locks,12,fh)
  }
 }
 if(v.hair===2){
  const braid=mirror&&!side?13:2
  patch(braid-1,5,2,4,fd)
  patch(braid-1+flick,8,2,2,f)
  pin(braid+flick,9,fh)
  patch(braid-1+locks,10,2,1,cream)
  pin(braid+locks,11,f)
 }
 if(v.hair===3){
  for(const x of profile?[3]:[3,10]){
   patch(x,1,3,3,fd);patch(x,1,2,2,f);pin(x,1,fh)
  }
 }
 if(v.hair===4){
  patch(5,1,4,2,fd);patch(6,1,2,1,fh)
  pin(5+locks,1,f);patch(5,2,4,1,a)
 }
 patch(4,2,7+(v.hair===4?0:1),2,f)
 patch(3,3,10,5,f)
 patch(left,4,right-left+1,4,fd)
 patch(3,4,9,4,f)
 if(v.hair===0){patch(5,1,5,1,f);pin(10+locks,2,f)}
 // Two staggered locks cross the contour at different points of the breath.
 const fly=ledge((1-w)*wave(i+.13)+w*wave(g+.22))
 pin(left-1,5+locks,fd)
 if(locks!==fly)pin(left-1,6+fly,fd)
 pin(right,3+fly,f)
 if(!back){
  const cheek=profile?7:diagonal?5:3
  patch(cheek,5,13-cheek,4,s)
  patch(cheek+1,9,12-cheek-(profile?0:1),1,s)
  patch(cheek,5,1,4,sd)
  if(profile){pin(13,8,s);pin(12,9,sd);pin(7,9,fd)}
  if(side){patch(cheek-1,7,2,2,s);pin(cheek-1,8,sd)}
  else{pin(2,7,sd);pin(13,7,sd)}
  for(let x=cheek;x<=12;x++){
   const depth=[0,(x+1)%3===0?2:x%2,+(x<9+ +side)+ +(x===cheek),+(x!==8+ +side)][v.fringe]
   patch(x,5,1,depth,f)
  }
  if(v.fringe)pin(cheek+2+bangs,5,f)
  else{pin(cheek+1,5,fd);pin(cheek+2,5,fd);pin(11,5,f)}
  patch(cheek-1,5,1,2+ +(locks<0),f)
  if(!side)patch(12,5,1,1+ +(locks>0),f)
  const eyes=profile?[11]:diagonal?[7,11]:[5,10]
  const beard=v.face===2
  for(const x of eyes){
   const outside=x<9?-1:1
   if(v.accessory===1){
    patch(x-1,6,3,1,a);patch(x-1,8,3,1,shade(a))
    pin(x-1,7,a);pin(x+1,7,a)
    if(!profile)patch(eyes[0]+2,7,eyes[1]-eyes[0]-3,1,ink)
    else patch(8,7,2,1,a)
   }
   if(blink){patch(x- +(x>=9),8,2,1,ink)}
   else{
    pin(x,7,ink)
    if(v.eyes!==1)pin(x,8,dye[v.iris])
    else pin(x-outside,7,dye[v.iris])
    if(v.eyes===2)pin(x+outside,6,ink)
   }
   if(v.face===1)pin(x+outside,8,rose)
  }
  if(beard)patch(side?10:6,9,profile?2:3,1,fd)
  else pin(profile?12:diagonal?10:8,9,rose)
 }else{
  patch(3,5,10,4,f)
  patch(4,8,8,2,fd)
  patch(4,7,7,2,f)
  patch(5,7,2,1,shade(f,-.16));patch(9,8,2,1,shade(f,-.16))
  if(diagonal){patch(11,6,2,3,sd);pin(11,7,s);pin(12,6,fd)}
  if(v.hair===1){
   patch(4,8,8,3,f);patch(4+flick,11,7,1,fd)
   for(const x of [5,8,10])pin(x+locks,10,fh)
  }else{
   patch(6+flick,9,2,1,f)
   pin(4+locks,8,fd)
  }
 }
 // A fixed light source remains on the left of the scene across turns.
 const glint=mirror?9:4
 patch(glint,3,3,1,fh)
 pin(glint+ +(mirror)+1,3,shade(f,.6))
 pin(glint+bangs,4,fh)
 pin(left,6+ +(locks>0),fh)
 if(v.accessory===2){
  patch(left,4,right-left+1,1,a);patch(left+1,3,2,2,shade(a,.4))
  pin(left,5+ +(locks<0),a)
 }
 // Small delayed curl on the shaded temple. Its tip opens and closes as
 // the head rises, while the far locks above lag in the other direction.
 const curl=round(1.55*((1-w)*wave(i-.10)+w*wave(g-.03)))
 patch(left,5,1,2+curl,fd)
 pin(left,6+curl,fh)
 return finish()
}

// Lateral-sequence walk: hind, same-side fore, opposite hind, opposite fore.
// At speed each forelimb pairs with the opposite hindlimb for a diagonal trot.
export function pawStep(phase:number,fore:boolean,near:boolean,stride:number,run:number){
 const delay=(fore?.23+.27*run:0)+(near?0:.5)
 return stepAt(phase-delay,stride,.59-.14*run)
}
function companion(v:Look,m:PoseSample){
 const {back,profile,diagonal,dx,dy,mirror}=view(m.facing)
 const {dot,box,line,finish}=pixels(13,9,mirror)
 const {weight:w,gait:g,idlePhase:i,run,blink}=m
 const dog=v.breed>=3,roundHead=v.breed===2||v.breed===3
 const f=fur[v.fur],fd=shade(f),fh=shade(f,.33),spot=fur[v.mark],dark=shade(f,-.53)
 const turn=m.turn*(mirror?-1:1)
 const lag=m.lag*(mirror?-1:1),lead=m.lead*(mirror?-1:1)
 const stride=strideCells(m.facing,true,run)
 const breath=wave(i-.16)*(1-w)
 const roll=wave(g-.12)*w
 const hip=wave(g*2+.22)*w
 const shoulder=wave(g*2-.24+run*.46)*w
 const hipY=4- +(hip>.52||breath>.8)
 const shoulderY=4- +(shoulder>.58||breath>.5)
 const centre=6+ledge(turn*dy*.75+(1-dx)*roll*.8)
 const rump=round(centre-dx*2.7)
 const chest=round(centre+dx*2.15)
 type Paw={x:number,y:number,root:number,fore:boolean,near:boolean,step:ReturnType<typeof pawStep>,depth:number}
 const paws:Paw[]=[]
 for(const fore of [false,true])for(const near of [false,true]){
  const joint=fore?chest:rump,side=near?-1:1
  const step=pawStep(g,fore,near,stride,run)
  const offset=side*dy*(fore?1.65:2.28)
  const root=round(joint+offset)
  const contact=7-(near?0:dx*.62)-(fore?1-dy:1+dy)*abs(dy)*.5
  const x=min(11,max(1,round(root+dx*step.travel*w)))
  const y=min(7,max(5,round(contact+dy*step.travel*w-step.lift*w*(1.23+.55*run))))
  const depth=(near?1:-1)*dx+(fore?1:-1)*dy
  paws.push({x,y,root,fore,near,step,depth})
 }
 paws.sort((a,b)=>a.depth-b.depth)
 function paw({x,y,root,fore,near,step,depth}:Paw){
  const far=depth<-.001
  const c=far?dark:fd,light=far?fd:(v.breed===4||v.breed===1?cream:fh)
  const bend=round((x+root)*.5+dx*(fore?-1:1)*step.lift*w)
  const jointY=(fore?shoulderY:hipY)+1
  line(root,jointY,bend,y-1,c)
  dot(bend,y-1,c)
  dot(x,y,c)
  dot(min(11,x+1),y,light)
  if(!far&&near&&step.toe&&w>.5)dot(x,y-1,f)
 }
 for(const p of paws)if(p.depth<0)paw(p)
 // Backslope is made of shoulder and hip masses, not a rigid body bob.
 line(rump,hipY,chest,shoulderY,f)
 line(rump,hipY+1,chest,shoulderY+1,f)
 box(rump-1,hipY,3,6-hipY,fd)
 box(chest-1,shoulderY,3,6-shoulderY,f)
 box(rump-1,hipY,3,1,f)
 if(!profile)box(centre-2,4,5,3,f)
 if(profile||diagonal){
  box(rump,5,chest-rump+1,1,f)
  dot(rump+1,6,fd)
  if(v.pattern===1){dot(rump,hipY,spot);dot(rump+2,hipY+1,spot)}
  if(v.pattern===2)box(rump,hipY,2,1,spot)
  if(v.pattern===3)box(rump,hipY,2,2,spot)
  if(v.breed===4)dot(rump+1,5,cream)
 }
 for(const p of paws)if(p.depth>=0)paw(p)
 // The tail is a chain, with successively later samples out to the tip.
 // A turn pulls the root with the hips and leaves the free end behind.
 function tail(){
  const side=dx?-1:mirror?1:-1
  const wag=(lag:number)=>(1-w)*wave(i*(dog?2:1)-lag)+w*wave(g*(dog?2:1)-lag)
  const curve=(lag:number)=>ledge(wag(lag)-((1-lag*3)*turn+lag*3*m.lag*(mirror?-1:1))*side*lag*3)
  const x0=rump+(dx?0:side),y0=hipY+1
  const x1=min(11,max(1,x0+side)),y1=4+curve(.04)
  const x2=min(11,max(1,x1+side*(dx?0:2)+curve(.13))),y2=3+curve(.18)
  const x3=min(10,max(1,x2+side*(dx?0:1)+curve(.31)))
  const y3=3+round(1.55*((1-w)*wave(i-.34)+w*wave(g-.30)))
  line(x0,y0,x1,y1,fd);line(x1,y1,x2,y2,f)
  line(x2,y2,x3,y3,f)
  if(v.tail===1){
   const hook=min(11,max(1,x3-side*2))
   line(x3,y3,hook,y3,fh);dot(hook,y3+1,fd)
  }else if(v.tail===2){
   line(x2+1,y2,x3+1,y3,fd);dot(x3+1,y3,cream);dot(x3,y3,fh)
  }else{
   dot(x3,y3,v.breed===1||v.breed===4?cream:fh)
   if(wag(.39)>.1)dot(max(1,x3-1),y3,fh)
  }
 }
 if(!back)tail()
 const lift=+(w>.4?wave(g*2-.34+run*.4)>.56:breath>.7)
 const nod=ledge((1-w)*wave(i-.40)+roll-turn*.8)
 const hx=min(9,max(4,centre+round(dx*(profile?2.55:2.85))+(!dx?nod:0)-ledge(lead*dy*2)))
 const hy=2-lift+ledge(lead*dx*1.8)
 function patch(x:number,y:number,n:number,h:number,c:string){box(hx+x,hy+y,n,h,c)}
 function pin(x:number,y:number,c:string){dot(hx+x,hy+y,c)}
 const flap=(side:number)=>ledge((1-w)*wave(i-.04+side*.18)+w*wave(2*g+side*.13-.29)-side*lag*.65)
 const ear=v.breed===5?'#774442':f
 function drawEar(side:number,far=false){
  const swing=flap(side)
  const x=profile?(far?1:-2):side*3
  const tip=x+(swing>0&&x<0?-1:swing<0&&x>0?-1:0)
  const y=max(-hy,-1- +(swing<0&&v.ears===0&&hy>1))
  const c=far?fd:ear
  if(v.ears===1){
   patch(x,0,1,3,c);patch(x-side,0,1,2,fd)
   patch(x+(swing>0?-1:0),2,1,1+ +(swing<0),c)
   pin(x,1,dark)
   if(w<.5&&wave(i-.25)>.8)pin(x-side,1,dark)
  }else{
   pin(tip,y,c)
   if(swing>0&&dog)pin(tip-side,y,c)
   if(v.ears===2)pin(tip-side,y,c)
   patch(x, y+1,1,abs(y)+1,c)
   pin(x-side,0,c)
   pin(x,0,back?fd:dog?shade(ear,-.4):rose)
  }
  if(v.breed===5)patch(x,0,1,2,shade(ear))
 }
 if(profile)drawEar(1,true)
 const half=profile?2:3
 patch(-half,0,half*2+1,3,f)
 patch(1-half,3,half*2-1,1,fd)
 if(roundHead){
  patch(-half-1,1,1,2,f)
  if(hx+half<11)patch(half+1,1,1,2,f)
  patch(1-half,3,half*2-1,1,f)
 }
 if(v.breed===3){
  patch(-1,0,3,1,fh);pin(nod,-1,f)
  patch(-half,3,half*2+1,1,f)
 }
 if(v.pattern===1)for(const x of [-1,1])pin(x,0,spot)
 if(v.pattern===2)patch(-2,0,2,2,spot)
 if(v.pattern===3)patch(0,0,2,2,spot)
 if(v.breed===0){pin(0,1,dark);pin(-1,0,dark);pin(1,0,dark)}
 if(v.breed===1){pin(1,1,'#bc633e');pin(-1,3,cream)}
 drawEar(-1)
 if(!profile)drawEar(1)
 // The ear nearest the viewer swivels from the base. In profile its rim
 // stays in front of the forehead while the far ear folds behind it.
 const root=profile?-2:-3
 const twist=round(1.55*((1-w)*wave(i-.03)+w*wave(g-.035)))
 patch(root,0,2+twist,1,back?fd:shade(ear,-.25))
 pin(root+1+twist,0,back?dark:shade(ear,-.12))
 if(w>.5?wave(2*g-.25)>.83:breath>.01&&breath<.5)pin(root,1,shade(ear,-.45))
 if(!back){
  const nose=profile?3:diagonal?1:0
  const eyes=profile?[1]:diagonal?[-1,2]:[-2,2]
  if(dog){
   patch(nose-1,3,profile?2:3,1,cream)
   if(profile)pin(3,2,cream)
   if(v.breed===3)pin(nose,2,cream)
   if(v.breed===4){
    for(const x of eyes)pin(x,1,cream)
    patch(profile?0:-2,3,profile?3:5,1,cream)
   }
  }
  for(const x of eyes){
   pin(x,2,ink)
   const other=x+(profile?-1:x<0?-1:1)
   pin(other,2,blink?ink:dye[v.petEye])
   if(blink)pin(x,1,f)
  }
  pin(nose,3,dog?ink:shade(rose))
  if(!profile&&!dog)pin(-2,3,fh)
 }else{
  patch(-2,2,4,1,fd)
  if(diagonal)pin(3,2,fh)
  box(rump-1,hipY,3,2,f)
  if(!diagonal)box(rump-2,5,5,2,f)
  if(v.pattern>1)dot(rump+1,hipY+1,spot)
 }
 if(v.collar){
  const band=dye[v.band],y=back?4:6-lift
  const from=profile?chest-1:hx-2
  box(from,y,profile?3:5,1,band)
  if(v.collar===2&&!back)dot(min(11,hx+nod),y+1,'#ffcd55')
 }
 if(back)tail()
 return finish()
}

export function actorPixels(look:Look,pet:boolean,pose:PoseSample,legacy=false):string[]{
 return pet?companion(look,pose):person(look,pose,legacy)
}
