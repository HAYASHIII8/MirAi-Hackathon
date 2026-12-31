import {bindSceneMotion} from './sceneMotion'
import {useLayoutEffect,useRef} from 'react'
import type {Phase} from '../../shared/index.ts'

const coats=['#ef7060','#4eb9ae','#ac87ef','#edab3e']
const hair=['#633341','#312b4a','#a4523e','#f3ddaa']
const fur=['#f3b05d','#f7e1cf','#8384ad','#4a4563']
const child=[
'.....kkkkkk.....','...kkhhhhhhkk...','..khhllllhhhhk..','..khhhhhhhhhhkk.',
'.khhhhshhhshhhk.','.khhssshhssshhk.','.khsssssssssshk.','.khssks ssks shk.'.replaceAll(' ','s'),
'..ksrks sskrsk..'.replaceAll(' ','s'),'...kssssssssk...','..kkggggggggkk..','..kccggccggcck..',
'.klcccgcccgcclk.','.kssccgcccgcssk.','..kkcccccccckk..','...kddddddddk...','...kdddk kddk...','..kgggkkkgggk...','..kkkk..kkkk....']
const kitty=['..k.....k....','..kfk. kfk..k.'.replace(' ','.'),'..kfffffk..kf','..ffhfhff..kf','..fkfffkf.kf.','..fffrffffk..','...kgggfffk..','...fflfflff..','...kk.kk.kk..']
import {Layers} from './layers'
export function Sprite({n,cat=false,look,dir=0}:{n:number,cat?:boolean,look?:import('../../shared/look').Look,dir?:number}){
if(look)return <Layers v={look} pet={cat} dir={dir}/>
const colors:Record<string,string>={k:'#281e37',f:fur[n],h:hair[n],l:'#fff5d6',s:n===2?'#d99770':'#ffdcad',r:'#f38278',g:'#ffce66',c:coats[n],d:'#494171'}
return <svg aria-hidden="true" className={cat?'cat':'person'} viewBox={cat?'0 0 13 9':'0 0 16 19'} shapeRendering="crispEdges">{(cat?kitty:child).map((row,y)=>[...row].map((a,x)=>colors[a]&&<rect key={x} x={x} y={y} width="1" height="1" fill={colors[a]}/>))}</svg>
}

function draw(c:CanvasRenderingContext2D,phase:Phase,room:string|null,theatre:boolean,memories:number,hasPost:boolean){
let seed=983
const rnd=()=> (seed=seed*16807%2147483647)/2147483647
const box=(x:number,y:number,w:number,h:number,color:string)=>{
c.fillStyle=color;c.fillRect(Math.floor(x),Math.floor(y),Math.round(w),Math.round(h))}
const ink='#28203e',wood='#723e49',light='#ffce76',cream='#fff1bb'
const disc=(x:number,y:number,r:number,color:string)=>{
for(let j=-r;j<=r;j++){let w=Math.round(Math.sqrt(r*r-j*j));box(x-w,y+j,w*2+1,1,color)}}
const glow=(x:number,y:number,r:number)=>{
for(const k of [1,.68,.38])disc(x,y,Math.round(r*k),'#ffae4e24')}
const parcel=(x:number,y:number,tint:string)=>{
 box(x-2,y+14,23,3,'#291a38');box(x,y,19,15,ink)
 box(x+1,y+1,17,12,tint);box(x+1,y+1,17,2,cream);box(x+2,y+10,15,3,'#31244055')
 box(x+7,y+1,3,12,light);box(x+1,y+5,17,2,light)
 box(x+12,y+3,4,3,cream);box(x+13,y+4,2,1,wood)
}
const vine=(x:number,y:number,n:number)=>{
 for(let i=0;i<n;i++){
  const a=x+Math.round(Math.sin(i)*2),b=y+4*i
  box(a,b,2,6,'#233642');box(a+(i%2?1:-4),b,5,4,'#265054')
  box(a+(i%2?2:-4),b,4,2,i%3?'#5a9980':'#98c789')
  if(i%4===2)box(a+2,b+2,2,2,'#ffb69d')
 }
}
const sky=['#242045','#312859','#40346b','#544079','#694983','#915682','#bb657e','#e78674','#ffc37f']
sky.forEach((s,i)=>box(0,i*15,360,15,s))
for(let i=0;i<106;i++){
let x=rnd()*360,y=rnd()*94;box(x,y,1,1,cream)
if(i%11===0){box(x-1,y,3,1,cream);box(x,y-2,1,5,cream)}}
glow(264,39,38);disc(264,39,14,cream);disc(269,35,12,'#40346b')
for(let i=0;i<35;i++)box(rnd()*360,63+rnd()*46,8+Math.floor(rnd()*44),2,'#ffc9ad44')
for(let j=0;j<2;j++)for(let x=0;x<360;x+=3){
let y=96+Math.sin(x/24+j)*11+Math.cos(x/10)*4+j*15
box(x,y,3,80,j?'#392f55':'#634672')
if(j&&rnd()<.3)for(let k=0;k<7;k++)box(x-k,y-18+3*k,k*2+1,4,'#392f55')}
const floor=(y:number)=>{
box(0,y,360,210-y,ink)
for(let j=y+2;j<210;j+=10)for(let i=-((j%20)*3);i<360;i+=57){
box(i,j,56,9,rnd()<.5?'#804956':'#784452');box(i,j,56,1,'#a7615c');box(i+6,j+4,23,1,'#65384c')}}
const windowPane=(x:number,y:number)=>{
box(x-3,y-3,33,39,ink);box(x,y,27,33,'#ee9158')
for(let i=0;i<2;i++)for(let j=0;j<2;j++){
box(x+i*15,y+j*18,12,15,light);box(x+i*15,y+j*18,12,7,cream)}
box(x-5,y+34,37,3,'#b76149');glow(x+14,y+15,34)}
if(phase==='home'||(phase==='split'&&room!=='platform')){
box(0,0,360,130,'#a65c50')
for(let i=0;i<360;i+=12){box(i,0,2,130,'#874443');box(i+2,0,1,130,'#c07758')}
for(let i of [0,8,114,123])box(0,i,360,6,wood)
floor(130)
for(let x of [27,292])windowPane(x,51)
for(let x of [79,245]){
box(x,53,36,70,ink)
for(let j=0;j<4;j++){
for(let i=0;i<6;i++){
let h=Math.floor(8+rnd()*6);box(x+3+i*5,69+j*16-h,4,h,['#60817b','#c36454','#dda454'][Math.floor(rnd()*3)])}
box(x,69+j*16,36,3,wood)}}
box(132,72,96,52,wood);box(129,70,102,5,'#f0a26b');box(144,81,72,43,ink)
if(phase==='home'){
// Dusk through the windows, two cups and a growing string of travel prints.
for(const x of [27,292]){
 for(const a of [x,x+15])for(const y of [51,69]){
  box(a,y,12,15,'#45467d');box(a,y+8,12,7,'#986689')
  box(a,y+11,12,4,'#ed9b77');box(a+4,y+3,1,1,cream)
  for(let i=0;i<3;i++)box(a+4*i,y+13-i,4,2+i,'#303558')
 }
 box(x-7,46,41,3,ink);vine(x-4,48,9);vine(x+30,48,6)
}
for(const x of [hasPost?198:136,211]){
 box(x,62,10,8,ink);box(x+1,63,7,6,x<211?'#8adac5':'#fdad89')
 box(x+1,63,7,1,cream)
}
for(let i=0;i<6;i++){
 const besidePost=hasPost&&i===1
 const x=besidePost?103:74+i*38+(i>=3?8:0),y=besidePost?32:36+Math.round(5*Math.sin(i))
 if(i===2||i===3)continue
 box(x,y-13,1,15,ink)
 box(x-9,y,20,18,wood);box(x-8,y,18,16,cream)
 box(x-6,y+2,14,10,i<(memories?3:1)?'#608895':'#c58464')
 box(x-4,y+4,3,3,light);box(x-6,y+9,14,3,'#433458');box(x-1,y-2,3,4,'#d89555')
 if(memories>=(i>3?i-1:i+1)){box(x+1,y+6,3,4,'#ffaf8c');box(x+5,y+6,2,4,'#9ef6d2')}
}
parcel(8,115,'#bf705a');parcel(326,118,'#638777')
// Native-cell fire and its spill are painted after the still plate.
}else{
 // The signal room is cold brass and turquoise. The archive has paper drawers.
 const control=room==='control'
 box(0,0,360,129,control?'#20344799':'#35274577')
 box(125,70,110,58,ink);box(128,73,104,52,control?'#375668':'#995547')
 for(let i=0;i<5;i++){
  const x=132+i*20
  if(control){
   box(x,78,16,21,ink);box(x+2,80,12,17,'#57b1a5')
   for(let j=0;j<6;j++)box(x+2+j*2,88+Math.sin(i+j)*4,2,2,cream)
   box(x+5,104,5,17,ink);box(x+2,105+(i%3)*4,11,5,i%2?light:'#ed7359')
  }else for(let j=0;j<3;j++){
   box(x,77+j*15,18,13,wood);box(x+1,78+j*15,16,10,'#c88457')
   box(x+5,81+j*15,8,3,cream);box(x+6,85+j*15,6,2,ink)
  }
 }
 if(control)for(const x of [16,271]){box(x,22,74,5,ink);box(x,23,74,1,'#87dcda');vine(x+10,26,4)}
 else for(const x of [18,309]){parcel(x,111,'#cb7856');parcel(x+10,96,'#6eafa3')}
}
}else{
floor(146)
box(0,116,360,30,'#392338')
for(let x=-50;x<360;x+=110){
box(x,94,107,44,ink);box(x+3,91,101,4,'#494064');box(x+2,98,103,35,'#9f414a')
box(x+2,122,103,3,light)
for(let i=0;i<6;i++){box(x+6+i*16,102,14,17,ink);box(x+8+i*16,104,10,13,light);box(x+8+i*16,104,10,5,cream)}
}
for(let x=4;x<360;x+=20){box(x,135,12,5,ink);box(x,136,9,1,'#676084')}
box(0,144,360,4,light)
for(let x=0;x<360;x+=9)box(x,149,6,2,cream)
for(const x of [33,293]){
 box(x,171,32,3,ink);box(x+2,168,28,3,wood);box(x+2,168,28,1,light)
 for(const dx of [3,26])box(x+dx,174,3,5,ink)
}
if(phase==='lobby'){
box(15,62,129,88,wood)
for(let i=0;i<29;i++)box(11+i*5,66,2,79,'#a85b50')
for(let i=0;i<19;i++){box(0,38+i*2,113+i*3,3,ink);box(0,38+i*2,109+i*3,1,'#534064')}
windowPane(24,91);windowPane(106,91);box(63,86,32,64,ink);box(66,89,26,58,'#bc6550');box(70,93,18,25,light);box(85,128,3,3,cream)
}
for(let x of [9,333]){
box(x,42,5,115,ink);box(x-9,39,24,4,ink);box(x-6,43,17,20,ink);box(x-4,45,13,15,cream);glow(x+2,52,38)}
}
if(phase==='lobby'){
 // Curved ticket-office canopy and a miniature mail depot.
 for(let i=0;i<9;i++){
  const x=14+i*14
  box(x,76,14,9,ink);box(x+1,76,12,7,i%2?'#cf5b57':'#ffcb89')
  box(x+1,76,12,2,i%2?'#f18d65':cream);box(x+3,83,8,2,wood)
 }
 vine(19,85,15);vine(140,85,9)
 parcel(30,134,'#bc6754');parcel(46,137,'#5b8a88');parcel(38,121,'#d48162')
 box(267,132,22,23,ink);box(269,131,18,21,'#bc454d');box(270,129,16,3,light)
 box(271,134,14,3,ink);box(274,141,8,5,cream);box(277,142,2,2,'#d45452')
 for(const x of [161,221,305]){box(x,80,2,11,ink);box(x-2,79,6,2,cream)}
 for(let i=0;i<28;i++){const x=161+3*i;box(x,62-i/2,9,1,'#ffcda555')}
}else if(phase==='split'&&room==='platform'){
 box(0,0,360,145,'#13456166')
 for(let x=34;x<350;x+=64){
  box(x,58,4,88,ink);box(x-5,54,14,25,ink);box(x-3,56,10,20,'#23404e')
  disc(x+2,61,3,'#fe7959');disc(x+2,71,3,'#75fae2');glow(x+2,70,13)
 }
}else if(phase==='station'||phase==='reunion'||phase==='solved'){
 for(let i=0;i<360;i+=12){box(i,76,10,3,ink);box(i,80,10,1,'#e99670')}
 for(const x of [32,300]){box(x,78,7,68,ink);box(x+1,80,2,62,wood);parcel(x+3,130,'#b36260')}
 if(phase!=='station')for(let i=0;i<18;i++){
  const x=27+i*18,y=26+Math.round(Math.sin(i)*13)
  box(x,y,2,7,light);box(x-2,y+2,6,2,cream);glow(x,y,8)
 }
}
if(theatre){
 box(0,0,360,144,'#371d3c')
 for(let x=0;x<360;x+=9){
   const h=35+Math.floor(91*Math.pow(Math.abs(x-180)/180,3))
   box(x,0,9,h,'#872746');box(x+2,0,3,h,'#bc4054');box(x,h,9,3,light)
 }
 for(const x of [48,311]){box(x-5,72,10,69,wood);disc(x,72,9,cream);glow(x,72,33)}
 for(let x=76;x<290;x+=24){box(x,122,21,18,'#a64058');box(x+1,124,19,3,'#ef826d')}
 box(0,143,360,4,light)
}
disc(180,45,22,ink);disc(180,45,19,'#cd8556');disc(180,45,16,cream)
for(let i=0;i<12;i++)box(179+Math.sin(i*Math.PI/6)*13,44+Math.cos(i*Math.PI/6)*13,2,2,wood)
box(179,34,2,12,ink);box(180,44,8,2,ink)
for(let i=0;i<96;i++)box(rnd()*360,150+rnd()*60,Math.ceil(rnd()*3),1,'#e7987544')
}
export function Backdrop({phase,room=null,theatre=false,memories=0,hasPost=false}:{phase:Phase,room?:string|null,theatre?:boolean,memories?:number,hasPost?:boolean}){
const ref=useRef<HTMLCanvasElement>(null)
useLayoutEffect(()=>{
  draw(ref.current!.getContext('2d')!,phase,room,theatre,memories,hasPost)
  return bindSceneMotion(ref.current!,{phase,room,theatre,hasPost,preview:true})
},[phase,room,theatre,memories,hasPost])
return <canvas ref={ref} width="360" height="210" aria-hidden="true"/>
}
