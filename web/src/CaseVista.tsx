import {useLayoutEffect,useRef} from 'react'
import {animate} from './clock'

// Eight original, public route emblems. Nothing here reads a room, clue or private state.
export type Vista='quick'|'story0'|'story1'|'story2'|'story3'|'dynamic'|'post'|'solo'
const palettes:Record<Vista,string[]>={
 quick:['#222144','#493c6c','#875574','#f5996d'],
 story0:['#181c42','#344070','#665487','#ef8e83'],
 story1:['#162748','#214e70','#23858d','#ffbe79'],
 story2:['#311e47','#693163','#b85578','#ffad77'],
 story3:['#29204f','#613c78','#c46576','#ffd375'],
 dynamic:['#142745','#274c70','#527998','#91d6c3'],
 post:['#122442','#284574','#386997','#f5a681'],
 solo:['#272342','#503954','#a65b58','#ffce78']
}
function paint(c:CanvasRenderingContext2D,kind:Vista,t:number){
 const [night,sky,dusk,sun]=palettes[kind]
 const ink='#161731',plum='#482d4a',rust='#a05245',gold='#f2a657',cream='#ffdc92',white='#fff6c8'
 const sea='#226376',mint='#8ce5c4',jade='#39958f',rose='#da5257',red='#883246'
 const box=(x:number,y:number,w:number,h:number,color:string)=>{
   c.fillStyle=color;c.fillRect(Math.round(x),Math.round(y),w,h)
 }
 const dot=(x:number,y:number,col:string)=>box(x,y,1,1,col)
 function disk(x:number,y:number,r:number,col:string){
   for(let j=-r;j<=r;j++){
     const a=Math.floor(Math.sqrt(r*r-j*j))
     box(x-a,y+j,2*a+1,1,col)
   }
 }
 function star(x:number,y:number,n:number){
   if(n>0){box(x-n,y,2*n+1,1,cream);box(x,y-n,1,2*n+1,cream)}
   dot(x,y,white)
 }
 function window(x:number,y:number){
   box(x,y,5,7,ink);box(x+1,y+1,3,5,gold);box(x+1,y+1,3,3,cream);box(x+1,y+1,1,2,white)
 }
 function lamp(x:number,y:number){
   box(x,y,2,46-y,ink);box(x-2,y+1,6,1,rust);window(x-2,y-5)
   box(x-3,y-6,7,2,ink);box(x-1,y-8,3,2,ink);dot(x,y-8,cream)
   box(x-1,42,4,3,ink)
 }
 function letter(x:number,y:number){
   box(x-1,y-1,30,20,ink);box(x,y,28,18,cream);box(x,y,28,2,white)
   for(let i=0;i<7;i++){
     box(x+i*2,y+1+i,2,2,rust);box(x+26-2*i,y+i+1,2,2,rust)
     box(x+i*2,y+16-i,2,1,gold);box(x+26-i*2,y+16-i,2,1,gold)
   }
   disk(x+14,y+9,4,red);disk(x+14,y+8,3,rose);box(x+13,y+6,3,1,cream)
 }
 box(0,0,96,52,night);box(0,8,96,38,sky);box(0,19,96,24,dusk);box(0,26,96,10,sun)
 for(let j=0;j<13;j++)box((j*47)%94,8+(j*13)%18,3+j%9,1,j%2?sky:dusk)
 const moon=kind==='story3'?71:kind==='post'?26:78
 disk(moon,13,8,cream);disk(moon,12,6,white)
 if(kind!=='story3')disk(moon+3,10,6,sky)
 for(let j=0;j<20;j++)dot((j*43+3)%94,(j*17+5)%19,j%3?cream:white)
 // A single comet traverses the upper margin in sixteen discrete positions.
 const wave=t<8?t:16-t
 const comet=7+3*t
 box(comet-5,3+(t>>2),4,1,dusk);box(comet-2,3+(t>>2),3,1,cream);star(comet,3+(t>>2),t%7===0?1:0)
 for(let j=0;j<16;j++){
   const y=22+((11*j)%10)
   box(j*6,y,6,18,night);box(j*6+1,y-2,3,2,night)
   for(let k=0;k<3;k++)box(j*6+1,y+2+k*3,2,1,(j+k)%3?dusk:gold)
 }
 box(0,37,96,15,ink)
 for(let i=0;i<24;i++)box(i*4,45,2,3,plum)
 box(0,44,96,1,gold);box(0,47,96,1,rust)
 const water=kind==='story1'||kind==='post'
 if(water){
   box(0,33,96,19,night)
   for(let j=0;j<42;j++)box((j*37+(t>>2))%96,34+j%17,2+j%7,1,j%3?sea:sky)
   for(let j=0;j<10;j++)box(moon-4+(j*7+(t>>2))%6,33+j*2,1+(j*3)%8,1,j%3?cream:gold)
 }
 switch(kind){
   case 'story0':{
     for(let j=0;j<6;j++){
       const d=(j*8+t/2)%48
       disk(62-d,15-Math.floor(d/5),2+(j%3),j%2?'#7774a1':'#9b8ea9')
     }
     box(0,21,34,18,ink);box(0,23,33,12,sea);box(0,23,33,1,mint)
     for(let i=0;i<5;i++)window(1+6*i,25)
     box(32,16,20,22,ink);box(34,18,16,17,jade);window(36,20);window(43,20)
     box(29,14,25,3,ink);box(31,14,21,1,cream)
     box(50,22,21,15,ink);box(51,23,17,9,sea);box(51,24,16,2,mint)
     box(60,16,6,7,ink);box(58,15,10,2,gold);box(58,17,10,1,rust)
     box(68,23,4,13,plum);box(69,24,2,10,gold)
     box(0,34,75,2,gold);box(0,36,76,3,red)
     for(const x of [5,23,38,52,65]){
       disk(x,39,5,ink);disk(x,39,3,jade);disk(x,39,1,cream)
     }
     box(37,39,29,1,cream)
     disk(74,29,4,rust);disk(74,29,3,gold);disk(75,29,2,white)
     for(let i=0;i<7;i++)box(76+i*2,28-(i>>1),2,3+(i>>1)*2,'#ffd78966')
     lamp(92,24);break
   }
   case 'story1':{
     box(0,23,96,5,ink);box(0,22,96,1,cream);box(0,25,96,1,sea)
     for(let i=0;i<4;i++){
       const x=i*28-8
       for(let j=0;j<10;j++){
         const h=10-Math.floor(Math.sqrt(100-(10-j)**2))
         box(x+1+j,27,1,h+1,ink);box(x+26-j,27,1,h+1,ink)
         dot(x+j+1,28+h,sea);dot(x+26-j,28+h,sea)
       }
       box(x-2,26,5,16,ink);box(x-3,38,7,4,ink)
       box(x-2,26,1,12,jade);box(x-3,28,7,1,gold)
       window(x-2,16);box(x-3,15,7,2,ink)
     }
     box(21,10,26,3,ink);box(24,8,20,2,ink);box(23,9,22,1,mint)
     for(const x of [23,43])box(x,12,2,10,ink)
     box(28,13,12,5,ink);box(29,14,10,3,cream)
     box(0,20,96,1,ink)
     for(let i=0;i<20;i++)box(i*5,19,1,4,ink)
     break
   }
   case 'story2':{
     lamp(83,23);lamp(12,25)
     box(25,15,25,29,ink);box(27,14,21,28,red);box(28,13,19,25,rose)
     box(24,13,27,3,red);box(26,12,23,2,gold);box(28,10,19,2,rose)
     box(29,18,17,4,cream);box(30,19,15,2,ink);box(29,25,10,8,white)
     box(30,27,8,1,rust);box(30,29,6,1,rust);box(24,41,29,3,plum)
     letter(41,25-Math.floor(wave/3));star(68,17,1+Math.floor(wave/4));break
   }
   case 'story3':{
     for(const x of [8,68]){box(x,30,19,14,ink);box(x-3,28,25,2,gold);window(x+3,32);window(x+11,32)}
     box(29,18,33,26,ink);box(31,20,29,24,rust)
     for(let i=0;i<8;i++)box(27+i*2,18-i,37-i*4,1,i%2?jade:sea)
     box(44,5,3,7,ink);star(45,5,1)
     box(26,18,39,3,ink);box(26,18,39,1,cream);box(28,40,35,4,ink)
     for(const x of [31,57])box(x,21,3,19,gold)
     disk(45,28,11,ink);disk(45,28,9,gold);disk(45,28,8,white)
     for(const [x,y] of [[45,21],[45,34],[38,28],[51,28]])box(x,y,2,2,rust)
     box(44,23,2,6,plum);box(45,28,5,2,plum)
     for(let j=1;j<=6;j++)dot(45+j*Math.sin(t*Math.PI/8),28-j*Math.cos(t*Math.PI/8),red)
     disk(45,28,1,red)
     break
   }
   case 'quick':{
     lamp(15,24);lamp(80,24)
     box(22,18,52,25,ink);box(24,19,48,21,red)
     for(const x of [26,49]){
       box(x,16,20,22,gold);box(x+2,14,17,22,cream);box(x+3,14,16,3,white)
       for(let j=0;j<4;j++)box(x+4,21+j*3,9+j%2*4,1,rust)
     }
     box(46,17,2,23,rust);box(37,14,5,12,rose)
     box(49,30,21,11,ink);box(50,31,19,9,jade);box(51,32,17,7,mint)
     box(54,34,6,3,sea);box(63,31,1,9,sea);star(66,35,1)
     for(let i=0;i<5;i++)box(51+(t+i)%16,33+i,2,1,'#fff9c677')
     star(66,10,1+Math.floor(wave/3))
     break
   }
   case 'dynamic':{
     box(19,19,54,20,ink);box(21,20,50,18,cream)
     for(let i=0;i<4;i++){box(24+i*10,21,2,16,gold);box(23,22+i*4,44,1,gold)}
     disk(49,12,5,gold);disk(49,12,3,ink)
     disk(49,28,17,ink);disk(49,28,15,gold);disk(49,28,13,cream);disk(49,28,12,sea)
     for(let i=0;i<9;i++){
       const dx=Math.round(i*(wave+6)/12)
       box(49+dx,28-i,Math.max(1,5-(i>>1)),2,rose)
       box(46-dx,28+i,Math.max(1,5-(i>>1)),2,mint)
     }
     for(const [x,y] of [[49,18],[49,38],[39,28],[59,28]])star(x,y,1)
     disk(49,28,3,ink);disk(49,28,1,white);break
   }
   case 'post':{
     for(let j=0;j<15;j++)box(60-j,27+j,22+2*j,1,ink)
     for(let j=0;j<19;j++)box(60-(j>>3),15+j,11+(j>>3)*2,1,j>6&&j<13?rose:white)
     box(55,15,21,2,red);box(59,9,13,6,ink);box(61,10,9,5,cream)
     box(57,8,17,2,ink);box(60,6,11,2,rose);box(64,4,3,2,gold)
     box(62,26,5,8,red)
     for(let i=1;i<50;i++){
       const off=Math.round(wave*i/50)
       box(61-i,11-(i>>3)+off,1,2+(i>>3)*2,'#ffdf893d')
     }
     box(34,39,11,2,gold);box(36,41,7,1,red);box(39,32,1,7,ink)
     for(let i=0;i<5;i++)box(38-i,33+i,1+i,1,white)
     break
   }
   case 'solo':{
     box(18,39,64,5,rust);box(18,38,64,2,cream)
     box(27,21,25,17,ink);box(29,20,21,17,gold)
     for(let i=0;i<9;i++){
       box(27,13+i,1+i,1,gold);box(51-i,13+i,1+i,1,gold)
     }
     box(31,25,2,4,ink);box(43,25,2,4,ink);box(36,30,4,2,rose)
     box(25,30,7,1,white);box(44,30,7,1,white);letter(45,21);break
   }
 }
}
export function CaseVista({kind,active=false}:{kind:Vista;active?:boolean}){
 const ref=useRef<HTMLCanvasElement>(null)
 useLayoutEffect(()=>{
   const node=ref.current!,ctx=node.getContext('2d')
   if(!ctx)return
   let previous=-1
   const draw=(frame:number)=>{
     if(frame===previous)return
     previous=frame
     paint(ctx,kind,frame)
     node.dataset.frame=String(frame)
   }
   draw(0)
   if(!active)return
   let visible=true
   const observer=typeof IntersectionObserver==='undefined'?null:new IntersectionObserver(entries=>{visible=entries[0].isIntersecting})
   observer?.observe(node)
   const off=animate((ms,_,quiet)=>{if(visible||quiet)draw(quiet?0:Math.floor(ms/155)%16)})
   return ()=>{off();observer?.disconnect()}
 },[kind,active])
 return <canvas ref={ref} width={96} height={52} className="case-vista" data-scene={kind} data-moving={active} aria-hidden="true"/>
}
