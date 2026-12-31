// Coordinates are source cells. All primitives use solid integer spans, including
// curves and inclined beams. Alpha is reserved for transmitted/reflected light.
export const K='#1c1934',D='#30213e',B='#5c3546',R='#a44b4d',C='#d57850',
 G='#ffba65',Y='#fff1ad',T='#72d8c1',steel='#436377',jade='#286269'
export const {sin,cos,PI,round,floor,abs,min,max,sqrt}=Math
export const turn=PI*2
export const wrap=(a:number)=>a-floor(a)
export function studio(c:CanvasRenderingContext2D,seed=127){
 const random=(n:number)=>{seed=seed*16807%2147483647;return floor(seed*n/2147483647)}
 function b(x:number,y:number,w:number,h:number,color:string){
  if(w>0&&h>0){c.fillStyle=color;c.fillRect(round(x),round(y),round(w),round(h))}
 }
 function dot(x:number,y:number,color:string){b(x,y,1,1,color)}
 function line(x:number,y:number,X:number,Y:number,color:string,w=1){
  const n=max(1,Math.ceil(max(abs(X-x),abs(Y-y))))
  for(let j=0;j<=n;j++)b(x+(X-x)*j/n,y+(Y-y)*j/n,w,w,color)
 }
 function oval(x:number,y:number,rx:number,ry:number,color:string){
  for(let j=-ry;j<=ry;j++){
   const r=round(rx*sqrt(1-j*j/(ry*ry)))
   b(x-r,y+j,2*r+1,1,color)
  }
 }
 function disc(x:number,y:number,r:number,color:string){oval(x,y,r,r,color)}
 function glow(x:number,y:number,r:number,color='#ffb652'){
  for(const q of [1,.75,.5,.3])disc(x,y,max(1,round(r*q)),color+'1e')
 }
 function panel(x:number,y:number,w:number,h:number,face:string,edge:string,back=K){
  b(x,y,w,h,back);b(x+1,y+1,w-2,h-3,face);b(x+1,y+1,w-2,1,edge);b(x+1,y+1,1,h-4,edge)
 }
 function bands(y:number,h:number,colors:string[]){
  for(let i=0;i<colors.length;i++)b(0,y+floor(h*i/colors.length),360,Math.ceil(h/colors.length),colors[i])
 }
 function arc(x:number,y:number,rx:number,ry:number,col:string,w=1){
  let last=0
  for(let j=-rx;j<=rx;j++){
   const edge=round(ry*sqrt(max(0,1-j*j/(rx*rx))))
   b(x+j,y-max(edge,last),1,abs(edge-last)+w,col);last=edge
  }
 }
 function arch(x:number,y:number,rx:number,ry:number,base:number,col:string){
  for(let j=-rx;j<=rx;j++){
   const top=round(y-ry*sqrt(max(0,1-j*j/(rx*rx))))
   b(x+j,top,1,base-top,col)
  }
 }
 function lamp(x:number,y:number,cool=false){
  b(x-3,y-6,7,2,K);b(x-5,y-4,11,9,K);b(x-4,y-3,9,6,cool?T:G)
  b(x-2,y-3,5,6,cool?'#dffff2':Y);b(x-6,y-5,13,2,K);b(x-5,y-5,11,1,C)
  b(x-4,y+4,9,1,C);b(x-2,y+5,5,1,K);b(x-1,y+6,3,1,G)
  glow(x,y,15,cool?'#66ffda':undefined)
 }
 function wheel(x:number,y:number,r:number,a:number,rim=G,body=R){
  disc(x,y,r+2,K);disc(x,y,r+1,body);disc(x,y,r,rim);disc(x,y,r-2,D)
  if(r>15){disc(x,y,r-4,body);disc(x,y,r-5,K);disc(x,y,r-8,D)}
  for(let i=0;i<6;i++){
   const u=a+i*PI/3
   line(x,y,x+(r-2)*cos(u),y+(r-2)*sin(u),body,2)
   line(x,y,x+(r-1)*cos(u),y+(r-1)*sin(u),rim)
   if(r>13)disc(x+(r-3)*cos(u),y+(r-3)*sin(u),1,'#ffe9af')
  }
  if(r>12){disc(x,y,6,body);disc(x,y,5,rim)}
  disc(x,y,3,K);disc(x,y,2,body);b(x-1,y-1,2,2,Y)
 }
 function frame(x:number,y:number,w:number,h:number,face:string,edge:string){
  for(const X of [x,x+w-6]){
   panel(X,y,6,h,face,edge)
   for(const j of [y,y+h-8]){panel(X-2,j,10,7,face,edge);dot(X+2,j+3,G)}
  }
 }
 function rail(x:number,y:number,w:number,h:number,edge:string){
  for(let i=x;i<x+w;i+=12){b(i,y,3,h,K);b(i,y,1,h,edge);b(i-1,y,5,2,edge)}
  b(x,y+1,w,2,K);b(x,y,w,1,edge);b(x,y+round(h*.6),w,1,K)
 }
 function cut(x:number,y:number,w:number,h:number,fn:()=>void){
  c.save();c.beginPath();c.rect(x,y,w,h);c.clip();fn();c.restore()
 }
 return {c,b,dot,line,oval,disc,glow,panel,bands,arc,arch,lamp,wheel,rail,frame,cut,random}
}
export type Pen=ReturnType<typeof studio>
export type Place={chapter:2|3|4;area:'hall'|'platform'|'control'|'archive'|'office';stage:0|1|2}
export function shelves(p:Pen,x:number,y:number,w:number,h:number,letters=false){
 const {b,random,panel}=p
 panel(x,y,w,h,B,C)
 for(let j=y+3;j<y+h-10;j+=12){
  b(x+3,j,w-6,11,K)
  if(letters){
   for(let k=x+3;k<=x+w-16;k+=13){
    b(k,j,2,11,R);b(k,j,1,10,C)
    const a=random(5)
    if(a){b(k+3,j+9-a,8,a,a%2?'#d29b79':'#a06b67');b(k+4,j+8-a,6,1,a%2?'#ffe1a0':'#d69973')}
    b(k+4,j+9,6,2,B);b(k+5,j+9,4,1,G)
   }
  }else for(let k=x+4;k<x+w-6;){
   const v=3+random(3),t=6+random(5)
   b(k,j+10-t,v-1,t,[steel,C,R,'#558c81','#946381'][random(5)])
   b(k,j+12-t,v-1,1,G);k+=v
  }
  b(x+2,j+10,w-4,1,C);b(x+2,j+11,w-4,1,D)
 }
}
export function desk(p:Pen,x:number,y:number,w:number,h:number){
 const {b,panel}=p
 panel(x,y,w,h,B,R)
 for(let k=x+3;k<x+w-17;k+=19)for(let j=y+4;j<y+h-7;j+=9){
  panel(k,j,18,9,'#83424a','#c56a53');b(k+6,j+4,7,2,D);b(k+7,j+3,5,1,G)
 }
 panel(x-2,y,w+4,5,R,G)
}
export function shaft(p:Pen,x:number,y:number,dx:number,w:number,len:number,col:string){
 for(let j=0;j<len;j++)p.b(x+dx*j/len,y+j,w+j*.21,1,col)
}
export function floorboards(p:Pen,s:Place){
 // The clearance strip and the walk polygon start at the original platform lip.
 const {b,line,panel,random}=p
 const dock=s.chapter===2,mail=s.chapter===3,indoor=!['hall','platform'].includes(s.area)
 const col=dock?['#26374c','#2d4255','#364958','#41606b']:mail?
  ['#392134','#512d3f','#613443','#764149']:['#2c3544','#354650','#40535a','#55696a']
 const wood=mail||s.area==='office'
 b(0,124,360,86,K)
 for(let j=0,y=130;y<210;j++){
  const h=wood?9:11+2*j,w=wood?100:36+6*j
  for(let x=(j%2?-w/2:0);x<360;x+=w){
   b(x,y,w-1,h-1,col[random(2)+1]);b(x+1,y,w-3,1,col[3]);b(x,y+1,1,h-3,col[0])
   for(let i=0;i<(wood?5:2);i++)b(x+random(w-12),y+2+random(h-3),3+random(9),1,col[i%2?0:3]+'70')
  }
  y+=h
 }
 if(indoor&&s.area!=='control'){
  const center=s.area==='archive'?172:211
  for(let y=130;y<210;y++){
   const w=52+round((y-130)*.41)
   b(center-w,y,2*w,1,mail?'#512243cc':dock?'#1e344ecc':'#26364acb')
   for(const a of [-1,1]){
    b(center+a*(w-3),y,2,1,'#ac7254');b(center+a*(w-8),y,1,1,'#774d4b')
    if(y%12<4)b(center+a*(w-6),y,1,1,'#e4a56b')
   }
  }
 }else if(s.area==='control'){
  for(const x of [14,329]){
   panel(x,128,17,82,col[0],col[3])
   for(let y=132;y<207;y+=5)b(x+3,y,11,2,K)
  }
 }else if(!wood){
  for(let x=0;x<360;x+=26)line(x,130,x+30,160,dock?'#0d1e352b':'#18193729',3)
 }
 b(0,125,360,3,col[0]);b(0,125,360,1,dock?T:G)
 for(let x=0;x<360;x+=12)b(x,126,10,1,indoor?C:G)
 b(0,204,360,6,K);b(0,204,360,1,col[3]);for(let x=0;x<360;x+=18)b(x,206,14,1,col[3])
}
