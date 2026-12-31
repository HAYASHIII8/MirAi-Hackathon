import type {RoomId} from '../../shared/index.ts'

export const switchWidth=48, switchHeight=24
export const switchDurationMs=800, switchLast=16

export type SwitchPose={
 activated:boolean
 timeMs:number
 startedAtMs?:number       // only for a newly confirmed false → true edge
 durationMs?:number
 reducedMotion?:boolean
 room?:RoomId|null
 ownMark?:string           // first glyph of this client's confirmed button only
}

// No Date.now, animation loop, network state, roster, storage or input events.
export function switchFrame(p:SwitchPose){
 if(!p.activated)return 0
 const duration=p.durationMs??switchDurationMs
 if(p.reducedMotion||p.startedAtMs===undefined||!Number.isFinite(p.startedAtMs)||
    !Number.isFinite(p.timeMs)||!Number.isFinite(duration)||duration<=0)return switchLast
 const elapsed=Math.max(0,p.timeMs-p.startedAtMs)
 return elapsed>=duration?switchLast:1+Math.floor(elapsed*(switchLast-1)/duration)
}

// These are the leading glyphs in the existing five-language button labels.
// The rack carries no human-readable data. Unknown or lost marks use a key slot.
const marks:Record<string,string[]>={
 '☾':['..###..','.##....','##.....','##.....','##....#','.#####.','..###..'],
 '✿':['..###..','..###..','###.###','##...##','###.###','..###..','..###..'],
 '▲':['...#...','..###..','..###..','.#####.','.#####.','#######','#######'],
 '★':['...#...','..###..','#######','.#####.','..###..','.##.##.','.#...#.'],
 '◆':['...#...','..###..','.#####.','#######','.#####.','..###..','...#...'],
 '●':['..###..','.#####.','#######','#######','#######','.#####.','..###..'],
 '↑':['...#...','..###..','.#####.','##.#.##','...#...','...#...','...#...'],
 '→':['...#...','...##..','....##.','#######','....##.','...##..','...#...'],
 '↓':['...#...','...#...','...#...','##.#.##','.#####.','..###..','...#...'],
 '←':['...#...','..##...','.##....','#######','.##....','..##...','...#...'],
 '↗':['..#####','.....##','....#.#','...#..#','..#...#','.#.....','#......'],
 '↙':['......#','.....#.','#...#..','#..#...','#.#....','##.....','#####..'],
 '①':['.#.','##.','.#.','.#.','###'],
 '②':['###','..#','###','#..','###'],
 '③':['###','..#','.##','..#','###'],
 '④':['#.#','#.#','###','..#','..#'],
 '⑤':['###','#..','###','..#','###'],
 '⑥':['###','#..','###','#.#','###']
}
const keyhole=['..###..','.#####.','.#####.','..###..','...#...','..###..','..###..']
export function switchMark(ownMark?:string){
 const glyph=ownMark?.trim()[0]
 return glyph&&Object.hasOwn(marks,glyph)?glyph:''
}

// Body, bevel, trim, glint. Match the steel instrument banks, platform iron,
// walnut catalogue drawers and green panelling in the original H1 interiors.
const material={
 control:['#36445e','#568493','#87c8c2','#baf1df'],
 platform:['#44354c','#8b4a4e','#e68b58','#ffda88'],
 archive:['#553043','#884844','#c9814e','#ffd387'],
 office:['#2e414b','#4f716e','#88aba0','#ffe1a0']
}
const ink='#1c172f',well='#28233e',brass='#dc8245',gold='#ffc16a',ivory='#fff1bd'
const copper='#884237',mint='#8cfbd0',teal='#297977',pale='#e3ffdc'

// Key travel, rack travel, lifted pawl, return spring, lamp shutter, tick length.
// The pinion turns with rack displacement. Contact compresses the spring, the
// rack overshoots by one cell, then seats in the ratchet on its return.
const poses=[
 [0,0,0,0,0,0],
 [0,0,0,0,0,0],[1,0,0,0,0,0],[2,1,0,0,0,0],
 [2,2,0,0,0,0],[2,4,0,0,0,0],[2,6,1,0,0,0],
 [2,8,2,0,0,0],[2,10,3,1,0,0],[2,12,3,2,1,0],
 [2,13,3,3,2,0],[1,11,2,1,4,0],[0,12,1,2,6,1],
 [0,12,0,2,7,3],[1,12,1,2,8,5],[1,12,0,2,9,7],
 [1,12,0,2,10,9]
] as const
export const switchKinematics=(n:number)=>poses[Math.min(switchLast,Math.max(0,Math.trunc(n)))]??poses[0]

export function switchPixels(frame:number,room:RoomId|null='control',ownMark?:string){
 const n=Math.min(switchLast,Math.max(0,Math.trunc(frame)))
 const [press,travel,lift,load,shutter,tick]=switchKinematics(n)
 const [body,bevel,trim,shine]=material[room??'control']??material.control
 const active=n>0,latched=n>=12
 const mark=active?switchMark(ownMark):''
 const data=new Array<string>(switchWidth*switchHeight).fill('')
 function dot(x:number,y:number,c:string){
  if(x>=0&&x<switchWidth&&y>=0&&y<switchHeight)data[x+y*switchWidth]=c
 }
 function box(x:number,y:number,w:number,h:number,c:string){
  for(let j=y;j<y+h;j++)for(let i=x;i<x+w;i++)dot(i,j,c)
 }
 function chamfer(x:number,y:number,w:number,h:number,c:string){
  box(x+1,y,w-2,h,c);box(x,y+1,w,h-2,c)
 }
 function line(x:number,y:number,a:number,b:number,c:string){
  const d=Math.max(1,Math.abs(a-x),Math.abs(b-y))
  for(let i=0;i<=d;i++)dot(Math.round(x+(a-x)*i/d),Math.round(y+(b-y)*i/d),c)
 }
 function disc(x:number,y:number,r:number,c:string){
  for(let j=-r;j<=r;j++)for(let i=-r;i<=r;i++)if(i*i+j*j<=r*r+r*.45)dot(x+i,y+j,c)
 }
 // Housing with inset enamel and corner rivets.
 chamfer(1,1,46,23,ink);chamfer(0,0,48,23,ink)
 chamfer(1,1,46,21,body);box(2,1,44,1,trim);box(1,2,1,18,bevel)
 box(3,2,42,1,bevel);box(2,20,44,1,bevel)
 for(const x of [2,44])for(const y of [2,19]){
  box(x,y,2,2,ink);dot(x,y,shine);dot(x+1,y,bevel)
 }
 for(const x of [6,10,35,39]){
  if(room==='platform')line(x,20,x+2,18,trim)
  else if(room==='archive'){box(x,20,3,1,copper);box(x+1,2,2,1,brass)}
  else if(room==='office'){dot(x,20,trim);dot(x+1,20,ink)}
  else box(x,20,2,1,ink)
 }
 // Eight teeth, cross spokes and an eccentric pin.
 chamfer(13,3,23,18,ink);box(14,4,20,15,well)
 const cx=21,cy=14,angle=travel/5
 const radial=(r:number,a:number)=>[Math.round(cx+r*Math.sin(a)),Math.round(cy-r*Math.cos(a))] as const
 for(let j=0;j<8;j++){
  const [x,y]=radial(5.2,angle+j*Math.PI/4)
  box(x-1,y-1,2,2,j%2?brass:gold)
 }
 disc(cx,cy,5,copper);disc(cx,cy-1,4,brass);disc(cx,cy,4,gold);disc(cx,cy,3,ink)
 for(let j=0;j<4;j++){
  const [x,y]=radial(4,angle+j*Math.PI/2)
  line(cx,cy,x,y,brass)
 }
 const [pinX,pinY]=radial(3,angle)
 disc(cx,cy,2,copper);disc(cx,cy,1,gold);dot(cx,cy,ivory);dot(pinX,pinY,ivory)
 // A chamfered steel tongue slides in a guide. The teeth pass over the wheel.
 box(14,4,23,5,ink);box(14,4,22,1,bevel)
 const end=23+travel
 box(14,5,end-14,3,'#587789');box(14,5,end-14,1,'#bedfd6')
 box(end-4,5,4,3,gold);box(end-4,5,3,1,ivory);dot(end,6,brass)
 for(let x=end-2;x>=14;x-=4){box(x,8,2,1,'#95b9bf');dot(x,7,'#95b9bf')}
 box(end-5,6,1,2,well)
 // The tongue cams the spring pawl down, then it returns into the notch.
 box(28,10,6,10,ink)
 box(30,9+lift,2,8-lift,trim)
 box(29,8+lift,4,3,copper);box(29,8+lift,4,2,brass)
 box(29,8+lift,3,1,ivory)
 for(let j=0;j<3;j++){
  const y=13+j*2+Math.round(lift*(2-j)/3)
  line(29,y,32,y-1,bevel);dot(29,y,shine)
 }
 box(29,18,4,1,latched?mint:trim)
 // Fixed receiver and short compression spring.
 box(34,4,11,5,ink)
 const stop=34+load
 box(stop,5,2,3,brass);box(stop,5,1,3,gold)
 if(end>=34)box(34,6,Math.min(load,end-33),1,ivory)
 for(let j=0;j<4;j++){
  const x=stop+2+Math.floor(j*(42-stop)/4)
  box(x,5+j%2,1,2,trim);dot(x,5+j%2,shine)
 }
 box(43,5,1,3,bevel)
 // The selected pattern lights first. Its key cap physically depresses.
 const y=4+press
 chamfer(2,3,13,17,ink);chamfer(3,6,11,13,copper)
 chamfer(3,y,11,12,latched?mint:active?gold:trim)
 chamfer(4,y+1,9,10,latched?'#17494e':active?'#533046':well)
 box(5,y,7,1,active?ivory:shine)
 const pattern=marks[mark]??keyhole
 const emblem=latched?mint:active?ivory:trim
 if(pattern.length===5){
  box(6,y+1,5,1,emblem);box(6,y+9,5,1,emblem)
  for(const x of [4,12])box(x,y+3,1,5,emblem)
  for(const x of [5,11])for(const j of [2,8])dot(x,y+j,emblem)
 }
 pattern.forEach((row,j)=>[...row].forEach((v,i)=>{
  if(v==='#')dot(8+i-(row.length>>1),y+5+j-(pattern.length>>1),emblem)
 }))
 // Rising shutter reveals the lamp. A check is part of the seated face,
 // not a success overlay. No continuous breathing after frame 16.
 chamfer(34,9,12,11,ink)
 chamfer(35,10,10,9,teal);chamfer(36,11,8,7,mint)
 const path=[[36,14],[37,15],[38,16],[39,16],[40,15],[41,14],[42,13],[43,12],[43,11]]
 for(const [x,y] of path.slice(0,tick)){dot(x,y,ink);dot(x,y-1,ink)}
 if(shutter<10){
  const h=10-shutter
  box(35,9,10,h,body)
  for(let row=10;row<9+h;row+=2)box(35,row,10,1,bevel)
  box(35,8+h,10,1,trim)
 }
 box(36,3,7,1,latched?mint:active?gold:bevel)
 if(latched){dot(37,3,pale);dot(42,3,pale)}
 return data
}
