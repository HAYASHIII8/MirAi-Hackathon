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
export function Sprite({n,cat=false}:{n:number,cat?:boolean}){
const colors:Record<string,string>={k:'#281e37',f:fur[n],h:hair[n],l:'#fff5d6',s:n===2?'#d99770':'#ffdcad',r:'#f38278',g:'#ffce66',c:coats[n],d:'#494171'}
return <svg aria-hidden="true" className={cat?'cat':'person'} viewBox={cat?'0 0 13 9':'0 0 16 19'} shapeRendering="crispEdges">{(cat?kitty:child).map((row,y)=>[...row].map((a,x)=>colors[a]&&<rect key={x} x={x} y={y} width="1" height="1" fill={colors[a]}/>))}</svg>
}

function draw(c:CanvasRenderingContext2D,phase:Phase,room:string|null,theatre:boolean){
let seed=983
const rnd=()=> (seed=seed*16807%2147483647)/2147483647
const box=(x:number,y:number,w:number,h:number,color:string)=>{
c.fillStyle=color;c.fillRect(Math.floor(x),Math.floor(y),w,h)}
const ink='#28203e',wood='#723e49',light='#ffce76',cream='#fff1bb'
const disc=(x:number,y:number,r:number,color:string)=>{
for(let j=-r;j<=r;j++){let w=Math.round(Math.sqrt(r*r-j*j));box(x-w,y+j,w*2+1,1,color)}}
const glow=(x:number,y:number,r:number)=>{
let g=c.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,'#ffae4ea8');g.addColorStop(1,'#ff9e4000');c.fillStyle=g;c.fillRect(x-r,y-r,r*2,r*2)}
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
for(let x=151;x<211;x+=4){let h=Math.floor(6+rnd()*21);box(x,123-h,4,h,'#ef7940');box(x,127-h/2,4,h/2,light)}
glow(180,109,55)
}else for(let x=148;x<213;x+=16){box(x,85,13,17,'#75bdac');box(x,108,6,4,light)}
}else{
floor(146)
box(0,116,360,30,'#392338')
for(let x=-50;x<360;x+=110){
box(x,94,107,44,ink);box(x+3,91,101,4,'#494064');box(x+2,98,103,35,'#9f414a')
box(x+2,122,103,3,light)
for(let i=0;i<6;i++){box(x+6+i*16,102,14,17,ink);box(x+8+i*16,104,10,13,light);box(x+8+i*16,104,10,5,cream)}
}
box(0,144,360,4,light)
if(phase==='lobby'){
box(15,62,129,88,wood)
for(let i=0;i<29;i++)box(11+i*5,66,2,79,'#a85b50')
for(let i=0;i<19;i++){box(0,38+i*2,113+i*3,3,ink);box(0,38+i*2,109+i*3,1,'#534064')}
windowPane(24,91);windowPane(106,91);box(63,86,32,64,ink);box(66,89,26,58,'#bc6550');box(70,93,18,25,light);box(85,128,3,3,cream)
}
for(let x of [9,333]){
box(x,42,5,115,ink);box(x-9,39,24,4,ink);box(x-6,43,17,20,ink);box(x-4,45,13,15,cream);glow(x+2,52,38)}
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
for(let i=0;i<360;i++){
let y=8+Math.sin(i*Math.PI/120)**2*15
box(i,y,1,2,ink)
if(i%18===8){box(i,y,1,6,ink);disc(i,y+6,2,cream);glow(i,y+6,11)}}
disc(180,45,22,ink);disc(180,45,19,'#cd8556');disc(180,45,16,cream)
for(let i=0;i<12;i++)box(179+Math.sin(i*Math.PI/6)*13,44+Math.cos(i*Math.PI/6)*13,2,2,wood)
box(179,34,2,12,ink);box(180,44,8,2,ink)
for(let i=0;i<96;i++)box(rnd()*360,150+rnd()*60,Math.ceil(rnd()*3),1,'#e7987544')
}
export function Backdrop({phase,room=null,theatre=false}:{phase:Phase,room?:string|null,theatre?:boolean}){
const ref=useRef<HTMLCanvasElement>(null)
useLayoutEffect(()=>draw(ref.current!.getContext('2d')!,phase,room,theatre),[phase,room,theatre])
return <canvas ref={ref} width="360" height="210" aria-hidden="true"/>
}
