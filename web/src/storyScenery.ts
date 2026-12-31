import {studio,floorboards,shaft,shelves,desk,type Pen,type Place,K,D,B,R,C,G,Y,T,steel,jade,sin,cos,round,abs,PI,turn,wrap,min,max} from './storyPixel'
import {pendulum} from './sceneKinetics'
import type {SceneOptions} from './sceneMotion'

export function storySet(s:SceneOptions):Place|undefined{
 const chapter=s.storyChapter
 if(s.preview||s.theatre||(chapter!==2&&chapter!==3&&chapter!==4))return
 if(s.phase==='split'){
  const area=s.room
  if(area==='platform'||area==='archive'||area==='control'||area==='office')return {chapter,area,stage:0}
 }else if(s.phase==='station'||s.phase==='reunion'||s.phase==='solved'){
  return {chapter,area:'hall',stage:s.phase==='station'?0:s.phase==='reunion'?1:2}
 }
}

// The far bank and the high viaduct share a vanishing horizon, never a puzzle map.
function skyline(p:Pen,y:number,color:string,lights:string){
 const {random,b}=p
 for(let x=-5;x<360;){
  const w=7+random(16),h=5+random(17)
  b(x,y-h,w,h,color);b(x+2,y-h-3,w-5,3,color)
  if(random(3)===1)b(x+4,y-h-10,2,8,color)
  for(let j=3;j<h-1;j+=5)for(let i=2;i<w-2;i+=4)if(random(5)<2)b(x+i,y-h+j,2,2,lights)
  x+=w
 }
}
function freight(p:Pen,x:number,y:number,w:number=24,letter=false){
 const {panel,b,line}=p
 panel(x,y-13,w,14,'#9b514b',C)
 for(const a of [x+3,x+w-6]){b(a,y-12,3,11,B);b(a,y-10,3,2,G)}
 if(letter){
  b(x+6,y-10,w-12,6,'#ffdd99')
  line(x+6,y-10,x+w/2,y-7,B);line(x+w-7,y-10,x+w/2,y-7,B)
 }
}
function glass(p:Pen,x:number,w:number,y:number){
 const {b,line}=p
 for(let i=x;i<x+w;i+=50){
  b(i,y,4,93,K);b(i+1,y,1,90,'#57868c')
  line(i+7,y+32,i+27,y+12,'#bafffb3a',3);line(i+13,y+33,i+32,y+14,'#e6fffc37')
 }
}
function dial(p:Pen,x:number,y:number,r:number,a:number){
 const {disc,line,dot,b}=p
 disc(x,y,r+3,K);disc(x,y,r+2,C);disc(x,y,r+1,G);disc(x,y,r,D);disc(x,y,r-2,'#285263')
 for(let i=-6;i<=6;i++){
  const u=i*.31
  b(x+(r-5)*sin(u)-1,y-(r-5)*cos(u),2,2,i>4?C:T)
 }
 line(x,y,x+(r-4)*sin(a),y-(r-4)*cos(a),Y)
 disc(x,y,2,K);dot(x,y,G)
}
function bridge(p:Pen,x:number,y:number,w:number,h:number,far=false){
 const {b,line}=p
 const edge=far?'#9f8590':'#ed9967',beam=far?'#545477':'#322940'
 b(x,y,w,5,beam);b(x,y,w,1,edge)
 b(x,y-h,w,3,beam);b(x,y-h,w,1,edge)
 for(let j=x;j<=x+w-18;j+=18){
  b(j,y-h,2,h,beam);line(j,y,j+9,y-h,beam,2);line(j+9,y-h,j+18,y,beam,2)
  line(j+2,y-2,j+9,y-h+2,edge)
 }
 for(let j=x+8;j<x+w-12;j+=54){
  b(j,y+5,8,20,beam);b(j,y+5,2,20,edge)
  line(j+4,y+16,j+17,y+4,beam,3);line(j+4,y+16,j-6,y+4,beam,3)
 }
}
function tower(p:Pen,x:number,y:number){
 const {b,line,panel,glow,dot}=p
 for(let j=0;j<66;j++){
  const w=10+round(j*.12)
  b(x-w,y+j,2*w,1,K);b(x-w+2,y+j,2*w-5,1,'#304359')
  b(x-w+2,y+j,3,1,'#528088');b(x+w-5,y+j,2,1,R)
 }
 for(let j=0;j<3;j++){
  const w=8+j*2,a=y+5+j*19
  line(x-w,a,x+w,a+16,K,3);line(x+w,a,x-w,a+16,K,3)
  line(x-w+1,a,x+w+1,a+16,'#758d90')
  b(x-w-5,a+16,w*2+10,3,K);b(x-w-5,a+16,w*2+10,1,steel)
 }
 panel(x-15,y-17,30,19,jade,T)
 b(x-12,y-13,24,9,G);b(x-12,y-12,24,4,Y)
 for(let j=-13;j<14;j+=6)b(x+j,y-14,2,11,K)
 panel(x-20,y-3,40,6,steel,'#94acab')
 for(let i=-18;i<20;i+=6)dot(x+i,y,G)
 for(let i=0;i<12;i++){
  const w=2+i*1.45
  b(x-w,y-28+i,w*2,1,K);b(x-w+1,y-28+i,w*.72,1,'#446471')
 }
 b(x-19,y-17,38,2,C);b(x-1,y-36,2,10,K);dot(x,y-36,Y)
 glow(x,y-8,18)
}
function harbour(p:Pen,s:Place){
 const {b,dot,line,oval,bands,random,glow,rail,panel,frame,lamp}=p
 const quay=s.area==='platform',hall=s.area==='hall',control=s.area==='control'
 bands(0,99,['#25294c','#343d65','#435879','#537799','#6b9cae','#89b5bb','#b9cfc1','#edcb9b','#ffb289'])
 for(let j=0;j<55;j++)dot(random(360),random(48),'#ffe8bf80')
 const mx=hall?257:quay?207:156
 oval(mx,39,15,15,'#ffedbc');glow(mx,39,28)
 for(let j=0;j<29;j++){
  const x=random(360),y=23+random(40)
  b(x,y,random(60)+6,random(3)+1,'#c6f7ed42')
 }
 skyline(p,87,'#6c8099','#ffc086');skyline(p,98,'#415575','#ffbc78')
 b(0,91,360,8,'#ffd9ae48')
 bands(98,28,['#75adb0','#528995','#3e7080','#3a566e','#293e58'])
 for(let i=0;i<215;i++)b(random(360),98+random(26),2+random(10),1,i%2?'#efddaa39':'#242c473f')
 if(hall){
  // The bascule leaves align on regroup. The far truss stays fixed.
  bridge(p,88,74,272,12,true)
  for(const x of [0,248])bridge(p,x,88,112,24)
  for(const d of [-1,1]){
   const x=180+68*d,rise=s.stage?0:36,reach=round(sqrtSafe(68**2-rise**2))
   for(let j=0;j<=reach;j++){
    const y=88-rise*j/reach
    b(x-j*d,y,1,6,K);dot(x-j*d,y,C)
    if(j%9===0)b(x-j*d,y-5,1,5,K)
    dot(x-j*d,y-5,R)
   }
   panel(x-6,83,13,21,steel,'#749394')
   line(x+6*d,88,x+19*d,55,K,2)
   line(x+19*d,55,x-reach*.6*d,86-rise*.6,K)
  }
  tower(p,63,40)
  for(const sag of [28,34])for(let i=0;i<=224;i++){
   const q=i/224
   dot(81+i,19+6*q+sag*4*q*(1-q),'#384157')
  }
  for(let i=0;i<12;i++){
   const q=i/12
   b(81+224*q,19+6*q+28*4*q*(1-q),1,5*4*q*(1-q)+1,'#384157')
  }
  line(81,22,94,57,K);line(94,57,104,82,K)
  b(302,24,6,71,K);b(303,25,2,65,steel)
  for(let j=0;j<8;j++)line(304+j*7,25+j,311+j*7,26+j,K,2)
  b(292,24,32,3,K);line(305,38,317,26,K,2)
  for(const x of [14,341]){b(x,83,5,40,K);lamp(x+2,83)}
  for(const x of [0,332])freight(p,x,124,27)
  rail(0,112,103,12,'#7ca6a5');rail(255,112,105,12,'#7ca6a5')
  if(s.stage)for(let i=0;i<14;i++){b(116+i*10,82,2,2,Y);glow(117+i*10,83,4)}
  if(s.stage===2){
   for(const x of [112,248]){panel(x-8,108,17,16,B,G);lamp(x,106)}
   b(0,85,360,6,K);b(0,85,360,1,'#fbc590')
   for(let x=0;x<360;x+=13)b(x,87,9,2,R)
  }
 }else if(quay){
  bridge(p,-4,91,364,12,true);tower(p,260,54)
  for(let j=0;j<360;j++){
   const y=14+round(j*.075)
   b(j,0,1,y,K);b(j,y,1,3,steel);b(j,y+3,1,1,C)
   if(j%8<2)b(j,0,1,y,'#2f3952')
  }
  for(const x of [26,97,310]){
   const y=17+x*.075
   panel(x,y,11,124-y,steel,T);line(x-2,y+31,x+36,y,K,5);line(x,y+31,x+36,y,C)
   panel(x-6,112,23,12,steel,'#689eaa')
  }
  rail(0,108,360,16,'#6fa2a3')
  for(const x of [4,24,314,337])freight(p,x,124,21)
 }else if(control){
  bridge(p,45,86,275,20);tower(p,264,47)
  glass(p,31,310,10)
  b(0,0,360,13,K);b(0,9,360,2,C)
  frame(20,10,320,98,jade,'#8baba9')
  for(const x of [0,307]){
   panel(x,0,53,124,steel,T);panel(x+4,4,45,116,'#24334b','#528989')
   for(let i=0;i<5;i++){
    const u=x+8+i*8
    panel(u,70,6,42,B,i%2?G:T)
    b(u+2,75+i*3,2,29-i*3,i%2?G:T)
    for(let j=0;j<10;j++)dot(u+3,73+j*3,steel)
   }
   for(const j of [8,62,114]){b(x+7,j,39,2,steel);for(const d of [7,44])dot(x+d,j,T)}
  }
  panel(48,92,264,32,steel,T);panel(58,97,244,23,'#2c3550','#466777')
  for(let i=0;i<15;i++){const x=63+16*i;b(x,101,7,15,K);b(x+2,105-i%4,3,8,C);b(x+1,102-i%4,5,4,G)}
  panel(92,68,78,31,jade,steel)
  b(125,82,82,10,K);for(let i=0;i<9;i++)b(129+i*9,85,5,4,i%3?T:G)
 }else if(s.area==='archive'){
  // A circular hull window set between rolled chart racks.
  for(const x of [0,238]){
   panel(x,0,122,125,'#333850',steel)
   for(let i=0;i<4;i++)for(let j=0;j<3;j++){
    const X=x+12+25*i,H=8+33*j
    panel(X-6,H,23,30,B,C)
    for(let k=0;k<4;k++){
     const a=X+9*(k%2),v=H+9+11*Math.floor(k/2)
     p.disc(a,v,5,K);p.disc(a,v,4,k%3?G:'#9eafa0');p.disc(a,v,2,'#644255');dot(a,v,D)
    }
   }
  }
  b(110,0,140,124,K);p.disc(180,61,61,C);p.disc(180,61,58,G);p.disc(180,61,55,D);p.disc(180,61,51,'#69a2aa')
  p.disc(202,40,11,Y);bridge(p,135,83,90,14);tower(p,163,54)
  for(let n=0;n<16;n++)p.disc(180+57*cos(n*PI/8),61+57*sin(n*PI/8),2,K)
  for(let j=95;j<118;j++)b(180-round(sqrtSafe(51*51-(j-61)**2)),j,2*round(sqrtSafe(51*51-(j-61)**2)),1,'#2c4758')
  desk(p,0,99,360,26)
  for(const x of [41,320]){
   panel(x-25,38,51,62,'#263647','#9c7154')
   for(const i of [-1,1])panel(x+i*17-3,38,7,62,'#955549',C)
  }
 }else{
  tower(p,122,46);bridge(p,0,94,244,13)
  b(0,0,360,14,B);b(0,10,360,2,C)
  glass(p,8,190,14);frame(2,8,208,94,B,G)
  // The keeper's barometer is fixed to the end wall of a weather cabin.
  // A folded chart rests on the sloping chart desk under the wide window.
  panel(207,0,153,123,'#284253',steel)
  for(let x=212;x<358;x+=9){b(x,2,1,115,K);b(x+1,2,1,115,'#365764')}
  for(const y of [5,74,105])panel(210,y,150,6,jade,T)
  for(const x of [215,310]){
   panel(x,12,19,59,B,C);b(x+4,16,11,47,K)
   for(let i=0;i<10;i++)b(x+6,18+i*4,7,i%3?1:2,'#809d92')
  }
  panel(0,88,360,37,'#274258',steel)
  for(let x=4;x<360;x+=45)panel(x,95,41,26,'#213043','#487080')
  panel(0,86,360,9,B,C)
  for(const x of [3,30,272,301,324])freight(p,x,86,24)
  for(let j=0;j<18;j++){
   b(59-j*.6,71+j,117+j,1,j%6===0?'#cb885d':'#dfaf76')
   for(const x of [78,103,128,153])dot(x-j*.3,71+j,B)
  }
  for(const x of [54,178])panel(x,69,7,24,G,Y)
  b(213,79,40,7,K)
  for(const x of [215,231]){line(x,78,x+3,65,steel,6);p.disc(x+5,66,5,K);p.disc(x+5,66,3,T)}
  for(const x of [54,156]){b(x,14,1,22,K);lamp(x,36)}
 }
}
const sqrtSafe=(n:number)=>Math.sqrt(max(0,n))

// A masonry mail hall. Nested ribs, recessed clerestories and catwalks step
// back to a stained glass oculus. The counter runs behind the walking strip.
function vault(p:Pen,cx:number,r:number,base:number,shine:boolean){
 const {arch,arc,line,b,disc,glow}=p
 arch(cx,base,r,base-1,123,'#381f3a')
 for(const [inset,col] of [[3,'#794153'],[6,C],[8,D],[12,'#ab5c59'],[15,B],[17,K]] as const){
  arc(cx,base,r-inset,base-inset,col,3)
 }
 arch(cx,base,r-20,base-21,122,shine?'#d98562':'#89516b')
 for(let a=-5;a<=5;a++){
  const u=.245*a,x=cx+round((r-23)*sin(u)),y=base-round((base-24)*cos(u))
  line(cx,base,x,y,D,3);b(x,base,3,110-base,D)
 }
 b(cx-r+19,base,r*2-38,4,K);b(cx-r+20,base,r*2-40,1,C)
 const cy=base-17,rr=min(26,round(r*.26))
 for(let i=0;i<3;i++)disc(cx,cy,rr+4-i*2,[K,C,B][i])
 for(let i=0;i<12;i++){
  const a=i*PI/6
  const x=cx+(rr-4)*cos(a),y=cy+(rr-4)*sin(a)
  disc(x,y,3,i%3?G:T)
 }
 disc(cx,cy,rr-8,D);disc(cx,cy,rr-10,shine?Y:G)
 // Leaded seams form an envelope in the window.
 b(cx-11,cy-6,23,14,B);b(cx-10,cy-5,21,12,Y)
 for(const d of [-1,1]){
  line(cx,cy+2,cx+d*10,cy-5,B,2);line(cx+d*4,cy,cx+d*10,cy+6,C)
 }
 glow(cx,cy,rr+10)
}
function archBay(p:Pen,x:number,y:number,r:number){
 const {b,arch,arc,glow}=p
 arch(x,y,r+5,r+5,123,K);arc(x,y,r+4,r+4,C,2)
 arch(x,y,r,r,120,'#8a4550')
 arch(x,y,r-3,r-3,115,'#f6975d')
 for(let i=-1;i<=1;i++){
  b(x+i*8-2,y-5,5,35,'#ffde90');b(x+i*8-4,y-7,2,44,B)
 }
 b(x-r,y+5,2*r,3,B);glow(x,y+6,19)
}
function pipe(p:Pen,x:number,h:number,w:number){
 const {b,panel}=p
 b(x,0,w,h,K);b(x+2,0,w-4,h,R);b(x+3,0,2,h,G);b(x+6,0,2,h,C)
 for(let y=9;y<h;y+=27)panel(x-2,y,w+4,6,B,C)
}
function postal(p:Pen,s:Place){
 const {b,line,panel,rail,frame,glow,random,arch,arc}=p
 b(0,0,360,130,'#552945')
 for(let y=0;y<122;y+=7)for(let x=-(y%2)*9;x<360;x+=18)b(x,y,17,6,['#613244','#70394a','#5a3049'][random(3)])
 if(s.area==='hall'){
  const open=s.stage>0
  vault(p,180,110,65,open)
  for(const x of [38,322])archBay(p,x,39,28)
  for(const x of [0,269]){
   shelves(p,x,39,91,68,true)
   rail(x,55,91,14,G)
   panel(x,69,91,7,R,C)
  }
  for(let x=104;x<293;x+=38){
   if(open||x===180)archBay(p,x,97,14)
   else{arch(x,92,17,17,121,K);shelves(p,x-16,89,34,27,true)}
  }
  for(const x of [82,269]){
   panel(x,0,10,124,'#793846',C);b(x+4,0,2,117,B)
   for(const y of [6,53,72,115])panel(x-4,y,18,8,R,G)
  }
  for(const side of [-1,1]){
   const a=180+side*100
   line(a,62,a-side*62,122,K,9);line(a,62,a-side*62,122,C,2)
   line(a+side*12,64,a-side*47,123,K,4)
   line(a+side*12,64,a-side*47,123,G)
  }
  if(s.stage===2){
   for(const x of [3,333]){
    panel(x,8,24,79,'#34676a',T);b(x+4,13,16,62,'#244457')
    for(let i=0;i<3;i++){b(x+5,72-i*3,14,1,G);p.arc(x+12,40-i*4,7,8,'#609482')}
    for(let j=0;j<7;j++)b(x+3+j*3,85,1,6+j%2*3,G)
   }
  }
  shaft(p,157,40,-63,25,84,'#ffdd8130');shaft(p,186,44,44,16,80,'#ffe5ad26')
 }else if(s.area==='control'){
  for(let i=0;i<12;i++)pipe(p,4+30*i,121,10+(i%2)*6)
  for(const y of [10,56,94])panel(0,y,360,11,R,G)
  for(const x of [5,54,280,318]){
   panel(x,13,38,97,'#59404b',C)
   for(let j=0;j<6;j++)b(x+5,22+13*j,28,6,K)
   for(let j=0;j<6;j++)b(x+6,23+13*j,random(24)+3,3,j%3?T:G)
  }
  panel(98,6,166,106,B,G);arch(181,60,73,48,104,K);arc(181,60,64,41,C,3)
  for(const y of [37,65,78])panel(124,y,118,9,'#414954','#896352')
  panel(187,41,59,28,'#26354c',steel)
  for(const x of [212,224,236])b(x,70,4,25,'#a0514c')
  for(const x of [107,247]){pipe(p,x,99,11);p.lamp(x+6,33)}
  panel(62,94,228,31,'#543654',C);rail(60,97,230,25,C)
 }else if(s.area==='platform'){
  p.bands(0,100,['#403059','#68446b','#a75f70','#dc7764','#fda365'])
  skyline(p,83,'#51354a',G)
  for(const x of [13,122,231]){
   arc(x+43,54,55,50,K,7);frame(x-14,45,115,77,B,C)
  }
  for(let i=0;i<9;i++){
   const x=i*44-12
   panel(x,71,45,47,'#863b46',C)
   b(x+6,76,33,24,K);b(x+7,77,31,21,G)
   for(let k=0;k<3;k++){b(x+8+11*k,78,7,15,'#ffdb8c');b(x+16+11*k,76,2,23,B)}
   b(x+2,104,43,3,G)
  }
  panel(0,65,360,7,D,R)
  panel(0,0,360,12,B,C);rail(0,113,360,10,C)
  for(const x of [0,315])shelves(p,x,50,45,68,true)
 }else if(s.area==='archive'){
  for(const x of [0,67,202,275])shelves(p,x,0,84,117)
  for(const x of [3,71,280,347]){panel(x,0,10,122,B,C);panel(x-3,46,16,7,R,G)}
  arch(179,49,71,55,125,K);arc(179,49,66,48,R,4)
  arch(179,56,55,47,121,'#ad5a52')
  for(let i=0;i<6;i++)b(132+17*i,37,9,76,G)
  for(let i=0;i<2;i++){
   const x=i?235:0
   rail(x,37,125,16,C);panel(x,53,125,10,R,G)
  }
  // A spiral stair winds around the central column.
  b(175,0,9,120,D);b(176,0,2,118,G)
  for(let i=0;i<22;i++){
   const x=180+49*sin(i*.34),y=10+i*5
   line(180,y,x,y,B,5);line(180,y,x,y,C)
   b(x,y-14,2,16,K);line(x,y-14,180+49*sin(i*.34+.34),y-9,G,2)
  }
  desk(p,0,95,360,30)
  panel(237,0,39,97,'#403047',C)
  for(const x of [242,270])b(x,5,2,89,'#8e695d')
 }else{
  vault(p,108,93,60,false)
  for(const x of [194,269])shelves(p,x,0,90,117,true)
  frame(185,0,171,119,B,G)
  desk(p,0,80,360,45)
  // A low iron mail chute carries the fluttering envelopes into the sorter.
  panel(206,13,45,15,B,G);panel(210,16,37,8,K,C)
  panel(281,69,72,17,R,G);b(286,74,62,5,K)
  for(const x of [5,30,181,204,306])freight(p,x,81,25,true)
  for(const x of [40,287]){
   b(x,52,3,28,K);panel(x-9,76,21,5,B,C)
   p.oval(x,51,17,8,K);p.oval(x,51,15,6,jade);b(x-14,51,29,3,T);b(x-15,55,31,2,G);glow(x,57,22)
  }
  shaft(p,57,22,27,13,61,'#ffdd923b')
 }
 if(s.area==='hall'||s.area==='platform'||s.area==='control'){
  panel(0,108,360,15,D,C)
  for(let x=0;x<360;x+=9){b(x,113,6,6,B);b(x+1,113,4,2,'#bd6c52')}
  b(0,120,360,4,K);b(0,120,360,1,G)
 }
}

function fern(p:Pen,x:number,y:number,scale:number,shade=false){
 const {line,b,random}=p
 for(let i=0;i<11;i++){
  const a=i*.53,h=scale*(.55+random(60)*.01),w=scale*.67*sin(a)
  const col=shade?'#153441':i%3===0?'#274356':'#266060'
  for(let j=0;j<=h;j++){
   const q=j/h,l=x+w*q,v=y-h*(q-.36*q*q)
   const len=(1.5+4*sin(q*PI))*(.8+scale/65)
   line(l,v,l+(w>0?-1:1)*len,v-len*.4,col,2)
   if(j%2===0)line(l,v,l+len*(w>0?1:-1),v+3,i%2?'#356e67':col)
   b(l,v,1,1,shade?'#2a525a':i%4?'#64a176':'#c6bf70')
  }
 }
}
function grove(p:Pen,x:number,y:number,r:number){
 const {oval,random,b}=p
 for(let i=0;i<29;i++){
  const X=x+random(2*r)-r,z=y+random(r)-r*.6,w=4+random(7)
  oval(X,z,w,round(w*.7),'#193846')
  oval(X-1,z-3,w-1,round(w*.54),['#225d58','#316c61','#346559'][random(3)])
  for(let j=0;j<8;j++)b(X-w+random(2*w),z-5+random(4),2,1,j%4?'#4e8d64':'#95b86a')
 }
}
function dome(p:Pen,x:number,y:number,rx:number,ry:number){
 const {arc,line,b}=p
 for(let j=-4;j<=4;j++){
  const dx=round(rx*sqrtSafe(1-(j/5)**2))
  if(j!==0)arc(x,y,round(rx*abs(j)/5),ry,'#405465',2)
  if(j<0)line(x-dx,y+ry*j/5,x+dx,y+ry*j/5,'#605263')
 }
 arc(x,y,rx,ry,K,6);arc(x,y,rx-2,ry-2,'#679489',2);arc(x,y,rx-6,ry-6,G)
 b(x-rx,y,rx*2,4,K);b(x-rx,y,rx*2,1,'#ebb276')
}
function conservatory(p:Pen,s:Place){
 const {b,dot,line,oval,disc,glow,panel,bands,frame,random,rail}=p
 const hall=s.area==='hall',quay=s.area==='platform'
 const sunX=hall?119:quay?235:183,sunY=hall?[57,49,39][s.stage]:48
 b(0,0,360,128,'#4d4662')
 bands(0,97,['#54699a','#8583ac','#bc8bad','#e49798','#ffac8b','#ffc68d','#ffde98','#ffebad'])
 for(let j=0;j<25;j++){
  const x=random(360),y=13+random(49),r=10+random(32)
  oval(x,y,r,2,'#ffe1b370');b(x-r-5,y+1,r*2,1,'#ffdeaf')
 }
 disc(sunX,sunY,20,'#ffcf8a');disc(sunX,sunY,17,'#fff4b9');glow(sunX,sunY,34,'#ffdc81')
 for(let j=0;j<3;j++)for(let x=0;x<360;x++){
  const y=round(71+j*9+sin(x*.054+j*1.7)*5+cos(x*.13+j)*2+sin(x*.022)*6)
  b(x,y,1,108-y,['#cc8289','#935b79','#555073'][j])
 }
 skyline(p,103,'#575273','#e49a70')
 // Underside of the high line and two receding branches.
 for(let i=0;i<9;i++){
  const x=i*47-4
  p.arc(x,115,24,22,D,6);b(x-24,104,6,21,D)
 }
 b(0,87,360,7,D);b(0,87,360,2,C)
 for(let x=0;x<360;x++){
  const d=abs(x-183)/180
  for(const j of [0,4]){
   const y=96+round(17*d*d)+j
   b(x,y,1,6,K);dot(x,y,'#d59176')
  }
 }
 if(hall){
  dome(p,181,69,149,75)
  for(const X of [26,319]){panel(X,47,14,77,jade,T);panel(X-4,65,22,7,steel,G);panel(X-3,111,20,13,jade,G)}
  for(const X of [75,286]){
   b(X,21,4,100,K);b(X,24,1,85,'#ab9074')
   b(X-2,69,8,9,jade);line(X,82,X+(X<180?21:-21),69,K,2)
  }
  if(s.stage){
   // Retracted roof shades admit the next band of morning light.
   for(let j=0;j<4;j++){
    const d=27+j*7
    line(34,d,78,d-27,'#27716a',3);line(279,d-27,322,d,'#27716a',3)
   }
  }
  if(s.stage===2){
   for(const X of [15,262]){
    panel(X,95,80,28,'#30555a',T);grove(p,X+41,93,28)
    for(let k=0;k<24;k++){
     const x=X+9+random(62),y=78+random(19)
     disc(x,y,2,k%2?'#f28378':'#ffbb8e');dot(x,y,Y)
    }
   }
  }
  for(let i=0;i<6;i++){
   const x=84+i*34
   line(x,65,x+19,44,'#ffead055',2);line(x+6,65,x+19,51,'#ffdeb052')
  }
 }else if(quay){
  // A pitched glass canopy recedes towards the far train.
  for(let j=0;j<7;j++){
   const x=j*65-19
   line(x,0,x+51,43,D,4);line(x,0,x+51,43,'#b68475')
  }
  for(let j=0;j<3;j++)b(0,8+j*16,360,2,'#343650')
  b(0,44,360,7,K);b(0,45,360,2,'#68857d')
  for(const x of [15,112,298]){
   panel(x,45,9,79,jade,T)
   line(x,76,x+33,46,K,4);line(x,76,x-35,46,K,4)
  }
 }else if(s.area==='control'){
  dome(p,175,58,118,69)
  glass(p,63,230,5)
  for(const x of [0,290]){
   panel(x,0,70,124,jade,T);panel(x+4,0,62,82,'#1d3848',steel)
   for(let i=0;i<3;i++){pipe(p,x+8+20*i,65,8);b(x+8+20*i,68,7,4,G)}
   for(let y=86;y<113;y+=9)panel(x+4,y,61,8,'#3c4754',C)
  }
  panel(63,88,236,36,jade,T)
  for(let i=0;i<10;i++){
   const x=74+i*23
   panel(x,94,15,24,'#2f3550',steel);line(x+7,108,x+(i%2?1:13),83,K,3)
   panel(x+(i%2?-4:8),80,13,8,R,G)
  }
 }else if(s.area==='archive'){
  dome(p,180,58,90,62)
  for(const x of [0,257]){
   shelves(p,x,0,103,122)
   for(let i=0;i<2;i++){
    const X=x+5+47*i
    panel(X,21,44,55,'#f2c788',G,B)
    line(X+19,68,X+22,30,B,2)
    for(let j=0;j<5;j++){
     oval(X+14,33+j*7,6,3,j%2?jade:'#668458');oval(X+29,36+j*7,6,3,j%2?'#96a063':jade)
     line(X+12,33+j*7,X+31,36+j*7,'#b79461')
    }
   }
  }
  frame(99,0,162,117,steel,T)
  desk(p,0,94,360,31)
  for(const x of [121,187,228]){fern(p,x,99,29);panel(x-9,89,18,12,B,C)}
 }else{
  b(0,0,360,12,K);b(0,10,360,2,C)
  for(const x of [0,232]){
   // Pale fluted wall, recessed ceramic planters and a tea counter.
   panel(x,0,128,124,'#305358','#6fae95')
   for(let j=3;j<128;j+=9){b(x+j,3,2,111,'#203c4d');b(x+j+2,3,1,111,'#5e8e7e')}
   for(const j of [14,68])panel(x,j,128,7,jade,C)
   for(const j of [37,91]){
    fern(p,x+j,56,30+j%7);panel(x+j-9,52,19,16,R,C)
    panel(x+j-11,52,23,6,'#b4574c',G)
   }
   grove(p,x+65,7,38)
  }
  glass(p,132,110,10)
  frame(122,7,117,95,B,G)
  for(let y=15;y<45;y+=8){b(126,y,109,4,B);b(126,y,109,1,C)}
  b(0,84,360,42,'#304054')
  for(let x=0;x<360;x+=40){
   panel(x,90,40,35,'#673747','#c47854')
   panel(x+5,95,30,20,'#423250','#8d4547')
   b(x+15,99,10,3,K);b(x+16,98,8,1,G)
  }
  panel(0,82,360,11,B,G);b(1,87,358,2,R)
  for(const x of [82,244]){
   panel(x,72,19,12,G,Y);p.oval(x+9,74,8,2,B);p.arc(x+19,79,5,5,G,2)
  }
  p.oval(172,76,14,9,'#39777b');p.oval(172,69,9,3,T);p.disc(172,65,2,C)
  line(158,77,149,69,jade,4);b(148,68,5,2,T)
  for(const x of [60,285]){panel(x,74,17,9,jade,T);b(x+5,72,7,2,C)}
 }
 if(hall||quay){
  rail(0,107,360,18,'#678478')
  for(const x of [4,335]){b(x,54,12,69,K);grove(p,x+10,56,23);grove(p,x+5,28,30)}
  for(const x of [12,55,297,335])fern(p,x,124,31+random(11))
  if(quay){grove(p,68,22,33);grove(p,186,13,37)}
  else{grove(p,57,10,38);grove(p,296,16,43)}
 }else{
  for(const x of [5,349]){grove(p,x,25,20);fern(p,x,122,46)}
 }
 shaft(p,sunX-3,sunY-4,65,9,125-sunY,'#ffdf9550')
 shaft(p,sunX+15,sunY,64,3,119-sunY,'#ffed9e36')
}
export function paintStorySet(c:CanvasRenderingContext2D,s:Place){
 c.save();c.imageSmoothingEnabled=false
 const p=studio(c)
 if(s.chapter===2)harbour(p,s)
 else if(s.chapter===3)postal(p,s)
 else conservatory(p,s)
 floorboards(p,s)
 const {b,random,line}=p
 if(s.chapter===4){
  for(let y=130;y<204;y++){
   const d=y-130
   for(let j=0;j<3;j++)b(30+d*1.6+j*105,y,73,1,'#ffc38318')
   if(d<45)b(0,y,360,1,'#fbb8680c')
  }
  for(const x of [0,72,277,351])line(x,130,x+93,202,'#251b3c3b',4)
 }else if(s.chapter===3){
  for(let j=0;j<3;j++)for(let y=130;y<190;y++){
   const v=y-130,x=155+j*24-v*.46
   b(x,y,13+v*.12,1,'#ff924017');if(v%12<2)b(x+1,y,11,1,'#ffb05616')
  }
  for(const x of [12,337]){
   b(x,130,10,74,K);b(x+1,130,1,74,C)
   for(let y=131;y<204;y+=5)b(x+3,y,6,2,B)
  }
 }else{
  for(const x of [37,111,250,320])for(let j=0;j<48;j++){
   const u=sin(j*.4+x)*4
   b(x-j*.4+u,131+j,14+j*.18,1,j%4?'#69cbe610':'#ace3d127')
  }
 }
 // Pools of reflected light fade before the foreground lip.
 for(const x of (s.chapter===2?[61,275]:s.chapter===3?[96,271]:[100,223])){
  const glow=s.chapter===4?'#fff49b':s.chapter===2?'#8de6de':'#ffa069'
  for(let j=0;j<20;j++){
   const y=133+random(39),w=3+random(14)
   b(x-w*.5-9+random(18),y,w,1,glow+(j%3?'20':'39'))
  }
 }
 for(let j=0;j<120;j++){
  const x=random(356),y=130+random(73)
  b(x,y,2+random(4),1,j%3?'#27193552':'#e1977035')
 }
 c.restore()
}

export function moveStorySet(c:CanvasRenderingContext2D,s:Place,t:number){
 c.save()
 const p=studio(c)
 if(s.chapter===2)tide(p,s,t)
 else if(s.chapter===3)sorting(p,s,t)
 else sunrise(p,s,t)
 c.restore()
}

function lantern(p:Pen,x:number,y:number,length:number,t:number,cool=false){
 const {line,b,lamp,panel}=p
 const tip=pendulum(x,y,length,t,true)
 panel(x-4,y-2,9,5,B,G)
 line(x,y,tip.x,tip.y,K,2);line(x,y,tip.x,tip.y,C)
 lamp(tip.x,tip.y,cool)
 const color=cool?'#6fefd5':'#ffaf5a'
 for(let j=0;j<17;j++){
  const u=sin(t+j*.37+x),a=tip.x+(tip.x-x)*.92
  b(a-10+u*2,130+j,19,1,color+'10')
  if(j%4===0)b(a+u*6-4,130+j,8-j/4,1,color+'53')
 }
}
function ripple(p:Pen,x:number,y:number,t:number,w:number,h:number,col:string){
 for(let j=0;j<h;j++){
  const a=t*2+j*.71+x*.06,b=t*3-j*1.31
  const len=w*(.64+.24*cos(b)+.12*sin(a))
  p.b(x-len*.5+sin(a)*3,y+j,len,1,col+(cos(a)>.33?'9b':sin(b)>.1?'53':'25'))
 }
}
function flock(p:Pen,t:number,x:number,y:number,span:number){
 for(let j=0;j<4;j++){
  const phase=wrap(t/turn+.037*j),z=sin(phase*PI)
  const X=x+span*phase,Y=y+5*sin(t+j*.45)-3*j
  const wing=2.7*sin(4*t-.7*j)-1
  for(const d of [-1,1])p.line(X,Y,X+3*d*z,Y+wing*z,phase<.09||phase>.91?'#4439545c':'#443954')
 }
}
function tide(p:Pen,s:Place,t:number){
 const {b,line,oval,glow,cut,panel}=p
 if(s.area==='hall'||s.area==='platform'){
  const hall=s.area==='hall'
  // Low banks of vapour drift over the far bank at different speeds.
  for(let i=0;i<9;i++){
   const x=wrap(i/9+t/turn)*450-45,y=76+7*sin(t+i*11)
   oval(x,y,35,3,'#e7f6e627');oval(x+10,y-3,22,2,'#e6ffec20')
  }
  if(hall){
   flock(p,t,105,29,136)
   // Sweep from the lighthouse shutter, pivoting at the lens.
   for(let x=0;x<73;x++){
    const r=1+x*.115,a=.22*sin(t)+.025
    b(77+x,32+a*x-r,1,2*r,'#ffda7a34')
   }
   for(const [x,c] of [[63,G],[180,T],[258,Y],[306,'#879cb4']] as const)ripple(p,x,105,t,21,7,c)
   ripple(p,169,112,t,31,12,'#c6e4cd')
   for(let i=0;i<20;i++){
    const x=128+wrap(i*.37+t/turn)*99
    b(x,103+i%17,3+2*sin(t+i),1,'#bbe2d794')
   }
   lantern(p,318,25,28,t)
   if(s.stage===2)tram(p,554*wrap(t/turn+.28)-184,85,1.52)
  }else{
   for(const x of [48,163,202,288])ripple(p,x,98,t,15,10,'#9cfff5')
   // Restrict wake and hull to the open bay between the canopy posts.
   cut(109,77,124,31,()=>{
    const x=83+184*wrap(t/turn),y=97+sin(2*t)
    for(let j=0;j<6;j++)b(x-24+j,y+5+j%2,8+j+3*sin(t+j),1,'#e3efe6b0')
    b(x-13,y-3,26,6,K);b(x-9,y-10,15,7,D)
    b(x-8,y-9,12,4,G);b(x-3,y-9,2,4,B);b(x-12,y-11,19,2,R)
    b(x-5,y-17,3,6,K);b(x-16,y,31,1,C)
    ripple(p,x,100,t,21,7,G)
   })
   for(const x of [63,188,285])lantern(p,x,20+x*.075,24,t)
  }
 }else if(s.area==='control'){
  for(const x of [26,333]){
   dial(p,x,38,16,.82*sin(t+x*.04)+.15*cos(t*3))
   glow(x,39,18,'#65bfd4')
  }
  p.wheel(117,78,18,.65*sin(t))
  line(117+13*cos(.65*sin(t)),78+13*sin(.65*sin(t)),161,80+4*sin(t),G,2)
  lantern(p,202,10,25,t,true)
 }else if(s.area==='archive'){
  // Suspended brass chart dividers and two counter-rotating capstans.
  for(const x of [41,320]){
   p.wheel(x,67,21,.6*(x===41?1:-1)*sin(t))
   lantern(p,x,3,24,t)
  }
  for(let i=0;i<13;i++)b(154+i*4,91+2*sin(t+i*.5),4,1,'#b2f6df91')
 }else{
  dial(p,268,40,29,.9*sin(t-.4));glow(268,40,32,'#61efd3')
  for(let j=0;j<9;j++){
   const q=wrap(t/turn+.11*j)
   b(18+19*j,16+65*q,1,4+q*5,'#b6eff088')
  }
  lantern(p,189,12,34,t)
 }
}
function mailbag(p:Pen,x:number,y:number,h:number,t:number,blue=false){
 // The bag lags the suspension. The bridle remains a fixed length.
 const {b,line,oval}=p
 const a=.104*sin(t-x*.003-.45)+.032*sin(t*2-.8)
 const X=round(x+sin(a)*h),Y=round(y+cos(a)*h)
 line(x,y,X,Y,K,2);line(x,y,X,Y,G)
 line(X,Y,X-7,Y+7,K,2);line(X,Y,X+7,Y+7,K,2)
 const f=blue?'#39777a':'#bc6052',edge=blue?T:G
 oval(X,Y+15,12,12,K);oval(X,Y+15,10,11,f);b(X-9,Y+11,2,9,edge)
 b(X-7,Y+5,15,4,B);b(X-6,Y+5,13,2,edge)
 b(X-6,Y+13,13,8,'#5d3743');b(X-5,Y+13,11,7,'#ffe3a3')
 for(const d of [-1,1])line(X,Y+16,X+d*5,Y+13,B)
 b(X+6,Y+20,2,3,B);b(X-3,Y+23,8,1,B)
}
function letter(p:Pen,x:number,y:number,u:number){
 const {line,b}=p
 const h=3+round(2*cos(u)),slope=round(2*sin(u))
 for(let j=-6;j<=6;j++){
  const top=y+slope*j/6
  b(x+j,top,1,h+2,'#81414b');b(x+j,top,1,h+1,'#ffebab')
 }
 for(const d of [-1,1])line(x,y+h*.7,x+6*d,y+slope*d,C)
}
function sorting(p:Pen,s:Place,t:number){
 const {b,cut,line,panel,glow}=p
 const hall=s.area==='hall',platform=s.area==='platform'
 if(hall||platform){
  // Ropes enter opposite pulley tangents. Vertical acceleration reverses
  // smoothly at each end; rotation and counterweight pay out the same length.
  for(const x of (hall?[46,314]:[76,174,280])){
   const angle=t+(x>200?PI:0),d=18*cos(angle)
   const y=platform?27:17
   b(x-3,0,7,y,K);b(x-2,0,2,y,C)
   const len=35+d
   b(x-8,y,2,70-len,K);b(x-8,y,1,70-len,C)
   panel(x-12,y+69-len,10,13,steel,G)
   mailbag(p,x+8,y,len,t+x*.02,x>200)
   p.wheel(x,y,8,d/8)
  }
  if(hall){
   for(const x of [111,249])lantern(p,x,19,22,t)
   for(const x of [112,266])glow(x,86,22)
  }
  if(platform)for(const x of [20,327])lantern(p,x,9,31,t)
 }else if(s.area==='control'){
  const angle=2*t,r=19
  p.wheel(149,53,29,angle)
  const x=149+r*cos(angle),y=53+r*sin(angle),plunger=x+sqrtSafe(55*55-(y-53)**2)
  panel(227,40,19,28,steel,T);b(plunger,51,235-plunger,6,'#d98b63')
  line(x,y,plunger,53,K,5);line(x,y,plunger,53,G,3)
  for(const [a,b] of [[x,y],[plunger,53]]){p.disc(a,b,4,D);p.disc(a,b,2,T)}
  dial(p,225,24,12,sin(angle-.2))
 }else if(s.area==='archive'){
  for(const x of [37,316])lantern(p,x,4,26,t)
  // Counterbalanced book lift. The cable sides sum to a constant length.
  const d=round(23*cos(t))
  p.wheel(258,11,7,d/7)
  b(251,11,1,38+d,G);b(265,11,1,38-d,G)
  panel(262,49-d,7,12,steel,T)
  freight(p,241,61+d,20,true);panel(240,61+d,22,5,B,G)
 }else{
  for(let i=0;i<4;i++){
   const q=wrap(t/turn+i/4)
   cut(211,21,129,53,()=>letter(p,226+88*q+4*sin(2*t+i),14+64*q*q,3*t+i))
  }
  lantern(p,161,8,30,t)
 }
 if(hall||platform||s.area==='control'){
  // Mail moves one carrier pitch per period.
  cut(0,91,360,29,()=>{
   const dx=t/turn*72
   for(let i=-1;i<6;i++){
    const x=i*72+dx
    freight(p,x,108,28,true);letter(p,x+41,102,0)
   }
   for(let i=0;i<40;i++)b(i*9+4+2*cos(t*4),115+2*sin(t*4),2,2,C)
  })
 }
 for(let i=0;i<27;i++){
  const q=wrap(t/turn+i*.723)
  const x=105+(i*17%149)+7*q+2*sin(t+i)
  if(q>.09&&q<.91)b(x,19+(i*13%60)+22*q,1,1,q>.3&&q<.7?Y:'#ffc87787')
 }
}

// Long roof, rounded leading cab, lit carriage windows. The train passes
// behind the mullions. Entry/exit happen outside the visible stretch of track.
function tram(p:Pen,x:number,y:number,k:number){
 const {b,oval}=p
 const rect=(l:number,h:number,w:number,d:number,color:string)=>b(x+round(l*k),y+round(h*k),max(1,round(w*k)),max(1,round(d*k)),color)
 for(let j=0;j<3;j++){
  const a=36*j
  rect(a,-13,36,13,K);rect(a+1,-14,33,1,'#fff4b3')
  rect(a+1,-12,34,10,'#fdcf87');rect(a+1,-6,34,3,R)
  for(let i=0;i<4;i++){rect(a+3+i*8,-11,6,5,'#4d3756');rect(a+4+i*8,-10,4,3,i%2?Y:'#f5986f')}
  for(const dx of [4,26])rect(a+dx,-2,5,3,D)
 }
 const X=x+107*k
 oval(X,y-round(7*k),round(k*7),round(k*6),K)
 rect(105,-11,7,8,G);rect(106,-10,6,4,'#42546a');rect(107,-6,7,3,R);rect(112,-6,2,2,Y)
}
function ivy(p:Pen,x:number,y:number,h:number,t:number){
 // Leaves nearest the anchor hardly move. Wind travels towards the tip.
 const {line,b}=p
 let u=x,v=y
 for(let i=1;i<=h;i++){
  const f=i/h,angle=t-x*.016-f*1.1
  const X=x+f*f*(5*sin(angle)+1.6*sin(2*angle))+.8*sin(f*5)
  const Y=y+i-1.4*f*f*sin(angle)**2
  line(u,v,X,Y,'#214758')
  if(i%4===1){
   const d=i%8===1?-1:1
   line(X,Y,X+d*4,Y+2,'#205252',3)
   line(X,Y,X+d*4,Y+1,i%3?'#71a971':'#cfbc65',2)
   b(X+d*5,Y+2,2,2,'#387b63')
  }
  u=X;v=Y
 }
}
function sunrise(p:Pen,s:Place,t:number){
 const {b,cut,oval,glow,line}=p
 const hall=s.area==='hall',quay=s.area==='platform',control=s.area==='control'
 if(hall||quay){
  const x=round(wrap(t/turn+.41)*484)-112
  for(const [a,w] of (hall?[[39,36],[79,207],[290,29]]:[[24,88],[121,177],[307,53]])){
   cut(a,70,w,18,()=>tram(p,x,87,quay?.96:.76))
  }
  // Shafts on the tiles follow the roof framing, moving only where foliage intercepts them.
  for(let j=0;j<45;j++){
   const x=(j%2?269:1)+(j*31%79),y=132+j*7%69
   oval(x+sin(t-y*.015)*4,y+sin(2*t+j)*2,j%7+3,1+j%2,'#19234032')
  }
  if(quay)for(const x of [74,220,344])lantern(p,x,45,18,t)
  else for(const x of [53,303])lantern(p,x,27,25,t)
 }else if(control){
  for(const x of [35,325]){
   const y=42
   p.disc(x,y,27,K);p.disc(x,y,25,steel);p.disc(x,y,23,'#1f2c47')
   for(let j=0;j<5;j++){
    const a=2*t+j*turn/5
    for(let r=4;r<21;r++){
     const u=a+r*.025
     line(x+r*cos(u),y+r*sin(u),x+r*cos(u-.36),y+r*sin(u-.36),jade,3)
     b(x+r*cos(u),y+r*sin(u),2,2,T)
    }
   }
   p.disc(x,y,6,K);p.disc(x,y,4,C);p.disc(x,y,2,G)
   for(let j=0;j<8;j++)line(x+5*cos(j*PI/4),y+5*sin(j*PI/4),x+23*cos(j*PI/4),y+23*sin(j*PI/4),'#172036b0')
  }
  lantern(p,182,0,24,t)
 }else if(s.area==='archive'){
  for(const x of [103,254])lantern(p,x,5,26,t)
  for(const x of [121,187,228])ivy(p,x,95,18,t)
 }else{
  for(const x of [80,260])lantern(p,x,4,28,t)
  for(let j=0;j<9;j++){
   const q=wrap(t/turn+j/9),x=149+q*8+4*q*sin(2*t-q*7)
   oval(x,67-30*q,1+round(q*5),1+round(2*q),'#fffcd9'+(q>.72?'19':'4d'))
  }
 }
 for(const x of (hall?[26,58,321,344]:quay?[41,186,302]:[5,18,343,354])){
  ivy(p,x,hall?13:quay?17:6,22+x%21,t)
 }
 // Bracts flutter across the glazed bays. Opacity falls at both ends of
 // the path, so wrapping a particle does not teleport a visible pixel.
 const count=hall?6+6*s.stage:6
 for(let j=0;j<count;j++){
  const q=wrap(t/turn+j*.618),a=t*3-j*.8
  const x=36+(j*77%243)+39*q+6*sin(a),y=13+107*q**1.38+2*sin(2*a)
  const col=(j%3?'#ffe99d':'#fcac9f')+(q<.08||q>.92?'46':q<.17||q>.83?'99':'ff')
  line(x,y,x+3*cos(a),y+1.8*sin(a),col,2)
 }
 if(hall){glow(119,[57,49,39][s.stage],29+round(2*cos(t)),'#ffde86')}
}
