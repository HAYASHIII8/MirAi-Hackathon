// MirAi · H1 — world scenery only. Physical scaling belongs to Stage.
// Local canvas, fixed integer cells. No user data, images, timers or input handlers.
import {useLayoutEffect,useRef} from 'react'
import {bindSceneMotion} from './sceneMotion'
import {storySet,paintStorySet} from './storyScenery'
import type {Phase} from '../../shared/index.ts'

type Options={phase:Phase, storyChapter?:number, room?:string|null, theatre?:boolean, memories?:number, hasPost?:boolean}
export function Backdrop({phase,storyChapter,room=null,theatre=false,memories=0,hasPost=false}:Options){
  const ref=useRef<HTMLCanvasElement>(null)
  useLayoutEffect(()=>{
    const ctx=ref.current!.getContext('2d')!
    ctx.clearRect(0,0,360,210)
    paint(ctx,phase,room,theatre,memories,hasPost,storyChapter)
    return bindSceneMotion(ref.current!,{phase,room,theatre,storyChapter,hasPost})
  },[phase,room,theatre,memories,hasPost,storyChapter])
  return <canvas ref={ref} width="360" height="210" aria-hidden="true"/>
}

export function paint(c:CanvasRenderingContext2D,phase:Phase,room:string|null,theatre:boolean,memories:number,hasPost:boolean,storyChapter?:number){
 const set=storySet({phase,room,theatre,storyChapter})
 if(set){paintStorySet(c,set);return}
 const K='#211c35',D='#322440',B='#553046',W='#85464a',R='#bf5950',A='#e59156',G='#ffc46b',Y='#fff0b3',F='#86d4c3'
 let state=427
 const rand=(n:number)=>{state=state*16807%2147483647;return Math.floor(state*n/2147483647)}
 const I=Math.round
 function b(x:number,y:number,w:number,h:number,s:string){
   c.fillStyle=s;c.fillRect(I(x),I(y),I(w),I(h))
 }
 const dot=(x:number,y:number,s:string)=>b(x,y,1,1,s)
 function line(x:number,y:number,u:number,v:number,s:string,w=1){
   const n=Math.max(1,Math.abs(u-x),Math.abs(v-y))
   for(let i=0;i<=n;i++)b(x+(u-x)*i/n,y+(v-y)*i/n,w,w,s)
 }
 function oval(x:number,y:number,rx:number,ry:number,s:string){
   for(let j=-ry;j<=ry;j++){
     const a=I(rx*Math.sqrt(1-j*j/(ry*ry)))
     b(x-a,y+j,2*a+1,1,s)
   }
 }
 const disc=(x:number,y:number,r:number,s:string)=>oval(x,y,r,r,s)
 const halo=(x:number,y:number,r:number,s='#ffb13e')=>{
   for(const q of [1,.72,.44,.23])disc(x,y,I(r*q),s+'19')
 }
 function arch(x:number,y:number,w:number,h:number,s:string){
   const a=Math.floor(w/2),d=w%2
   for(let i=0;i<a;i++){
     const f=I(Math.sqrt(a*a-(i-a)**2))
     b(x+a-f,y+i,f*2+d,1,s)
   }
   b(x,y+a,w,h-a,s)
 }
 function bevel(x:number,y:number,w:number,h:number,s:string,light:string,edge=K){
   b(x,y,w,h,edge);b(x+1,y+1,w-2,h-3,s);b(x+1,y+1,w-2,1,light);b(x+1,y+1,1,h-4,light)
 }
 function star(x:number,y:number,s:string,n=2){
   b(x-n,y,2*n+1,1,s);b(x,y-n-1,1,2*n+3,s);dot(x,y,Y)
 }
 function cord(x:number,y:number,u:number,v:number,fall:number,s:string){
   for(let i=x;i<=u;i++){
     const a=(i-x)/(u-x),j=I(y+(v-y)*a+4*a*(1-a)*fall)
     dot(i,j,s)
   }
 }
 function leaves(x:number,y:number,r:number,blue=false){
   const h=blue?['#172337','#174454','#266266','#448888','#8bc1a5']:['#22313b','#244949','#326054','#51825d','#98ae63']
   for(let i=0;i<14;i++){
     const a=x+rand(2*r)-r,j=y+rand(r)-Math.floor(r/2)
     oval(a,j,4+rand(4),3+rand(3),h[0]);oval(a,j-2,4,3,h[1+rand(2)])
     b(a-3,j-4,4,2,h[3]);b(a-2,j-5,3,1,h[4])
   }
 }
 function vine(x:number,y:number,n:number){
   for(let i=0;i<n;i++){
     const a=x+I(2*Math.sin(i*.7)),j=y+4*i,d=i%2?0:-4
     b(a,j,1,6,K);b(a+d,j,5,3,'#225053');b(a+d+1,j-1,3,2,i%3?'#5fa175':'#9cba68')
     if(i%5===2){b(a+d,j+3,3,2,'#d76665');dot(a+d+1,j+3,Y)}
   }
 }
 function pot(x:number,y:number){
   bevel(x-7,y-10,15,11,W,A);bevel(x-10,y-13,21,5,R,G)
   leaves(x,y-17,8);vine(x+5,y-18,3)
 }
 function luggage(x:number,y:number,w:number,h:number,s:string){
   b(x+I(w/2)-4,y-3,8,4,K);b(x+I(w/2)-2,y-2,4,2,A)
   bevel(x,y,w,h,s,'#e8a567')
   b(x+1,y+4,w-2,1,B)
   for(const i of [x+4,x+w-6]){b(i,y+1,2,h-3,B);b(i,y+4,2,2,G)}
   b(x+I(w/2)-1,y+3,3,2,Y)
 }
 // The walk band starts at y=130. All wear, reflections and trim here are flat.
 function wood(base:number,warm=true){
   const a=warm?['#4c2f41','#713c47','#81444a','#78404a','#965452','#643748']:['#28223b','#43304a','#513953','#48324f','#624057','#342542']
   b(0,base,360,210-base,a[0])
   for(let y=base+1;y<210;y+=10){
     for(let x=-rand(55);x<360;){
       const w=48+rand(30)
       b(x,y,w-1,9,a[1+rand(3)]);b(x,y,w-1,1,a[4]);b(x,y+8,w-1,1,a[5])
       const t=x+6+rand(12)
       b(t,y+3,12+rand(24),1,a[5]);b(t+4,y+4,9,1,a[5]);b(x+w-10,y+6,6,1,a[4])
       dot(x+1,y+3,a[0]);dot(x+w-3,y+6,a[0]);x+=w
     }
   }
   for(const x of [0,327])b(x,base,33,90,'#22193530')
 }
 function tile(base:number,dark=false,brass=false){
   const a=dark?['#1b2139','#29314b','#2e3751','#383d57','#474b64','#404764']:['#28263e','#48405a','#51445d','#5e4c64','#836575','#796275']
   b(0,base,360,210-base,a[0])
   for(let y=base,i=0;y<210;i++){
     const h=10+i*2,w=28+i*5
     for(let x=180-w*8-(i%2)*I(w/2);x<360;x+=w){
       b(x,y+1,w-1,h-1,a[1+rand(3)]);b(x,y+1,w-1,1,a[4]);b(x+1,y+2,1,h-4,a[5])
       b(x+rand(w-12),y+4,rand(11),1,a[5]);dot(x+6,y+h-1,a[0])
     }
     y+=h
   }
   for(const y of [base,201]){
     b(0,y,360,4,a[0]);b(0,y,360,1,brass?'#cb8b61':a[4])
     for(let i=4;i<360;i+=10)b(i,y+2,7,1,brass?'#95634f':a[3])
   }
   b(0,base+4,360,4,'#14182c44')
 }
 function reflection(x:number,y:number,r:number,s:string){
   for(let i=0;i<20;i++){
     const w=rand(r)+2
     b(x+rand(r)-r/2-w/2,y+rand(51),w,1,s)
   }
 }
 // An unnumbered railway medallion. No time, digits, route sequence or text.
 function rose(x:number,y:number,r:number){
   for(const [i,s] of [K,'#754344','#d48b51','#ffc77a','#9a5750',K,'#304051'].entries())disc(x,y,r-i,s)
   for(let i=0;i<16;i++){
     const a=i*Math.PI/8,d=r-8
     dot(x+Math.cos(a)*d,y+Math.sin(a)*d,G)
   }
   const d=r-9
   for(let i=-3;i<=3;i++){
     const n=I(d*(1-Math.abs(i)/4))
     b(x-n,y+i,n*2+1,1,i<0?Y:A);b(x+i,y-n,1,n*2+1,i<0?G:Y)
   }
   disc(x,y,3,B);disc(x,y,2,G);dot(x,y,Y)
 }
 function books(x:number,y:number,w:number,h:number){
   const palette=['#3e7273','#af514a','#d28655','#855273','#575379','#ac8157','#4b7762']
   for(let i=x;i<x+w-4;){
     const t=3+rand(4),a=h-1-rand(5)
     b(i,y-a,t-1,a,palette[rand(7)]);b(i,y-a,1,a,'#fce79944')
     b(i,y-a+2,t-1,1,'#ffde9077');b(i,y-3,t-1,1,'#230e3155')
     i+=t
   }
 }
 function shelf(x:number,y:number,w:number,n:number){
   bevel(x-2,y-4,w+4,n*16+8,B,W)
   b(x,y,w,16*n,K)
   for(let i=0;i<n;i++){
     const v=y+16*i+13
     books(x+2,v,w-1,13);b(x,v,w,3,W);b(x,v,w,1,'#c37b55')
   }
   bevel(x-5,y-6,w+10,6,W,A)
 }
 function windowSky(x:number,y:number,w:number,h:number){
   for(let i=0;i<h;i++)b(x,y+i,w,1,['#343767','#555283','#96618c','#f29179','#ffcf91'][Math.floor(i*5/h)])
   for(let i=0;i<8;i++)dot(x+rand(w),y+rand(16),Y)
   for(let i=x;i<x+w;i+=4){
     const a=5+rand(12)
     b(i,y+h-a,4,a,'#363454');b(i+1,y+h-a+3,1,2,rand(2)?A:Y)
   }
   for(let i=x+9;i<x+w;i+=12){b(i,y,2,h,D);b(i+2,y,1,h,W)}
   for(const j of [y+13,y+h-13]){b(x,j,w,2,D);b(x,j+2,w,1,A)}
 }
 function hearth(){
   b(0,0,360,130,'#ae6350')
   for(let x=0;x<360;x+=9){
     b(x,0,1,130,'#763c46');b(x+1,0,1,130,'#d17d58')
     b(x+3,12+rand(35),1,35+rand(50),'#94474766')
   }
   for(const y of [0,16,103,119,126])bevel(0,y,360,7,W,'#d88358')
   for(const x of [1,68,111,242,281,349])bevel(x,0,9,130,B,W)
   for(let j=0;j<46;j++){b(0,j,97-j*2,1,'#352039aa');b(263+j*2,j,97-j*2,1,'#352039aa')}
   line(0,44,91,0,K,7);line(269,0,359,45,K,7)
   line(0,46,92,1,W,3);line(267,0,358,46,W,3)
   wood(129)
   for(const x of [17,293]){
     arch(x-5,29,60,74,B);arch(x-3,32,56,68,'#d88857')
     arch(x,34,50,64,K);windowSky(x+3,50,44,44)
     for(let j=0;j<7;j++)b(x+19-j*2,41+j,12+j*4,1,'#625080')
     bevel(x-4,94,58,6,W,A)
     for(let i=0;i<2;i++)vine(x+3+40*i,38,5+i)
     leaves(x+23,39,13)
     b(x+6,98,36,31,'#59284366')
     for(let j=0;j<64;j++)b(x+7+(x<100?1:-1)*I(j*.7),130+j,34,1,'#ef90721b')
   }
   shelf(79,61,35,4);shelf(245,61,35,4)
   for(let y=0;y<72;y+=7){
     b(155,y,51,7,B)
     for(let i=0;i<3;i++)b(156+i*16,y,15,6,rand(2)?'#854049':'#a55149')
   }
   bevel(149,4,62,8,W,A)
   rose(180,38,21)
   // Same four memory-print anchors, count thresholds and post clearance as the fixed game.
   for(let i=0;i<6;i++){
     if(i===2||i===3)continue
     const beside=hasPost&&i===1
     const x=beside?103:74+i*38+(i>=3?8:0),y=beside?32:36+I(5*Math.sin(i))
     b(x,y-13,1,15,K);b(x-9,y,20,18,'#723e49');b(x-8,y,18,16,'#fff1bb')
     b(x-6,y+2,14,10,i<(memories?3:1)?'#608895':'#c58464')
     b(x-4,y+4,3,3,'#ffce76');b(x-6,y+9,14,3,'#433458');b(x-1,y-2,3,4,'#d89555')
     if(memories>=(i>3?i-1:i+1)){b(x+1,y+6,3,4,'#ffaf8c');b(x+5,y+6,2,4,'#9ef6d2')}
   }
   // Arched firebox and a stepped pool of light, never a new floor prop.
   for(let y=72;y<128;y+=7){
     b(132,y,96,7,B)
     for(let j=0;j<6;j++)b(133+j*16,y,14,6,['#ac5346','#c96949','#934348'][rand(3)])
   }
   bevel(126,70,108,8,W,A);bevel(130,77,100,4,B,W)
   for(let i=0;i<5;i++)arch(142+i,80+i,76-2*i,48-i,[B,A,'#a85648',D,K][i])
   b(149,107,62,21,'#411e34');b(139,125,82,5,K)
   for(const x of [154,170,186,199]){
     b(x,121,11,5,B);b(x,121,11,1,A);disc(x,123,2,'#e98548')
   }
   for(const x of [hasPost?198:136,211]){
     bevel(x,62,10,8,x<211?F:'#ffad8d',Y);b(x+9,63,2,4,B)
   }
   for(const x of [8,337]){luggage(x,116,18,14,W);pot(x+6,114)}
   for(const x of [36,300]){
     for(let i=0;i<3;i++){disc(x+8*i,125,5,B);disc(x+8*i,125,3,A);disc(x+8*i,125,1,W)}
     for(let i=0;i<2;i++){disc(x+4+8*i,119,5,D);disc(x+4+8*i,119,3,'#de8e59');dot(x+4+8*i,119,B)}
   }
   for(const x of [123,231]){b(x,81,5,44,B);b(x,82,2,41,A);bevel(x-3,119,11,8,W,A);b(x,86,4,1,G)}
   vine(15,0,8);vine(339,0,9)
 }

 function skyline(sun:boolean){
   const p=sun?['#5975a3','#7489ac','#a597b7','#df92a3','#ffac83','#ffd784','#ffe4a1']:
     ['#151e46','#232a59','#30356c','#40437e','#56539a','#9860a0','#dc7d91']
   for(let i=0;i<7;i++)b(0,i*13,360,32,p[i])
   if(!sun){
     for(let i=0;i<74;i++){
       const x=rand(360),y=rand(63)
       if(i%13===0)star(x,y,F,1);else dot(x,y,i%2?'#928cca':'#efd7a5')
     }
   }
   const mx=sun?232:248,my=sun?55:39
   halo(mx,my,37,sun?'#ffdf88':'#96dffc');disc(mx,my,14,sun?Y:'#fff4d5')
   if(!sun)disc(mx+6,my-4,12,p[2])
   for(let i=0;i<25;i++){
     const x=rand(355),y=24+rand(55),s=sun?'#ffe6b877':'#caa1e744'
     b(x,y,15+rand(32),1,s);b(x+4,y-2,8+rand(12),2,s)
   }
   for(let layer=0;layer<2;layer++)for(let x=0;x<360;x+=2){
     const h=I(13+8*Math.sin(x*.048+layer)+4*Math.cos(x*.12)+2*Math.sin(x*.38))
     b(x,88+layer*9-h,2,h+6,sun?['#bd7391','#905578'][layer]:['#514279','#393362'][layer])
   }
   for(let x=-3;x<360;){
     const w=7+rand(10),y=72+rand(16)
     b(x,y,w,94-y,sun?'#624463':'#26264b')
     if(rand(2)){b(x+3,y-5,3,5,D);b(x+2,y-4,5,1,W)}
     for(let j=y+4;j<90;j+=4)for(let i=2;i<w-2;i+=4)if(rand(3))b(x+i,j,2,2,rand(2)?G:'#ca8894')
     x+=w+1
   }
 }
 function train(y:number,warm:boolean){
   const body=warm?'#b2484a':'#53486a'
   b(0,y-3,360,49,K)
   for(let x=-17;x<365;x+=112){
     b(x+5,y-5,100,2,K);b(x+7,y-4,96,1,'#a87575')
     b(x+2,y-2,106,2,'#4c3a55');b(x+1,y+1,108,36,body)
     b(x+2,y+2,106,2,warm?'#ff9662':'#6995ac')
     b(x+2,y+25,106,3,'#e9a65e');b(x+2,y+29,106,1,W)
     b(x+2,y+35,106,3,'#37203f')
     for(let i=0;i<5;i++){
       const px=x+4+i*16
       bevel(px,y+5,15,18,'#ed854d',W);b(px+2,y+7,11,12,G);b(px+2,y+7,11,5,Y)
       b(px+2,y+10,11,1,'#e79854');b(px+2,y+16,3,4,W)
       b(px+9,y+17,4,3,W)
     }
     bevel(x+86,y+4,19,35,warm?'#84374b':'#323354','#cc7763')
     for(let j=0;j<2;j++)bevel(x+88+j*8,y+7,7,15,G,Y)
     b(x+95,y+6,1,31,K);b(x+87,y+36,17,2,A)
     for(const j of [17,29,74,86]){
       disc(x+j,y+42,5,D);disc(x+j,y+42,3,'#5b5062');disc(x+j,y+42,1,K)
     }
   }
 }
 function flowers(x:number,y:number){
   leaves(x,y,8)
   for(let i=0;i<15;i++){
     const px=x-10+rand(20),py=y-7+rand(10)
     disc(px,py,2,[R,'#e5836d','#de797e',G][rand(4)])
     b(px-1,py-1,2,1,Y)
   }
 }
 function pier(x:number,h:number){
   b(x-8,0,17,h,K);b(x-6,0,13,h-3,'#385260');b(x-4,0,2,h-8,'#6e9b91');b(x+3,0,2,h-8,'#2b3547')
   for(const y of [12,46,h-19,h-9]){bevel(x-10,y,21,7,'#85474d',G);b(x-8,y+2,17,2,'#bf7353')}
 }
 function lobby(){
   skyline(true)
   train(88,false)
   // Glass barrel vault and iron fanlights across a pink departure sky.
   for(let x=0;x<360;x++){
     const dx=x-180,d=I(9+dx*dx/360)
     b(x,0,1,d,K);b(x,d,1,3,'#94605e');b(x,d+3,1,2,G)
     b(x,d+5,1,5,'#234457');b(x,d+10,1,2,'#65a39f')
     if(x%32<2)b(x,d+12,1,61,'#2b3752')
     if(x%32>=2&&x%32<5)b(x,d+12,1,62,'#ffefae44')
     if(Math.abs(dx)%23<2)b(x,0,1,d-3,'#3a4a58')
   }
   for(const x of [0,275]){
     bevel(x,3,85,6,'#5b464f','#8c6752')
     for(let i=0;i<3;i++){b(x+24+i*17,11,14,21,'#34314c');b(x+25+i*17,13,12,17,'#51415c')}
   }
   for(const y of [48,67,73]){b(0,y,360,2,'#303449');b(0,y+2,360,1,'#ffe3a9')}
   for(const x of [93,123,237,267]){line(x,68,x+15,73,K);line(x,68,x-15,73,K)}
   for(const x of [104,256])pier(x,130)
   for(let side=0;side<2;side++){
     const x=side?201:114
     for(let i=0;i<8;i++){
       const py=I(27+8*Math.sin(i*.48))
       const v=x+i*6
       line(v,py,v+6,I(27+8*Math.sin((i+1)*.48)),D)
     }
   }
   bevel(175,0,10,26,W,A)
   for(const x of [141,200])for(let j=0;j<3;j++)bevel(x+(x<180?j*3:0),33+5*j,19-3*j,5,'#ba7449',Y)
   rose(180,40,24)
   // Left parcel window, right night-flower kiosk. Different profiles, no false text.
   for(const side of [0,1]){
     const x=side?272:6
     bevel(x,59,83,71,'#614052','#ba7351')
     b(x+4,69,75,41,K)
     for(let i=0;i<5;i++){
       const a=x+6+i*14
       b(a,74,12,26,A);b(a+1,76,10,20,G);b(a+1,77,10,7,Y)
       b(a,81,12,1,W);b(a+5,74,1,21,W)
     }
     bevel(x-2,99,87,31,side?'#246069':'#904448',A)
     for(let i=0;i<5;i++)bevel(x+2+i*16,107,14,18,side?'#28505a':'#763545',side?'#49918c':R,B)
     bevel(x-4,98,91,6,'#a75948',G)
     for(let i=0;i<9;i++){
       const col=i%2?'#ffdc99':side?'#2d827d':'#d6574f'
       const px=x-4+10*i
       b(px,56,10,12,K);b(px+1,57,9,10,col);b(px+2,67,7,3,D)
       b(px+2,66,7,3,col);b(px+1,59,9,2,'#ffe9be66')
     }
     for(let j=0;j<4;j++)b(x+7+j*5,48-j*3,68-j*10,3,side?'#285762':'#904350')
     bevel(x+13,32,57,19,'#65304a','#cf7753');b(x+15,34,53,14,'#37304b')
     for(let i=0;i<4;i++){b(x+17,36+i*3,9,1,A);b(x+56,36+i*3,9,1,A)}
     if(side){
       for(let i=0;i<5;i++)disc(x+41+I(4*Math.cos(i*1.256)),41+I(4*Math.sin(i*1.256)),2,'#f59575')
       disc(x+41,41,2,Y)
     }else{
       bevel(x+33,36,17,11,A,Y);line(x+34,37,x+41,42,B);line(x+41,42,x+48,37,B)
     }
     bevel(x,51,82,6,'#5e374b',G)

     if(side){
       for(let j=0;j<3;j++)flowers(x+16+j*23,94)
       leaves(x+12,46,9);leaves(x+72,43,8);vine(x+2,49,10)
     }else{
       for(let i=0;i<3;i++)bevel(x+13+i*20,78,16,18,'#44304a','#c17b50')
       for(let i=0;i<3;i++){b(x+17+i*20,83,8,7,Y);b(x+18+i*20,86,6,1,A)}
       luggage(x+36,90,16,9,'#3a7772')
     }
   }
   tile(129,false,true)
   for(const x of [4,328]){oval(x+13,132,19,3,K);luggage(x,115,27,16,'#9d4745');luggage(x+3,103,19,12,'#386d68')}
   for(const x of [97,255])pot(x,129)
   for(let i=0;i<6;i++)reflection(120+i*24,135,20,'#ffbd7144')
   for(let i=0;i<4;i++)for(let j=0;j<58;j++)b(104+i*46+I(j*.52),135+j,16,1,'#ffdc7514')
   for(const x of [0,359]){leaves(x,18,14);vine(x?352:7,11,16)}
 }
 function station(){
   skyline(false)
   train(84,true)
   for(const x of [18,84,285,345]){pier(x,130);line(x,43,x+(x>180?-21:21),16,K,4)}
   // Canopy with scalloped iron edging, glass braces and lamps.
   b(0,0,360,11,K)
   for(let i=0;i<360;i+=12){
     b(i,2,11,5,'#453052');b(i+1,6,10,1,W)
     b(i,10,8,3,B);b(i+2,13,4,2,A)
   }
   for(const x of [0,360]){
     const d=x===0?1:-1
     for(let j=0;j<44;j++)b(x?360-I((44-j)*2):0,13+j,I((44-j)*2),1,'#262039')
     line(x,54,x+87*d,12,'#ba6662',2)
   }
   tile(129,true,true)
   b(0,131,360,4,'#ad675f')
   for(let i=0;i<360;i+=9)b(i,132,7,2,G)
   for(let i=0;i<9;i++)reflection(i*45+5,137,17,'#e4906440')
   for(const x of [0,326]){luggage(x,118,31,16,'#98434a');luggage(x+6,103,20,15,'#4f8786')}
 }
 function platform(){
   skyline(false)
   // Open water instead of the indoor train elevation.
   b(0,92,360,38,'#21385a')
   for(let i=0;i<244;i++)b(rand(360),92+rand(30),rand(14)+1,1,['#326077','#334971','#495381','#498a9a'][rand(4)])
   for(let i=0;i<25;i++){b(239+rand(16),92+rand(29),rand(13)+2,1,F);b(316+rand(11),93+rand(29),4,1,A)}
   for(let i=0;i<6;i++){
     const x=i*43-15
     b(x,72,44,5,K);b(x,77,6,19,K)
     for(let j=0;j<12;j++){
       const w=I((11-j)**2/9)
       b(x+5,77+j,w,1,K);b(x+43-w,77+j,w,1,K)
     }
     b(x,69,44,1,D);b(x,67,1,6,K);b(x+22,67,1,6,K)
     b(x+2,73,36,1,'#634b73')
   }
   for(const x of [14,99,313]){
     const y=x===99?37:15
     b(x-3,y,7,125-y,K);b(x,y,2,125-y,'#3b5573')
     for(let i=0;i<7;i++)b(x+3,57+8*i,5,1,D)
     b(x+7,57,1,50,K)
     bevel(x-7,y+1,15,33,'#313753','#59859c')
     for(let j=0;j<2;j++){
       const q=y+10+j*13
       disc(x,q,6,K);disc(x,q,4,j?'#306278':'#d35165');disc(x,q,2,j?'#47bfc4':'#ffa371')
       if(!j)halo(x,q,16,'#fe5864')
       b(x-6,q-5,13,2,D)
     }
   }
   cord(13,10,99,33,7,K);cord(99,33,313,8,12,K)
   // A narrow rain shelter at the left, frost on its eaves.
   for(let j=0;j<20;j++)b(0,j,121-I(j*1.75),1,j===18?F:K)
   line(0,4,109,4,'#486381',2);line(24,65,68,18,K,3)
   for(let i=0;i<360;i+=20)b(i,110,2,18,D)
   b(0,110,360,2,K);b(0,109,360,1,'#82aec5');b(0,117,360,1,D)
   tile(126,true)
   for(let i=0;i<360;i+=10)b(i,127,7,2,'#7aa6a9')
   for(const x of [22,64,91,233,258,313,335])reflection(x,131,27,'#72cdda44')
   for(let i=0;i<23;i++){const x=rand(360),y=144+rand(53);oval(x,y,3+rand(6),1,'#84d9e522')}
   for(const x of [5,346]){leaves(x,123,16,true);leaves(x,131,12,true)}
 }

 function control(){
   const iron='#374761',steel='#4d727e',mint='#66cab4'
   b(0,0,360,210,'#23223b')
   for(let x=0;x<360;x+=24){
     bevel(x,0,24,132,'#263048','#45556b')
     for(const i of [4,20])for(const j of [6,38,87,119])b(x+i,j,2,2,'#79939a')
   }
   // Cable trunks and pneumatic bends feed the instrument banks.
   for(const a of [0,1,2]){
     const s=a===1?steel:W,t=a===1?F:A
     for(const x of [9+a*11,322+a*11]){
       b(x,0,11,129,K);b(x+2,0,7,129,s);b(x+3,0,2,129,t)
       for(const y of [21,63,109])bevel(x-1,y,13,7,iron,steel)
     }
     bevel(0,6+a*7,360,7,s,t)
   }
   for(const x of [34,270]){
     bevel(x,22,57,106,iron,steel);bevel(x+3,25,51,100,'#27334a','#39536a')
     for(const y of [49,88]){
       const a=x+28
       disc(a,y,19,K);disc(a,y,17,'#9d6751');disc(a,y,16,G);disc(a,y,15,'#23293d');disc(a,y,13,'#356071')
       for(let j=-5;j<=5;j++)b(a+Math.sin(j*.37)*10,y-Math.cos(j*.37)*10,2,2,j>3?'#ff6b58':F)
       disc(a,y,2,A)
       b(a-8,y+6,16,1,K)
     }
     for(let i=0;i<6;i++)bevel(x+5+8*i,111,7,9,i%3?'#488780':R,i%3?F:G)
   }
   // A single unlabelled waveform, intentionally unrelated to puzzle state.
   bevel(93,18,174,61,iron,'#95a58d')
   bevel(98,22,164,52,'#23434e',steel)
   for(let x=102;x<260;x+=8)b(x,24,1,47,'#315a5f')
   for(let y=26;y<72;y+=8)b(100,y,160,1,'#315a5f')
   b(125,17,110,1,K);b(130,15,100,3,F)
   for(const x of [66,282]){
     cord(x,0,x+40,8,18,K);cord(x-40,0,x+7,6,16,D)
   }
   for(let j=0;j<26;j++)b(94-I(j*.6),78+j,172+2*I(j*.6),1,j%7?'#446477':steel)
   bevel(78,102,205,26,iron,steel)
   for(let i=0;i<13;i++){
     const x=88+i*15,y=82+rand(8)
     b(x,91,5,9,K);line(x+2,98,x+3,y,D,2)
     bevel(x-1,y,9,7,i%3?W:'#467e85',i%3?A:F)
     bevel(x,108,9,14,K,steel);b(x+2,112,5,5,i%2?A:mint)
   }
   for(const x of [7,328]){
     bevel(x,54,26,57,iron,steel)
     for(let j=0;j<3;j++){
       bevel(x+4,59+j*14,18,12,K,steel)
       for(let i=0;i<5;i++)b(x+6+i*3,63+j*14,2,5,i===j+1?G:mint)
     }
     for(let i=0;i<3;i++)b(x+4,102+i*2,17,1,K)
   }
   for(const x of [113,218]){
     b(x,27,29,2,'#4c8e91');b(x+4,31,19,1,'#367571')
     for(let j=0;j<6;j++)b(x+j*5,69,3,1,j===0?Y:mint)
   }
   for(const x of [78,271]){
     cord(x-15,0,x+12,29,12,K);cord(x,0,x+19,19,24,K)
   }
   tile(128,true)
   for(const x of [20,325]){bevel(x-4,131,20,73,'#262b41',iron);for(let j=135;j<202;j+=6)b(x,j,12,2,'#141a2c')}
   for(let j=0;j<32;j++)b(104-j,130+j,150+2*j,1,'#51bfa91a')
   for(const x of [72,250,198])reflection(x,132,12,'#59d7cf26')
 }
 function archive(){
   b(0,0,360,210,'#3c233e')
   for(const x of [0,54,108,198,253,307]){
     arch(x,0,54,127,W);arch(x+3,5,48,118,K)
     for(let j=0;j<17;j++){
       const w=I(Math.sqrt(17**2-j**2))
       b(x+27-w,26-j,w*2,1,j%4?'#59406a':'#9b625c')
     }
     for(let a=-2;a<=2;a++)line(x+26,27,x+26+I(19*Math.sin(a*.6)),27-I(19*Math.cos(a*.6)),B,2)
     shelf(x+5,29,44,6)
     for(const m of [x,x+50]){b(m,17,4,107,B);b(m,17,1,107,A)}
   }
   bevel(147,0,66,100,W,A)
   arch(150,7,60,86,K);arch(153,11,54,80,'#935472');arch(155,14,50,71,'#643d63')
   for(let i=0;i<3;i++){arch(158+i*15,37,13,43,D);arch(160+i*15,40,9,39,i===1?G:'#e07e5d')}
   disc(180,35,20,D);disc(180,35,17,'#bd6551')
   for(let i=0;i<8;i++){
     const x=I(180+10*Math.sin(i*.7854)),y=I(35+10*Math.cos(i*.7854))
     disc(x,y,5,D);disc(x,y,4,i%2?'#ffcb72':'#65b9ae')
   }
   disc(180,35,6,D);disc(180,35,4,Y);halo(180,34,30)
   // Catalog drawers and a rolling ladder.
   for(const x of [87,183]){
     bevel(x,74,97,56,B,A);bevel(x-3,71,103,6,W,A)
     for(let i=0;i<4;i++)for(let j=0;j<4;j++){
       const u=x+3+i*23,v=78+j*12
       bevel(u,v,22,12,rand(2)?'#9f5346':'#85444a','#c37a55')
       b(u+6,v+3,10,5,B);b(u+7,v+3,8,2,'#f0c885');b(u+9,v+7,4,1,K)
     }
   }
   for(const x of [120,215]){for(let i=0;i<3;i++)bevel(x+rand(4),67-i*4,24-i*2,5,i%2?R:'#45797b',G)}
   for(let j=0;j<10;j++){
     const x=301+2*j,y=27+10*j
     b(x,y,22,4,K);b(x,y,22,2,'#c88151')
   }
   for(const x of [300,322]){line(x,21,x+21,124,K,5);line(x+1,21,x+22,124,A,2)}
   for(const x of [15,282]){vine(x,12,9);vine(x+5,18,3)}
   for(let i=0;i<5;i++){
     const x=105+i*34,v=33+rand(16)
     for(let y=v;y<83;y+=9)dot(x+rand(18),y,Y)
   }
   wood(129,false)
   for(let y=129;y<210;y++){
     const x=139-I((y-129)*.45)
     b(x,y,360-2*x,1,'#82354799')
     for(const u of [x+3,360-x-5]){b(u,y,2,1,'#c48052');dot(u+4,y,W)}
   }
   for(const x of [0,351]){vine(x+3,0,14);pot(x+2,128)}
   for(const x of [48,273])reflection(x,133,12,'#ff966622')
 }
 function office(){
   b(0,0,360,130,'#476066')
   for(let x=1;x<360;x+=8){b(x,0,1,120,'#394954');b(x+2,0,1,120,'#577371')}
   for(const y of [0,70,116])bevel(0,y,360,9,B,W)
   for(const x of [10,276]){
     bevel(x,11,73,82,B,A);windowSky(x+5,16,64,68)
     for(let i=0;i<8;i++){b(x+3,17+i*6,67,3,'#2a2746');b(x+3,17+i*6,67,1,'#866060')}
     b(x+11,13,1,33,Y)
     bevel(x-3,84,79,7,W,A)
   }
   // Corkboard, tacked papers and a low green-shaded desk lamp.
   bevel(94,12,170,76,B,A);bevel(98,16,162,68,'#935b49','#c1885b')
   for(let i=0;i<450;i++)dot(99+rand(158),18+rand(58),'#68354677')
   for(const [x,y,w,h] of [[106,25,23,31],[117,43,24,19],[143,22,28,22],[164,45,21,28],[189,24,21,24],[221,28,29,34],[197,58,18,15]]){
     b(x+2,y+2,w,h,'#4c2b4177');b(x,y,w,h,'#efd5a2');b(x+2,y+2,w-4,h-8,'#5b5972')
     for(let i=0;i<w-5;i+=4){const v=rand(5)+3;b(x+2+i,y+h-6-v,3,v,'#38334b')}
     b(x+3,y+4,3,3,G);disc(x+I(w/2),y,2,K);disc(x+I(w/2),y-1,1,R)
   }
   line(115,29,171,51,W);line(171,51,197,32,W);line(197,32,236,49,W)
   bevel(102,0,155,7,D,W)
   for(const x of [8,288]){
     bevel(x,91,64,38,B,A)
     for(let j=0;j<3;j++){
       bevel(x+3,93+11*j,58,11,W,'#b87358')
       b(x+25,97+11*j,15,3,K);b(x+25,96+11*j,15,1,G)
     }
   }
   bevel(85,99,190,29,B,A)
   for(let x=92;x<270;x+=36)bevel(x,106,32,17,'#693b47',W)
   bevel(81,95,198,9,'#9e5751','#db8b5e')
   for(let i=0;i<6;i++)bevel(142+rand(11),92-i*3,40-rand(8),4,'#a58e7e','#ffdd9d')
   b(107,69,4,24,A);bevel(95,90,28,6,W,G)
   oval(109,71,18,9,K);oval(109,71,16,7,'#216665');b(93,71,33,3,'#529678')
   b(91,74,37,2,K);b(94,76,31,2,Y);halo(109,83,28)
   for(let i=0;i<5;i++)bevel(212+rand(7),91-i*4,25,5,i%2?W:'#354456',i%2?A:'#d5bf92')
   // Bakelite telephone, rotary dial and handset.
   bevel(249,85,19,11,K,'#86615c');disc(258,89,5,K);disc(258,89,4,A);disc(258,89,2,D)
   b(249,80,19,3,K);disc(249,83,3,K);disc(268,83,3,K);b(252,80,13,1,'#94615f');cord(265,84,279,88,9,K)
   pot(321,88);luggage(18,71,29,14,'#a86950')
   wood(129,false)
   for(let j=0;j<6;j++){b(31+j*4,129+j*7,46,3,'#ffca7424');b(284-j*5,129+j*7,46,3,'#ffca7424')}
 }
 function opera(){
   skyline(false)
   b(0,0,360,133,'#32193744')
   for(let i=0;i<108;i++)dot(rand(360),rand(90),G)
   disc(180,52,27,'#8c5266');disc(180,52,25,G);disc(180,52,23,D)
   for(let i=0;i<12;i++){
     const a=i*Math.PI/6
     line(180,52,180+I(21*Math.sin(a)),52+I(21*Math.cos(a)),A)
   }
   star(180,52,Y,8);halo(180,52,18)
   for(const d of [0,1]){
     const x=d?302:0
     for(let y=0;y<130;y++){
       const w=I(31+88*(Math.max(0,82-y)/82)**2+Math.max(0,y-78)*.43)
       for(let i=0;i<w;i+=4)b(d?356-i:i,y,4,1,['#6c2445','#ac324c','#d95157','#902341','#521937'][I((i+18*Math.sin(y/44))/4+30)%5])
       b(d?360-w:w,y,3,1,G)
     }
     bevel(x+12,77,32,8,'#d4824c',G)
     for(let j=0;j<95;j++)b(57+d*234+(d?-j:j)-I(j/4),35+j,9+I(j/2),1,'#ffdb7b26')
   }
   for(let x=0;x<360;x++){
     const y=I(9+18*Math.abs(Math.sin(x*Math.PI/120)))
     b(x,0,1,y,'#8e2e4e');b(x,y,1,3,G);b(x,y-5,1,2,'#c2495b')
   }
   for(let i=0;i<10;i++){
     arch(52+i*26,107,22,20,D);arch(54+i*26,109,18,16,'#9b3953')
   }
   wood(128,false);b(0,126,360,2,G)
   for(let i=0;i<19;i++){disc(9+i*19,129,2,Y);halo(9+i*19,129,8)}
 }

 // In the second quick episode the four room keys mean different places.
 function wings(){
   for(let side=0;side<2;side++){
     for(let j=0;j<127;j++){
       const w=I(14+31*(Math.abs(j-75)/75)**2)
       for(let i=0;i<w;i+=3)b(side?357-i:i,j,3,1,['#511d39','#852740','#a83c4d','#702243'][I((i+j/9)/3)%4])
       b(side?359-w:w,j,1,1,G)
     }
   }
   for(let i=0;i<360;i++){
     const h=I(5+12*Math.abs(Math.sin(i*Math.PI/90)))
     b(i,0,1,h,'#90233f');b(i,h-3,1,2,'#ba434f');b(i,h,1,1,G)
   }
 }
 function backstage(){
   b(0,0,360,130,'#42263d')
   wood(129,false)
   if(room==='control'){
     for(let x=23;x<358;x+=80){
       arch(x,9,73,104,K);arch(x+4,14,65,98,A);arch(x+6,17,61,95,'#691f37')
       arch(x+9,21,55,91,'#2a203b')
       for(let j=0;j<5;j++)b(x+14+j*10,47,4,57,'#61425a')
       for(let j=0;j<4;j++)bevel(x+17+j*10,51+rand(6),7,13,j%2?W:'#80624c',G)
       b(x+6,58,62,2,B);b(x+6,71,62,2,B)
       disc(x+36,36,9,'#a8604a');star(x+36,36,Y,5);halo(x+36,36,16)
     }
     bevel(12,91,336,37,B,A)
     for(let i=17;i<340;i+=30)bevel(i,99,25,22,W,'#ac5f50')
     bevel(10,87,340,8,W,G)
   }else if(room==='platform'){
     for(let i=24;i<340;i+=32){bevel(i,0,32,126,'#54324b',B);b(i+4,0,2,127,D)}
     for(let i=0;i<10;i++){
       const x=40+i*19
       b(x,0,1,72,A);disc(x,44,7,K);disc(x,44,4,W);dot(x,44,G)
       // The suspended pair and both rope runs are drawn together.
     }
     for(const x of [201,267]){
       bevel(x,25,61,76,W,A)
       arch(x+8,32,45,61,D);arch(x+11,35,39,56,'#79577b')
       for(let i=0;i<6;i++)for(const j of [4,56])disc(x+j,33+11*i,2,Y)
     }
     for(let i=0;i<8;i++)luggage(17+i*43,112-rand(6),38,21,i%2?'#834753':'#2c5364')
     for(const x of [45,104,304])luggage(x,86,41,20,B)
   }else if(room==='archive'){
     b(0,0,360,129,'#222139')
     for(const x of [35,94,153,212,271]){
       bevel(x,0,49,42,D,W)
       for(let j=0;j<7;j++)b(x+4,12+j*3,41,1,K)
       for(let j=0;j<80;j++)b(x+9-I(j*.4),45+j,31+I(j*.8),1,x%2?'#f4944933':'#489eae33')
       disc(x+24,38,15,K);disc(x+24,38,12,x%2?A:F);disc(x+24,38,8,Y)
       halo(x+24,38,25,x%2?'#ff895e':'#6be4da')
     }
     bevel(35,92,290,36,B,'#7b6578')
     for(let i=0;i<18;i++){b(44+16*i,96,5,26,K);bevel(41+16*i,97+rand(17),11,9,W,G)}
   }else{
     for(let y=29;y<103;y+=26)for(let i=0;i<12;i++){
       const x=i*31
       arch(x,y,30,32,D);arch(x+2,y+2,26,24,'#892342');arch(x+4,y+2,22,6,'#bf444f')
     }
     for(let i=0;i<8;i++){
       const x=i*46+4,y=67+rand(17)
       b(x+16,y+12,3,38,K);bevel(x,y,37,25,D,K)
       for(let j=0;j<2;j++){
         b(x+3+j*16,y+3,15,15,'#ce9e77')
         for(let n=0;n<3;n++)b(x+6+j*16,y+6+n*3,10,1,B)
       }
     }
     for(const x of [45,281]){
       oval(x+9,107,14,18,K);oval(x+9,107,12,16,'#b25238');disc(x+9,90,10,W)
       b(x+7,57,5,56,K);b(x+9,52,1,63,G);b(x+5,50,9,9,D)
       b(x+3,113,13,2,B);b(x+8,124,3,5,K)
     }
   }
   wings()
 }

 c.imageSmoothingEnabled=false
 if(phase==='home')hearth()
 else if(phase==='lobby')lobby()
 else if(phase==='split'){
   if(theatre)backstage()
   else if(room==='platform')platform()
   else if(room==='control')control()
   else if(room==='archive')archive()
   else office()

 }else if(theatre)opera()
 else station()
}
