import type {Look} from '../../shared/look'
export const dye=['#ee745e','#55c6b1','#b99af8','#ffcf62','#74a9ee','#594567','#f4e5cb','#83ba54']
export const skin=['#ffdcad','#f7bf99','#d99770','#b57c57','#89513e','#633e35']
export const hair=['#633341','#312b4a','#a4523e','#f3ddaa',...dye.slice(0,4)]
export const fur=['#f3b05d','#f7e1cf','#8384ad','#4a4563','#b7764e','#fff5dc','#9a9483','#dd9949']
export function Layers({v,pet,dir}:{v:Look,pet:boolean,dir:number}){
 const grid=new Map<number,string>(), w=pet?13:16,h=pet?9:19
 const ink='#271e39',white='#fff5db'
 function box(x:number,y:number,a:number,b:number,c:string){
  for(let i=x;i<x+a;i++)for(let j=y;j<y+b;j++)
   if(i>=0&&i<w&&j>=0&&j<h)grid.set(j*w+(dir===3?w-i-1:i),c)
 }
 const dot=(x:number,y:number,c:string)=>box(x,y,1,1,c)
 const side=dir%2,back=dir===2
 if(!pet){
  const s=skin[v.skin],f=hair[v.hairColor],a=dye[v.accent],t=dye[v.shirt],p=dye[v.pants],b=dye[v.boots]
  const l=5-v.build+side
  // Rear silhouette, legs, sleeves, face and front hair use a common 16×19 grid.
  if(v.hair===1){box(2,5,12,7,f);box(2,12,2,1,f);box(12,12,2,1,f)}
  if(v.hair===2){box(1,4,3,6,f);dot(2,10,f);dot(2,8,white)}
  if(v.hair===3){box(3,1,3,3,f);box(10,1,3,3,f)}
  if(v.hair===4)box(6,0,4,3,f)
  for(const x of [5,9]){
   box(x,14,2,4,v.bottom===1?s:p);box(x-1+side,17,3,1,b)
   if(v.shoe===1)box(x,16,2,1,b)
   if(v.shoe===2)dot(x+side,17,white)
  }
  if(v.bottom)box(l,14,16-l*2,v.bottom===1?2:3,p)
  if(v.bottom===2)box(l,16,16-l*2,1,white)
  box(l-1,11,18-2*l,3,s)
  box(l,10,16-2*l,4,t)
  box(l-1,11,18-2*l,v.top===1?2:1,t)
  if(v.top===1)box(7,10,1,4,white)
  if(v.top===2)box(l,12,16-l*2,1,a)
  if(v.top===3)box(l+1,11,14-2*l,3,p)
  if(v.presentation===1){box(l-1,13,18-2*l,1,t);dot(l,12,s);dot(15-l,12,s)}
  if(v.presentation===2){box(l-1,10,18-2*l,1,t);box(l-1,11,18-2*l,1,t)}
  if(!back){box(7+side,10,2,1,s);dot(l,11,white)}
  box(3+side,3,10-side,6,s);box(4+side,9,8-side,1,s)
  box(4,2,8,2,f);box(3,3,10,2,f);box(3,4,1+side*2,4,f)
  if(v.hair===0)box(5,1,5,1,f)
  box(5,3,2,1,white)
  if(!back)dot(8+side,9,'#ad5e56')
  if(back)box(3,4,10,v.hair===1?8:5,f)
  else{
   for(let x=4;x<13;x++)box(x,5,1,[0,x%3,+(x<9),+(x!==8)][v.fringe],f)
   for(const x of side?[10]:[5,10]){
    box(x,7,1,v.eyes===1?1:2,ink);dot(x,7,dye[v.iris])
    if(v.eyes===2)dot(x-1,7,ink)
    if(v.accessory===1){
     box(x-1,8,3,1,a);dot(x-1,7,a);dot(x+1,7,a)
     if(!side)box(7,7,2,1,ink)
    }
   }
   if(v.face===1){dot(4,8,'#d66e67');dot(11,8,'#d66e67')}
   if(v.face===2)box(7+side*3,9,2,1,ink)
  }
  if(v.accessory===2)box(3,3,10,1,a)
  if(v.accessory===3){box(4,10,8,1,a);box(5,11,2,2,a)}
 }else{
  const f=fur[v.fur],m=fur[v.mark],dog=v.breed>=3
  const x=side?5:3
  // Body and tail sit behind a breed-specific head. Eyes and neckwear stay legible.
  box(2,5,8,2,f);box(3,7,2,1,f);box(8,7,2,1,f)
  box(1,4,1,3,f)
  if(v.tail===0)dot(1,3,f)
  if(v.tail===1){box(1,2,2,1,f);dot(2,3,f)}
  if(v.tail===2){box(1,2,2,4,f);dot(2,2,white)}
  box(x,2,7,4,f)
  const round=v.breed===2||v.breed===3
  if(round)box(x-1,3,9,2,f)
  if(v.breed===3){box(x+1,1,5,2,f);dot(x+3,0,f);box(x-1,5,9,1,f)}
  if(v.breed===4){box(x+1,5,5,1,white);dot(2,6,white)}
  for(const i of [x,x+6]){
   const inward=i===x?1:-1
   const ear=v.breed===5?'#774442':f
   if(v.ears===0){box(i,1,1,2,ear);dot(i+inward,2,ear)}
   if(v.ears===1){box(i,2,1,3,ear);box(i-inward,3,1,3,ear)}
   if(v.ears===2){box(i,1,1,2,ear);dot(i+inward,1,ear)}
   if(v.breed===5)box(i,2,1,3,ear)
  }
  if(v.pattern===1)for(const i of [x+1,x+3,x+5])dot(i,2,m)
  if(v.pattern===2){box(x+1,2,2,2,m);dot(3,6,m)}
  if(v.pattern===3){box(x+4,2,2,3,m);box(3,5,2,2,m)}
  if(v.breed===0){dot(x+2,2,ink);dot(x+4,2,ink);dot(x+3,3,ink)}
  if(v.breed===1){box(x+4,3,2,1,'#bc633e');box(x+1,5,2,1,white)}
  if(!back){
   if(v.breed===4)for(const i of [x+1,x+5])dot(i,3,white)
   for(const i of side?[x+4]:[x+1,x+5]){
    dot(i,4,dye[v.petEye])
    dot(i+(i===x+1?1:-1),4,ink)
   }
   if(dog)box(x+2+side,5,3,1,white)
   if(v.breed===3)box(x+2,4,3,1,white)
   dot(x+3+side,5,ink)
  }
  if(v.collar){box(x,6,7,1,dye[v.band]);if(v.collar===2)dot(x+3,7,'#ffcd55')}
 }
 const pixels=new Map(grid)
 for(const k of grid.keys())for(const j of [k-w,k+w,k-1,k+1])
  if(j>=0&&j<w*h&&Math.abs(j%w-k%w)<=1&&!pixels.has(j))pixels.set(j,ink)
 return <svg aria-hidden="true" className={pet?'cat':'person'} viewBox={'0 0 '+w+' '+h} shapeRendering="crispEdges">{[...pixels].map(([k,c])=><rect key={k} x={k%w} y={Math.floor(k/w)} width={1} height={1} fill={c}/>)}</svg>
}
