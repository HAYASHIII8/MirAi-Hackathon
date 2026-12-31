// MirAi | local environmental animation. Stage owns camera and pixel scale.
// Fixed sample lattice, absolute time. No puzzle data, RNG, storage, or network.
import {paintKinetics,cardDetails,rigPhase} from './sceneKinetics'
import {storySet,moveStorySet} from './storyScenery'
export const SCENE_FRAMES = 24
export const SCENE_STEP_MS = 80
export const SCENE_PERIOD_MS = SCENE_FRAMES * SCENE_STEP_MS
export type SceneOptions = {
  phase: string
  room?: string | null
  theatre?: boolean
  storyChapter?: number
  hasPost?: boolean
  preview?: boolean
}
type Ctx = CanvasRenderingContext2D
type Tick = (timeMs: number) => void
type Subscribe = (tick: Tick) => () => void

export function sceneFrame(timeMs:number) {
  const n = Math.floor(timeMs / SCENE_STEP_MS)
  return ((n % SCENE_FRAMES) + SCENE_FRAMES) % SCENE_FRAMES
}

// The integrated game may supply its own clock. The standalone copy shares ONE
// rAF across the world, the album and the modal. No React render per tick.
const live = new Set<Tick>()
let subscribe: Subscribe | undefined
let stop: (()=>void) | undefined
function dispatch(ms:number) {
  if (!document.hidden) for (const draw of live) draw(ms)
}
function sync() {
  stop?.()
  stop = undefined
  if (!live.size || document.hidden) return
  if (subscribe) { stop = subscribe(dispatch); return }
  let id=0
  const run = (ms:number) => { id=requestAnimationFrame(run); dispatch(ms) }
  id=requestAnimationFrame(run)
  stop=()=>cancelAnimationFrame(id)
}
export function setSceneMotionClock(source?: Subscribe) {
  subscribe=source
  sync()
}

export function animateSurface(node:HTMLCanvasElement, render:Tick) {
  const pref=matchMedia('(prefers-reduced-motion: reduce)')
  let shown=true, disposed=false, last=Number.NaN
  function tick(ms:number) {
    const k=Math.floor(ms/SCENE_STEP_MS)
    if(k===last) return
    last=k
    render(ms)
  }
  function update() {
    if(disposed)return
    const on=shown&&!pref.matches
    if(on&&!live.has(tick)){
      live.add(tick)
      if(live.size===1){document.addEventListener('visibilitychange',sync);sync()}
    } else if(!on&&live.delete(tick)&&!live.size){
      document.removeEventListener('visibilitychange',sync)
      sync()
    }
    if(pref.matches)tick(0)
  }
  tick(pref.matches?0:performance.now())
  const observer=typeof IntersectionObserver==='function'?new IntersectionObserver(entries=>{
    shown=entries[entries.length-1].isIntersecting
    update()
  }):null
  observer?.observe(node)
  pref.addEventListener('change',update)
  update()
  return ()=>{
    observer?.disconnect()
    pref.removeEventListener('change',update)
    shown=false
    update()
    disposed=true
  }
}

const TAU=Math.PI*2, round=Math.round, sin=Math.sin, cos=Math.cos
const cycle=(a:number)=>a-Math.floor(a)
const ink='#211c35', gold='#ffc46b', pearl='#fff0b3', mist='#bde4dc'
const wind=(t:number,x:number)=>.68*sin(t-x*.009)+.26*sin(2*t-.018*x+.45)+.13*sin(3*t-x*.027-1)
function tools(c:Ctx) {
  // All drawing lands on integer cells; translucency only mixes whole cells.
  function box(x:number,y:number,w:number,h:number,color:string,alpha=1) {
    if(alpha<=0)return
    c.fillStyle=color
    c.globalAlpha=Math.min(1,alpha)
    c.fillRect(round(x),round(y),round(w),round(h))
  }
  function line(x:number,y:number,X:number,Y:number,color:string,alpha=1){
    const n=Math.max(1,Math.ceil(Math.max(Math.abs(X-x),Math.abs(Y-y))))
    for(let i=0;i<=n;i++)box(x+i*(X-x)/n,y+i*(Y-y)/n,1,1,color,alpha)
  }
  function oval(x:number,y:number,a:number,b:number,color:string,alpha=1){
    for(let j=-b;j<=b;j++){
      const r=round(a*Math.sqrt(1-(j*j)/(b*b)))
      box(x-r,y+j,2*r+1,1,color,alpha)
    }
  }
  return {box,line,oval}
}
type Brush=ReturnType<typeof tools>

// Each shaft widens and cools as its parcels rise. The perturbation moves
// upwards: at greater heights we see an earlier state of the source.
function vapour({box}:Brush,x:number,y:number,t:number,h:number,width:number,phase:number,factor:number){
  for(let j=0;j<3;j++){
    const age=cycle(t/TAU+j/3+phase)
    const radius=width*(.15+.85*age)
    const rise=age*(.76+.24*age)
    const py=y-h*rise
    const dx=age*(factor*age+2.4*sin(t*2+phase*TAU-4*age))
    const alpha=Math.sin(Math.PI*age)**.65
    const half=round(1+radius*.46)
    for(let k=-half;k<=half;k++){
      const v=k/half
      const n=1+round(radius*(1-.6*Math.abs(v)))
      box(x+dx-n/2+v*radius*.52,py+k,n,1,'#fff6df',alpha*(.48-.22*Math.abs(v)))
    }
  }
}

const fuel=[ // seat, nominal height, half width, phase
  [157,13,6,1.7],[166,23,8,3.8],[176,29,9,.2],[187,24,7,2.1],[198,19,7,4.6],[205,12,4,2.3]
]
function fire(p:Brush,t:number,legacy:boolean,post:boolean) {
  const {box,oval,line}=p
  const heat=.56+.20*sin(2*t-.82)+.145*sin(3*t+.13)+.08*sin(t+2.7)
  const lift=3.25*sin(t-.4)+1.9*sin(2*t+1.3)
  const coal=legacy?120:121
  // Keep the fire inside the opening. The inset moves inwards along the arch.
  const clip=(y:number)=>legacy?33:Math.min(32,Math.floor(Math.sqrt(Math.max(0,33**2-(Math.max(0,118-y))**2))))
  for(let y=86;y<coal;y++){
    const w=clip(y)
    const fall=(y-85)/36
    box(180-w,y,2*w,1,'#f15c21',fall*(.16+.19*heat))
    const v=round(w*(.55+.13*heat))
    box(180-v,y,v*2,1,'#f7651b',fall*.26)
  }
  // Bounced light on the reveals only, bounded above by the lip of the mantel.
  for(const side of [-1,1]){
    for(let j=0;j<6;j++){
      const x=180+side*(34+2*j)
      box(x,104+j*2,2,19-2*j,'#ff8f40',(.34-.045*j)*(.45+heat-side*lift*.035))
    }
    box(side<0?132:203,77,25,2,'#ffb458',.1+.32*heat)
    box(side<0?130:226,91,3,24,'#ff9245',.08+.14*heat)
  }
  if(!legacy)for(let y=81;y<103;y++){
    const w=round(Math.sqrt(Math.max(0,37**2-(118-y)**2)))
    for(const s of [-1,1])box(180+s*w-1,y,3,1,'#ffb554',(.16+.25*heat)*(1-(y-81)*.014))
  }
  // A splayed pool beneath the sill. Successive rings lose energy with
  // distance; the jambs and hearth lip exclude the rest of the wall.
  for(let i=0;i<4;i++){
    const a=round(77-i*13+heat*8),b=round(39-i*6+heat*7)
    for(let j=0;j<=b;j++){
      const w=round(a*Math.sqrt(1-j*j/(b*b))),s=Math.min(w,35+2*j)
      box(180+lift*.36-s,130+j,s*2,1,'#ff9e39',(.045+.067*heat)*(1-j/(b*1.8)))
    }
  }
  for(let j=0;j<5;j++){
    const w=round((28-j*4)*(.73+.27*heat))
    box(180-w+lift*.33,132+10*j,2*w,1,'#ffc369',(.38-.065*j)*(.35+heat))
  }

  // Each inner layer is shorter and hotter. The sister tip opens a hollow
  // above the root, then rejoins when its lateral velocity falls.
  for(let layer=0;layer<4;layer++){
    const color=['#df4020','#ff7120','#ffb32c','#fff18a'][layer]
    for(const [x,H,W,offset] of fuel){
      const u=2*t+offset
      const height=H*(.82+.27*heat+.16*sin(u)+.09*sin(3*t-offset))
      const h=Math.min(34,round(height*[1,.84,.65,.40][layer]))
      for(let j=0;j<h;j++){
        const z=j/height, v=j/h, Y=coal-j
        const wave=t*2+offset-z*5.2
        const bend=z*(4.1*sin(wave)+2.1*sin(3*t+offset-3*z)+lift)
        const radius=W*(1-.16*layer)*(1-v)**.73*(1+.18*cos(wave+.5*offset))
        const half=clip(Y)
        const left=Math.max(180-half,round(x+bend-radius))
        const right=Math.min(180+half,round(x+bend+radius))
        if(right>=left)box(left,Y,right-left+1,1,color)
        if(layer<3&&v>.27&&v<.83){
          const open=(.5+.5*sin(2*t+offset-.7))**2
          const distance=(v-.27)*W*(1.1+1.5*open)
          const cx=x+bend*.65+distance*(x<180?1:-1)
          const w=round((.83-v)*W*.85*(1-.24*layer))
          if(Math.abs(cx-180)+w<half)box(cx-w,Y,2*w+1,1,color,Math.min(1,open*4))
        }
      }
    }
  }
  // Front coals stay pinned, hot seams breathe. Sparks leave from behind them.
  for(const x of [154,168,182,196]){
    box(x-2,121,14,5,ink);box(x-1,121,12,3,'#823433')
    box(x-1,121,11,1,'#ff8c30',.55+.44*heat)
    oval(x,123,2,2,'#bc5332');box(x-1,122,2,2,'#ffbb4f',heat+.25)
    line(x+4,122,x+6,124,'#ff6536',heat+.2)
    box(x+8,123,2,1,gold,heat)
  }
  for(let i=0;i<10;i++){
    const phase=i*.618
    const q=cycle(t/TAU+phase)
    const v=q*(1.35-.35*q)
    const y=117-v*(23+i%4*3)
    const x=160+i*4+q*(lift+2.2*sin(t+phase*14)+i%3)
    if(Math.abs(x-180)<clip(round(y))-1){
      const glow=Math.min(1,q*8)*(1-q*q)
      box(x,y,1,q<.52?2:1,q<.6?pearl:'#ff9352',glow)
      box(x+1,y+1,1,1,'#ff6522',glow*.46)
    }
  }
  for(const x of [post?198:136,211])vapour(p,x+4,61,t,14,2.6,x*.127,2)
}

// Tips flex more than the fixed stem. Downstream stalks feel the gust later.
function spray(p:Brush,x:number,y:number,t:number,bloom:boolean){
  for(let i=-2;i<=2;i++){
    let ax=x+i*3,ay=y
    for(let j=1;j<=6;j++){
      const z=j/6
      const px=x+i*3+z*i*2+z*z*(2+wind(t-.45*z,x)*3.7)
      const py=y-2*j+Math.abs(i)*z+z*wind(t,x)*i*.65
      p.line(ax,ay,px,py,'#21454b')
      if(j%2===0){
        const d=(i+j/2)%2?1:-1
        p.line(px,py,px+4*d,py-2,'#42816e')
        p.box(px+(d<0?-4:1),py-2,3,1,'#93b673')
      }
      ax=px;ay=py
    }
    if(bloom){
      p.oval(ax,ay,2,2,i%2?'#ff946e':'#db5c62')
      p.box(ax-1,ay-1,2,2,i%2?'#ffe1a0':'#ffc78d')
    }
  }
}

// A hanging strip is parametrised by arc length; no sliding at the fastener.
function cloth(p:Brush,x:number,y:number,t:number,h:number,w:number,velvet:boolean){
  let px=x,py=y
  const shade=velvet?'#78203d':'#934055',face=velvet?'#ae3750':'#e65d51'
  for(let j=0;j<h;j++){
    const z=j/h
    const angle=z*(wind(t-.95*z,x)*.50+.12*sin(2*t-6*z))
    px+=sin(angle);py+=cos(angle)
    const width=w+round(z*2*sin(2*t-7*z))
    p.box(px,py,width,1,shade);p.box(px+1,py,width-3,1,face)
    p.box(px+width*.48+z*sin(t-6*z),py,2,1,velvet?'#ce4b57':'#ff9660')
    if(j>=h-2)p.box(px,py,width,1,j===h-1?'#915344':gold)
  }
  for(let j=0;j<3;j++)p.box(px+2+3*j,py+1,1,j===1?4:2,gold)
}
function bunting(p:Brush,t:number){
  for(const x of [114,201])for(let i=0;i<8;i++){
    const px=x+i*6,py=round(27+8*sin(i*.48))
    if(px>151&&px<205)continue // medallion in front of the cord
    const a=wind(t,px)
    for(let j=0;j<8;j++){
      const z=j/7
      p.box(px+round(j*.32)+a*3*z*z,py+j,Math.max(1,6-j),1,
        [j>3?'#ef7462':'#bc4048',j>3?'#ffc77a':'#fff1bd',j>3?'#468e8b':'#24736d'][i%3])
    }
  }
  for(const x of [288,311,334])spray(p,x,97,t,true)
  for(const x of [97,255])spray(p,x,119,t,false)
}
function yard(p:Brush,t:number,preview:boolean){
  const y=preview?91:79
  for(const x of preview?[217,295]:[147,193,258]){
    p.box(x-4,y-4,9,4,ink);p.box(x-5,y-5,11,2,'#565170');p.box(x-4,y-5,8,1,'#ac8492')
    vapour(p,x,y-7,t,25,9,x*.021,10+3*wind(t,x))
    vapour(p,x+2,y-6,t,23,5,x*.021+.07,11)
  }
  if(preview){
    spray(p,21,100,t,false)
    spray(p,139,96,t,false)
  }
}
function lights(p:Brush,t:number,solved:boolean){
  for(let j=0;j<13;j++){
    const q=cycle(t/TAU+j*.61803399)
    const x=round(110+(j*31)%147+q*7+3*wind(t,120+j*14)*q)
    const y=round(74-35*q-5*q*q)
    const a=Math.min(1,q*5,(1-q)*4)
    if(solved){
      p.oval(x,y,7,7,'#ff9b46',a*.11)
      p.box(x-2,y-3,5,6,'#f89743',a)
      p.box(x-1,y-3,3,5,pearl,a)
      p.box(x-2,y+3,5,1,'#812e44',a)
      p.box(x+wind(t,x),y+4,1,2,gold,a)
    }else{
      p.box(x-1,y,3,1,gold,a);p.box(x,y-1,1,3,pearl,a)
    }
  }
}
function passage(p:Brush,t:number,ch:number){
  if(ch===2){
    // Fog curls low over the roof, clipped to the opening between stanchions.
    for(let j=0;j<10;j++){
      const a=cycle(t/TAU+j*.38197),x=111+j%4*32+40*a,y=64+(j%3)*4+2*sin(t+j)
      p.oval(x,y,10+round(a*10),2,'#afcdea',.24*sin(Math.PI*a))
      p.oval(x+7,y-2,6+round(a*9),2,'#8eaed6',.23*sin(Math.PI*a))
    }
  }else if(ch===3){
    // Mail twine, fixed to the canopy. No legible letters or clue symbols.
    cloth(p,90,14,t,28,8,false);cloth(p,272,13,t,22,7,false)
  }else if(ch===4){
    for(const x of [48,125,309]){
      const v=.5+.5*sin(t-x*.019)
      p.oval(x,139,7+round(6*v),2,'#ffaf59',.09+.22*v)
      p.box(x-9,139,18,1,'#ffc984',.18+.47*v)
    }
  }
}
// Advect capillary waves in one direction. Crest spacing, visible width
// and reflected strip position share a wave phase rather than blinking.
function water(p:Brush,x:number,y:number,w:number,h:number,t:number,light:number,cold:boolean){
  for(let j=0;j<h;j++){
    const a=t-j*.94, slope=sin(a)+.43*sin(2*a+.62*j)
    const centre=light+slope*Math.min(w*.16,2+.39*j)
    const width=round((1+.5*sin(a+.7))*Math.min(w*.18,2+j*.5))
    const start=Math.max(x,round(centre-width))
    const end=Math.min(x+w,round(centre+width))
    if(end>start)p.box(start,y+j,end-start,1,cold?'#a0ebeb':'#ffce7c',.42+.34*cos(a))
    if(j%2)continue
    for(let i=0;i<3;i++){
      const q=cycle(t/TAU+i/3+j*.29)
      const l=round(2+(w*.15-1)*sin(Math.PI*q)**2)
      p.box(x+q*(w-l),y+j,l,1,cold?'#60acc3':'#ffc194',.67*sin(Math.PI*q))
    }
  }
}
function platform(p:Brush,t:number){
  water(p,214,93,72,16,t,248,true)
  water(p,319,96,34,13,t-.74,326,false)
  for(const x of [6,350])spray(p,x,131,t,false)
  // The reflected green lamps ripple in puddles at a smaller amplitude.
  for(const x of [62,137,276,337])water(p,x-10,146,23,6,t-x/42,x,true)
}
function dials(p:Brush,t:number){
  // Superposition of steady sinusoidal drives through a damped second-order
  // mechanism. Higher harmonics are attenuated and phase-lagged.
  for(const x of [62,298])for(const y of [49,88]){
    const u=t-x*.006-y*.008
    let angle=y===49?.53:-.55
    for(let i=1;i<=3;i++){
      const f=i*.67,damp=.86*f,k=1-f*f
      angle+=.35*sin(i*u-Math.atan2(damp,k))/(i*Math.hypot(k,damp))
    }
    p.oval(x,y,8,8,'#356071',1)
    p.box(x-8,y+6,16,1,ink)
    p.line(x,y,x+9*sin(angle),y-9*cos(angle),pearl)
    p.oval(x,y,2,2,'#e59156',1)
  }
  let last=47
  for(let x=104;x<256;x++){
    const d=(x-180)/80
    const y=round(48+sin(d*5-t)*3+sin(12*d-t*2)*12*(1-d*d))
    p.box(x,y-2,1,5,'#71efd5',.21)
    p.line(x-1,last,x,y,'#75d8b6');p.box(x,y,1,1,'#e6ffd0')
    last=y
  }
}
function pageEdge(p:Brush,x:number,y:number,t:number,w:number){
  // An unsecured corner lifts; the seam and lower stack stay put.
  for(let i=0;i<w;i++){
    const u=i/w
    const z=u*u*(4+4*sin(t-1.1*u)+1.4*sin(2*t-u*2))
    p.box(x+i,y+1,1,1,'#552939',.6)
    p.box(x+i,y-z,1,2,'#ce9569')
    p.box(x+i,y-z-1,1,1,'#f9dca2')
  }
}
function dust(p:Brush,t:number,x:number,y:number,r:number){
  for(let i=0;i<19;i++){
    const q=cycle(t/TAU+i*.381966)
    const dx=((i*29)%(2*r))-r
    const px=x+dx+4*q+2*sin(2*t+i*.51)
    const a=sin(Math.PI*q)*(.92-.42*Math.abs(dx/r))
    p.box(px,y+q*24+2*sin(t+i),i%4?1:2,1,pearl,a)
  }
}
function office(p:Brush,t:number){
  pageEdge(p,148,75,t,28)
  for(const x of [21,287]){
    const a=.24*sin(t-x*.005-.4)+.05*sin(2*t-.9)
    const u=x+round(25*sin(a)),v=45+round(25*cos(a))
    p.line(x,45,u,v,'#dba775')
    p.box(u-1,v,3,4,gold)
    p.box(u,v+1,1,2,pearl)
  }
  dust(p,t,106,79,17)
}
function theatreMotion(p:Brush,t:number,room:string|null){
  if(!room){
    for(const x of [23,325])cloth(p,x,83,t,33,10,true)
    dust(p,t,106,69,25);dust(p,t,250,68,25)
  }else if(room==='control'){
    // Ticket-window curtain valances, hung at the mullions.
    for(const x of [33,113,193,273])cloth(p,x,44,t,31,8,true)
  }else if(room==='platform'){
    // Pulley rotation and weighted suspension lengths exchange travel.
    for(let i=0;i<8;i++){
      const x=40+i*19,angle=.94*sin(t-i*.32-.5),travel=round(angle*6)
      p.line(x,44,x+5*cos(angle),44+5*sin(angle),'#e9a362')
      for(const d of [-1,1]){
        const h=23+d*travel
        p.box(x+d*6,44,1,h,'#cd9c68');p.box(x+d*6-2,43+h,5,7,ink)
        p.box(x+d*6-1,44+h,2,5,d<0?'#bc7a56':'#9d6974')
      }
    }
  }else if(room==='archive'){
    // Haze drifts in the fixed light cones. The lights do not move.
    for(let i=0;i<5;i++)dust(p,t-i*.28,59+54*i,53,14)
  }else{
    for(const x of [79,171,217,309])dust(p,t-x*.016,x,41,15)
    // Coordinates are the fixed five-language baseline's cloth-bound scores.
    for(const [x,y] of [[99,82],[145,72],[237,72]]){
      pageEdge(p,x,y,t-x*.008,14)
    }
  }
}

export function paintSceneMotion(c:Ctx,s:SceneOptions,timeMs:number){
  const set=storySet(s)
  if(set){moveStorySet(c,set,rigPhase(timeMs));return}
  const t=TAU*sceneFrame(timeMs)/SCENE_FRAMES
  const p=tools(c)
  c.save()
  if(s.phase==='home')fire(p,t,!!s.preview,!!s.hasPost)
  else if(s.preview)yard(p,t,true)
  else if(s.phase==='lobby')bunting(p,t)
  else if(s.theatre)theatreMotion(p,t,s.phase==='split'?s.room??null:null)
  else if(s.phase==='split'){
    if(s.room==='platform')platform(p,t)
    else if(s.room==='control')dials(p,t)
    else if(s.room==='archive'){
      pageEdge(p,120,59,t,27);dust(p,t,176,42,39)
    }else office(p,t)
  }else{
    yard(p,t,false)
    passage(p,t,s.storyChapter??0)
    if(s.phase==='reunion'||s.phase==='solved')lights(p,t,s.phase==='solved')
  }
  paintKinetics(c,s,timeMs)
  c.restore()
}

// Snapshot the freshly painted static plate once per scene, before any motion.
// Restore with a single 1:1 blit. Stage handles all CSS scaling and z-order.
export function bindSceneMotion(canvas:HTMLCanvasElement,s:SceneOptions){
  const base=document.createElement('canvas')
  base.width=canvas.width;base.height=canvas.height
  base.getContext('2d')!.drawImage(canvas,0,0)
  const c=canvas.getContext('2d')!
  return animateSurface(canvas,ms=>{
    // The theatre has a translucent strip above the seats. Clear it too;
    // source-over without clearing would accumulate colour on every tick.
    c.clearRect(0,0,canvas.width,canvas.height)
    c.drawImage(base,0,0)
    paintSceneMotion(c,s,ms)
  })
}

// A 96 × 3 print ornament stays entirely inside the dialog's top padding.
// Album water uses only the original print's unoccluded sea rectangle.
export function paintPostMotion(c:Ctx,night:boolean,timeMs:number,card=false) {
  const t=TAU*sceneFrame(timeMs)/SCENE_FRAMES
  c.save()
  c.clearRect(0,0,c.canvas.width,c.canvas.height)
  const p=tools(c)
  if(card){
    water(p,67,38,27,11,t,night?78:76,night)
    water(p,94,38,12,6,t-.8,98,night)
    cardDetails(c,night,timeMs)
  }else{
    const dark=night?'#7567a7':'#468789'
    for(let x=0;x<96;x++){
      const u=x*.28-t-.36*sin(x*.13-t*2)
      const y=round(1+.91*sin(u)+.58*sin(2*u-.8))
      p.box(x,y,1,3-y,dark,.86)
      if(cos(u)>.45)p.box(x,y,1,1,night?'#ffc290':'#75dcc8')
      if(sin(u+.78)>.72)p.box(x,2,1,1,night?'#e2bfd2':'#b1dfc1')
    }
  }
  c.restore()
}
