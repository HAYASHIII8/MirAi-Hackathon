// Ambient V2. Angles use radians. Screen x is right, y is down.
// This module only knows public scene attributes and a monotonic clock.
import type {SceneOptions} from './sceneMotion'
type C=CanvasRenderingContext2D
type Point={x:number,y:number}
type Cable=readonly [number,number,number,number,number,number]
type Hook=readonly [number,number,number]
type Rig={spans:Cable[],lamps:Hook[],cool?:boolean}
const {sin,cos,round,PI,hypot,atan2}=Math
const tau=PI*2,ink='#231932',gold='#ffc269',ivory='#fff5bf',aqua='#75dace'
const wrap=(u:number)=>u-Math.floor(u)
export const RIG_PERIOD_MS=3840
export const rigPhase=(ms:number)=>tau*((Math.floor(ms/80)%48+48)%48)/48

const rig:Record<string,Rig>={
 preview:{spans:[[1,5,119,6,14,7],[119,6,180,4,6,3],[180,4,241,6,6,3],[241,6,358,5,14,7]],lamps:[]},
 home:{spans:[[4,6,154,4,9,9],[205,4,355,6,9,9]],lamps:[]},
 lobby:{spans:[[0,9,84,13,9,5],[275,9,359,13,9,5]],lamps:[[119,19,26],[241,19,26]]},
 hall:{spans:[[80,12,188,10,9,6],[188,10,282,12,9,5]],lamps:[[46,12,24],[121,12,35],[209,12,38],[316,12,24]]},
 platform:{spans:[[110,8,204,2,9,4],[204,2,313,9,9,5]],lamps:[[61,19,22],[337,2,26]],cool:true},
 control:{spans:[],lamps:[[41,0,17],[319,0,17]],cool:true},
 archive:{spans:[],lamps:[[52,3,34],[266,3,34]]},
 office:{spans:[],lamps:[[180,3,15]]},
 stage:{spans:[],lamps:[[27,5,30],[329,5,30]]},
 wings:{spans:[[3,4,92,4,7,4],[92,4,182,4,7,4],[182,4,269,4,7,4],[269,4,357,4,7,4]],
   lamps:Array.from({length:8},(_,i)=>[25+44*i,1,24] as const)}
}
export function sceneRig(s:SceneOptions){
  if(s.preview)return rig.preview
  if(s.phase==='lobby'||s.phase==='home')return rig[s.phase]
  if(s.theatre)return rig[s.phase==='split'?'wings':'stage']
  return s.phase==='split'?rig[s.room??'office']??rig.office:rig.hall
}

// First transverse mode with fixed ends, parabolic static sag under
// distributed weight. Wind fronts move from -x to +x; no free end drift.
export function cableAt(span:Cable,u:number,t:number):Point{
  const [x,y,X,Y,sag]=span
  const l=x+(X-x)*u,shape=4*u*(1-u)
  const wave=sin(2*t-l*.021)+.22*sin(3*t-l*.0315-.5)
  const load=sin(t-l*.0105-.9)+.44*wave
  return {x:l+shape*(3.4*load),y:y+(Y-y)*u+shape*(sag+2.15*wave+1.35*sin(t-l*.0105))}
}

// Periodic forced pendulum. Adjacent lengths and Q differ. A heavy shade
// follows its socket rather than inheriting its full horizontal offset.
export function pendulum(x:number,y:number,length:number,t:number,heavy=false,seed=x){
  const r=(heavy?.46:.41)*Math.sqrt(length/(heavy?29:10))
  const damping=.40+.065*cos(seed*1.39)
  let angle=0
  for(let n=1;n<=3;n++){
    const a=1-(n*r)**2,b=2*damping*n*r
    const force=(heavy?.168:.294)*(n===1?.7:n===2?.95:.18)
    angle+=force*sin(n*(t-x*.0105)-atan2(b,a)-.15*Math.cos(seed*.72)-.4*(n-1))/hypot(a,b)
  }
  return {x:x+length*sin(angle),y:y+length*cos(angle),angle}
}
function brush(c:C){
  function b(x:number,y:number,w:number,h:number,col:string,a=1){
    if(a<=0||w<=0||h<=0)return
    c.fillStyle=col;c.globalAlpha=Math.min(1,a)
    c.fillRect(round(x),round(y),round(w),round(h))
  }
  function line(x:number,y:number,X:number,Y:number,col:string,a=1){
    const n=Math.max(1,Math.ceil(Math.max(Math.abs(X-x),Math.abs(Y-y))))
    for(let j=0;j<=n;j++)b(x+(X-x)*j/n,y+(Y-y)*j/n,1,1,col,a)
  }
  function oval(x:number,y:number,rx:number,ry:number,col:string,a=1){
    for(let j=-ry;j<=ry;j++){
      const r=round(rx*Math.sqrt(1-j*j/(ry*ry)))
      b(x-r,y+j,2*r+1,1,col,a)
    }
  }
  return {c,b,line,oval}
}
type Art=ReturnType<typeof brush>
const sprites=new Map<string,HTMLCanvasElement>()
function shine({c}:Art,x:number,y:number,r:number,cool:boolean,power=1){
  const key=(cool?'blue':'gold')+r
  let tile=sprites.get(key)
  if(!tile){
    tile=document.createElement('canvas')
    tile.width=tile.height=r*2+1
    const p=brush(tile.getContext('2d')!)
    for(const k of [1,.77,.56,.39,.25]){
      const d=round(r*k)
      p.oval(r,r,d,d,cool?'#56fbed':'#ffa64c',.114)
    }
    sprites.set(key,tile)
  }
  c.globalAlpha=power;c.drawImage(tile,round(x)-r,round(y)-r)
}
function mount(p:Art,x:number,y:number){
  p.b(x-2,y-1,5,3,ink)
  p.b(x-1,y-1,3,2,'#a16c51')
  p.b(x,y,1,1,gold)
}
// Bell rotates about the top eye. The edges tilt independently of the core.
function shade(p:Art,tip:ReturnType<typeof pendulum>,cool:boolean){
  const {x,y,angle}=tip,warm=cool?aqua:gold
  for(let i=-7;i<=7;i++){
    const h=Math.abs(i),width=h===7?1:h===6?3:h>3?5:6
    const X=x+i*sin(angle),Y=y+i*cos(angle)
    p.b(X-width,Y,2*width+1,1,ink)
    if(h<=5)p.b(X-width+1,Y,2*width-1,1,h===5?'#a75b48':warm)
    if(h<=3){p.b(X-3,Y,7,1,cool?'#ddfff2':ivory);p.b(X+2,Y,1,1,'#b66546');p.b(X-3,Y,1,1,warm)}
    if(i===-3||i===4)p.b(X-7,Y,15,1,ink)
  }
  p.b(x+sin(angle)*7-1,y+7,3,2,'#9e5041')
  p.b(x+sin(angle)*9,y+9,1,1,ivory)
  shine(p,x,y,20,cool,.84)
}
function reflect(p:Art,x:number,y:number,swing:number,cool:boolean,scale=1){
  const col=cool?aqua:gold
  for(let i=0;i<3;i++){
    const w=round((14-4*i)*scale)
    p.oval(x+swing*1.7,y+i*2,w,1,col,(.11+i*.06)*scale)
  }
  p.b(x+swing*1.6-3,y+3,7,1,col,.48*scale)
}
function suspension(p:Art,s:SceneOptions,t:number){
  const r=sceneRig(s),cool=!!r.cool
  for(const span of r.spans){
    const [x,y,X,Y,,n]=span
    let last=cableAt(span,0,t)
    for(let j=1;j<=X-x;j++){
      const q=cableAt(span,j/(X-x),t)
      p.line(last.x,last.y+1,q.x,q.y+1,ink)
      p.line(last.x,last.y,q.x,q.y,cool?'#6c8f9b':'#ac7559')
      last=q
    }
    for(let j=0;j<n;j++){
      const u=(j+.5)/n,anchor=cableAt(span,u,t),along=x+(X-x)*u
      const len=(r===rig.home||r===rig.wings?8:10)+sin(along*.53)*1.8
      const tip=pendulum(anchor.x,anchor.y,len,t,false,along)
      const w=tip.x-tip.angle*2
      p.line(anchor.x+1,anchor.y,tip.x+1,tip.y,cool?'#74969f':'#bd885d')
      p.line(anchor.x,anchor.y,tip.x,tip.y,ink)
      p.b(anchor.x-1,anchor.y,3,2,ink)
      p.b(w-1,tip.y-3,3,2,'#9d5943')
      p.oval(tip.x,tip.y,2,2,cool?aqua:gold)
      p.b(tip.x-1,tip.y-1,3,2,cool?'#c7fff0':ivory)
      p.b(tip.x,tip.y-1,1,2,'#fffde5')
      shine(p,tip.x,tip.y,10,cool,.8)
      // Specular highlights stay on the two glass panes, never on the
      // travel prints or on the curtain. Follow the nearest bulb's sway.
      if(r===rig.home&&(j===2&&x<100||j===6&&x>100)){
        const X=(x<100?36:312)+.48*(tip.x-along)
        const Y=56+.66*(tip.y-23)
        p.b(X,Y,2,4,'#ffd494',.8)
        p.b(X-1,Y+1,4,1,ivory,.72)
        p.b(X+3,Y+3,1,2,'#ffc181',.68)
      }
      if(r===rig.lobby&&(j===1||j===3)){
        const X=(x<100?11:277)+(j===1?17:47)+.5*(tip.x-along)
        p.b(X,74+.55*(tip.y-29),2,4,ivory,.83)
      }
    }
    mount(p,x,y);mount(p,X,Y)
  }
  for(const [x,y,len] of r.lamps){
    const tip=pendulum(x,y,len,t,true)
    p.line(x+1,y,tip.x+1,tip.y,'#9e6249');p.line(x,y,tip.x,tip.y,ink)
    mount(p,x,y);shade(p,tip,cool)
    if(r===rig.hall||r===rig.platform)reflect(p,x,138,tip.x-x,cool)
    else if(r===rig.lobby)reflect(p,x,134,tip.x-x,false,.8)
    else if(r===rig.archive)reflect(p,x,133,tip.x-x,false,.68)
    else if(r===rig.office)reflect(p,x,82,tip.x-x,false,.64)
    else if(r===rig.control)reflect(p,x,21,tip.x-x,true,.56)
    else if(r===rig.stage)reflect(p,x,124,tip.x-x,false,.72)
    else if(r===rig.wings)reflect(p,x,128,tip.x-x,false,.49)
  }
}
function foliage(p:Art,x:number,y:number,t:number,len:number,flowers=false){
  const air=(z:number)=>sin(2*t-x*.021-z*.75)*.7+.42*sin(t-x*.0105-.85*z)
  for(let j=-2;j<=2;j++){
    let a=x+2*j,b=y
    for(let i=1;i<=6;i++){
      const z=i/6
      const u=x+j*(2+3*z)+5.2*z*z*air(z)
      const v=y+z*len+z*z*(Math.abs(j)-2)*2+sin(2*t+i*.7)*z*.85
      p.line(a,b,u,v,'#1a4140')
      if(i%2||i===6){
        const sign=(j+i)%2?1:-1
        const d=sign*(3+z*1.55),X=u+d,Y=v-1+d*air(z)*.6
        p.line(u,v,X,Y,'#428379')
        p.oval(X,Y,3,1,'#428162')
        p.b(X-1,Y-1,3,1,i===6?'#bfd276':'#88b167')
      }
      a=u;b=v
    }
    if(flowers&&j%2===0){
      p.oval(a,b,3,2,'#d46055');p.b(a-2,b-1,4,2,'#ffae77');p.b(a,b-1,1,1,ivory)
    }
  }
}
function roomCurtains(p:Art,t:number){
  for(const x of [17,293])for(const side of [0,1]){
    const x0=x+(side?50:0),d=side?-1:1
    for(let j=0;j<45;j++){
      const z=j/44,below=j>27,f=below?(j-27)/17:j/27
      const load=sin(t-x0*.0105-.85*z)+.52*sin(2*t-.021*x0-1.6*z)
      const w=round((below?6+7*f:15-9*f)+(below?f:sin(Math.PI*f))*(2*load*d))
      const shift=(below?f*f:sin(f*Math.PI))*(4*load)
      const X=round(x0+shift),Y=49+j
      p.b(d<0?X-w+1:X,Y,w,1,'#763348')
      p.b(X+d*(d<0?w-3:2),Y,w-4,1,below?'#c94c4d':'#b54450')
      p.b(X+d*(w-2),Y,2,1,'#ff9561')
      p.b(X+d*(w*.49+load*z),Y,1,1,'#e66855')
      if(j===43)p.b(d<0?X-w+1:X,Y,w,1,'#ef9656')
    }
    p.b(x0+(side?-6:0),75,7,3,gold);p.b(x0+d*5,76,2,5,'#bf7454')
  }
  foliage(p,17,31,t,20);foliage(p,341,31,t,20)
}
// A glint crosses only the exposed window glass, not the posts, frame or floor.
function glass(p:Art,t:number,which:'home'|'entry'|'lobby'|'rail'){
  function pane(x:number,y:number,w:number,h:number,offset:number){
    const q=wrap((t-offset)/tau)
    for(let j=0;j<h;j++){
      const u=round(q*(w+12)-9+(h-j)*.38)
      const left=Math.max(0,u),right=Math.min(w,u+4)
      if(right>left)p.b(x+left,y+j,right-left,1,'#fff8db',.50)
      if(u>=0&&u<w)p.b(x+u,y+j,1,1,ivory,.62)
      if(u+6>=0&&u+6<w)p.b(x+u+6,y+j,1,1,'#ffedc0',.48)
    }
  }
  if(which==='home'){
    for(const x of [27,42,292,307])for(const y of [51,69])pane(x,y,12,14,x*.072)
  }else if(which==='entry'){
    for(const base of [170,280])for(let j=0;j<6;j++)pane(base+8+j*16,104,10,12,(base+j*16)*.04)
  }else{
    for(const x of [-17,95,207,319])for(let i=0;i<5;i++){
      const a=x+6+i*16
      if(which==='rail'&&(a<28||a>=268&&a<294||a>=334))continue
      if(which==='lobby'&&(a<116||a+11>244))continue
      pane(a,which==='rail'?91:95,11,10,a*.039)
    }
  }
}

// Train seen at a distance, clipped to the viaduct and its two signal poles.
function crossing(p:Art,t:number){
  const head=round(wrap(t/tau)*277)-75
  for(let car=0;car<3;car++){
    const x=head+car*24
    for(let j=0;j<23;j++){
      const a=x+j
      if(a<0||a>=202||a>=7&&a<=21||a>=92&&a<=106)continue
      p.b(a,64,1,8,'#282446');p.b(a,64,1,1,'#897090')
      p.b(a,70,1,1,'#a45463')
      if(j%5>=1&&j%5<4&&j<21)p.b(a,66,1,3,j%2?gold:ivory)
      if(car===2&&j>20)p.b(a,68,1,2,ivory)
    }
  }
  for(const x of [231,284]){
    const a=3*t-x*.072,bob=2*sin(a)+sin(t-x*.024)
    const u=x+2*sin(a-.81),v=round(102+bob)
    const X=u+sin(a-.46)*2
    p.line(u,v,X,v-6,ink);p.b(X-1,v-7,3,3,'#de7759');p.b(X,v-7,1,2,ivory)
    p.b(u-4,v-2,9,3,ink);p.b(u-3,v-2,7,2,'#d96251');p.b(u-2,v-2,4,1,ivory)
    p.b(u-6,v+1,12,1,'#8edfc9');p.b(u-3-sin(a),v+3,5,1,'#f79474',.8)
  }
}
function fan(p:Art,x:number,y:number,t:number,rx:number){
  p.oval(x,y,rx+2,rx+2,ink);p.oval(x,y,rx+1,rx+1,'#996259')
  p.oval(x,y,rx,rx,'#253250')
  for(let i=0;i<5;i++){
    const a=t+tau*i/5+.1*sin(2*t)
    for(let j=1;j<rx;j++){
      const q=a+.44*j/rx,r=round(j*.17)
      p.oval(x+j*cos(q),y+j*sin(q),r+1,1,i===0?'#ba8164':'#548394')
      p.b(x+j*cos(q+.2),y+j*sin(q+.2),1,1,i===0?gold:'#85b5b0')
    }
  }
  p.oval(x,y,3,3,ink);p.oval(x,y,2,2,'#cc7757');p.b(x,y-1,1,1,ivory)
}
// Bound leaves of paper. The underside is exposed around the fold, the spine
// remains still. No letters or case-specific marks on these pages.
function folio(p:Art,x:number,y:number,t:number,scale:number){
  const angle=.24+.92*(.5+.5*sin(2*t-.021*x-.6))+.15*sin(t-x*.0105)
  const a=round(13*scale)
  const u=round(a*cos(angle)),v=round(a*sin(angle))
  p.b(x-a,y,a*2,3,'#543148')
  p.b(x-a,y-2,a*2,2,'#f6c97d')
  p.b(x,y-3,1,5,'#a06a58')
  for(let j=0;j<=u;j++){
    const q=j/u
    const dy=round(q*v+sin(q*PI)*(2+sin(t-.035*x)))
    p.b(x+j,y-dy-1,1,3,'#d99a64')
    p.b(x+j,y-dy-2,1,2,'#fff0b9')
  }
  p.line(x-a,y-3,x-4,y-5,'#fce3ac')
  p.line(x-4,y-5,x,y-2,'#fce3ac')
}
function drape(p:Art,x:number,y:number,t:number,length:number,right:boolean){
  for(let i=0;i<length;i++){
    const z=i/length,d=right?-1:1
    const force=sin(2*t-x*.021-1.72*z)+.45*sin(t-x*.0105-1.18*z)
    const shift=force*8*z*z
    const w=round(8+6*z+2*z*force*d)
    const X=x+shift+(right?-w:0)
    p.b(X,y+i,w,1,'#6d1f41')
    p.b(X+2,y+i,w-4,1,'#b03a50')
    p.b(X+2+z*2*force,y+i,2,1,'#da5a60')
    p.b(X+w-2,y+i,1,1,'#e08051')
    if(i===length-3||i===length-1)p.b(X,y+i,w,1,gold)
  }
}
function beam(p:Art,x:number,y:number,t:number,slope:number,wide:number,cyan:boolean){
  const target=.27*sin(t-.01*x)+.14*sin(2*t-.02*x-.2)+slope
  for(let j=0;j<wide;j++){
    const z=j/wide,w=4+round(z*19)
    p.b(x+j*target-w,y+j,w*2,1,cyan?'#a5e3e3':'#ffce82',.21-.14*z)
    p.b(x+j*target-w,y+j,2,1,cyan?'#c9f1ee':'#fff0bb',.17-.15*z)
  }
  const mid=x+wide*target
  p.oval(mid,y+wide,19,2,cyan?aqua:gold,.26)
}
function theatre(p:Art,s:SceneOptions,t:number){
  if(s.phase!=='split'){
    for(const x of [55,304]){
      beam(p,x,30,t,x<180?.74:-.74,74,x>180)
      drape(p,x<180?8:352,15,t,59,x>180)
    }
  }else if(s.room==='archive'){
    for(const x of [59,118,177,236,295])beam(p,x,46,t,0,44,x%2===0)
  }else if(s.room==='office'){
    for(const x of [160,206,252])folio(p,x,x===206?76:73,t,.72)
    drape(p,8,18,t,53,false);drape(p,352,18,t,53,true)
  }else if(s.room==='platform'){
    // The mirrors stay fixed, a moving pool of spill light crosses their glass.
    for(const x of [201,267])for(let j=0;j<31;j++){
      const offset=19+8*sin(t*2-x*.019)+j*.28
      p.b(x+offset,51+j,5,1,'#fac9a4',.30)
      p.b(x+offset+8,51+j,1,1,'#ffebc9',.60)
    }
  }else{
    drape(p,8,18,t,56,false);drape(p,352,18,t,56,true)
    for(let j=0;j<4;j++)folio(p,67+80*j,87,t,.78)
  }
}
function paperAir(p:Art,x:number,y:number,t:number){
  for(let j=0;j<5;j++){
    const q=wrap(t/tau+j*.2),h=11*sin(PI*q),u=x+round(q*58)
    const v=y+h+sin(q*PI*4)*2
    const a=Math.min(1,q*6,(1-q)*7)
    p.b(u,v,3,2,'#ffb875',a);p.b(u+2,v+sin(4*t+j),2,1,'#ffe6a9',a)
  }
}
export function paintKinetics(c:C,s:SceneOptions,ms:number){
  const p=brush(c),t=rigPhase(ms)
  c.save()
  if(s.preview){
    glass(p,t,s.phase==='home'?'home':'entry')
    if(s.phase!=='home'){
      const bob=180+sin(2*t-.45)*7
      p.line(180,66,bob,79,ink);p.oval(bob,80,4,4,ink);p.oval(bob,80,3,3,gold)
      p.b(bob-1,78,2,2,ivory)
    }
  }else if(s.phase==='home'){
    roomCurtains(p,t)
  }else if(s.phase==='lobby'){
    glass(p,t,'lobby')
    foliage(p,15,9,t,29);foliage(p,343,9,t,29)
  }else if(s.theatre)theatre(p,s,t)
  else if(s.phase==='split'){
    if(s.room==='platform')crossing(p,t)
    else if(s.room==='control'){
      fan(p,20,41,t,10);fan(p,341,41,t-.15,10)
    }else if(s.room==='archive'){
      foliage(p,18,12,t,33);foliage(p,283,18,t,26)
      folio(p,225,58,t,1.05)
    }else{
      fan(p,53,64,t,15)
      p.b(51,79,4,6,ink);p.b(42,82,21,3,ink);p.b(44,82,17,1,gold)
      foliage(p,319,75,t,-23,true)
    }
  }else{
    glass(p,t,'rail')
    if(s.storyChapter===3)paperAir(p,114,51,t)
    if(s.storyChapter===4)paperAir(p,190,54,t+.28)
  }
  suspension(p,s,t)
  c.restore()
}

// On the printed coast only the sky and water move. The signed strip,
// traveller silhouettes, dwelling and cancellation are left untouched.
export function cardDetails(c:C,night:boolean,ms:number){
  const t=rigPhase(ms),p=brush(c)
  for(let i=0;i<3;i++){
    const q=wrap(t/tau+.07*i),x=40+q*39,y=10+i*3+2*sin(t+i*.5)
    const a=Math.min(1,8*q,8*(1-q)),flap=2*sin(t*3-i*.41)
    for(const d of [-1,1])p.line(x,y,x+2*d,y-1+flap,night?ivory:'#503858',a*.9)
  }
  for(let i=0;i<3;i++){
    const q=wrap(t/tau+i/3),x=67+q*17
    p.b(x,52+i,3+4*sin(q*PI),1,night?aqua:ivory,.7*sin(q*PI))
  }
}

// Miniature living tide in the free space of the postal title. Fish arcs
// are ballistic; widening surface rings follow entry and exit, not the text.
export function shoreline(c:C,night:boolean,ms:number){
  const p=brush(c),t=rigPhase(ms)
  const W=c.canvas.width
  c.save()
  c.clearRect(0,0,W,18)
  const color=night?'#6676ae':'#359693',crest=night?'#d0ceee':'#84dbce'
  for(let x=0;x<W;x++){
    const h=round(11+1.35*sin(x*.23-t*2)+.7*sin(x*.34-3*t))
    p.b(x,h,1,18-h,color);p.b(x,h,1,1,crest)
    p.b(x,16+sin(.17*x-2*t),1,2,night?'#374876':'#296478')
  }
  for(let i=0;i<3;i++){
    const q=wrap(t/tau+i/3),u=Math.min(1,q*2)
    const start=(.08+.28*i)*W,x=start+u*W*.23
    const y=14-43*u*(1-u)
    if(y<12){
      const slope=(2*u-1)*.9
      for(let j=-3;j<=3;j++){
        const v=round((3-Math.abs(j))*.56)
        p.b(x+j,y+j*slope-v,1,2*v+1,j===2?ink:'#e5684d')
      }
      p.b(x-4,y-4*slope-1,1,3,'#cb594e')
      p.b(x+1,y+slope+1,1,1,ivory)
    }
    const age=wrap((q-.46)*2)
    const source=q<.46?start:start+W*.23
    for(const sign of [-1,1]){
      p.b(source+sign*age*7,13+age*2,3,1,ivory,1-age)
      p.b(source+sign*age*5,11-14*age*(1-age),1,1,color,1-age)
    }
  }
  c.restore()
}