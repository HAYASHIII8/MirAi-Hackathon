import type {Position as P, Placement,Phase} from './index.ts'

// Coordinates are feet in 360 × 210 source cells. Round only when painting.
export const facing=['E','SE','S','SW','W','NW','N','NE'] as const
export type Face=typeof facing[number]
export const gap=(a:P,b:P)=>Math.hypot(a.x-b.x,a.y-b.y)
const limit=(x:number,a:number,b:number)=>Math.max(a,Math.min(x,b))
export const floor=(p:P)=>({x:32.4+2.808*p.x,y:130.2+.714*p.y})
export const wire=(p:P)=>({x:limit((p.x-32.4)/2.808,0,100),y:limit((p.y-130.2)/.714,0,100)})
export const anchor=(p:P)=>({x:21.6+3.168*p.x,y:25.2+1.722*p.y})
export const bounds=(p:P)=>floor(wire(p))
export const approach=(o:P,slot=0)=>bounds({x:anchor(o).x+([0,-34,34,0][slot]??0),y:Math.max(141,anchor(o).y+30)+(slot===3?30:0)})
export function bearing(x:number,y:number,prev:Face,exact=false):Face{
 if(Math.hypot(x,y)<.00001)return prev
 const a=Math.atan2(y,x)*4/Math.PI
 const d=Math.abs((a-facing.indexOf(prev)+12)%8-4)
 return !exact&&d<.57?prev:facing[(Math.round(a)+8)%8]
}
export type Box={l:number;r:number;t:number;b:number}
export function obstacles(phase:Phase,items:Placement[]):Box[]{
 if(phase!=='home')return phase==='lobby'?[]:[{l:47,r:77,t:116,b:144}] // clerk
 const walls:Box[]=[]
 for(const item of items){
  const {x,y}=anchor(item)
  // Contact patch plus boot clearance. Wall art and rugs have no height.
  const w=({sofa:36,chair:16,table:18,plant:10,lamp:8,shelf:12,vase:8} as Record<string,number>)[item.id]
  const h=item.id==='chair'?18:item.id==='sofa'?16:item.id==='table'?12:15
  if(!w||y+h+3<130)continue
  walls.push({l:x-w-7,r:x+w+7,t:y-h-2,b:y+h+3})
 }
 return walls
}
const inside=(p:P,o:Box)=>p.x>o.l&&p.x<o.r&&p.y>o.t&&p.y<o.b
export function open(p:P,walls:Box[]){return gap(bounds(p),p)<.00001&&!walls.some(o=>inside(p,o))}
// Intersect a continuous segment with each open rectangle, allowing grazing.
// A newly placed obstacle may cover the actor. Only an exit is legal then.
export function clear(a:P,b:P,walls:Box[]){
 for(const o of walls){
  if(inside(a,o))continue
  const u=b.x-a.x,v=b.y-a.y
  let lo=0,hi=1
  if(!u){if(a.x<=o.l||a.x>=o.r)continue}
  else{
   const l=(o.l-a.x)/u,r=(o.r-a.x)/u
   lo=Math.max(lo,Math.min(l,r));hi=Math.min(hi,Math.max(l,r))
  }
  if(!v){if(a.y<=o.t||a.y>=o.b)continue}
  else{
   const t=(o.t-a.y)/v,d=(o.b-a.y)/v
   lo=Math.max(lo,Math.min(t,d));hi=Math.min(hi,Math.max(t,d))
  }
  if(lo+1e-8<hi)return false
 }
 return true
}
export function nearest(p:P,walls:Box[]){
 const b=bounds(p)
 if(open(b,walls))return b
 const options:P[]=[]
 for(const o of walls){
  for(const x of [o.l-1,o.r+1])for(const y of [b.y,o.t-1,o.b+1])options.push({x,y})
  for(const y of [o.t-1,o.b+1])options.push({x:b.x,y})
 }
 return options.filter(q=>open(q,walls)).sort((x,y)=>gap(x,b)-gap(y,b))[0]??b
}
// Shortest visible polyline over expanded corners. For a sealed-off target
// return the closest reachable point, never a segment through a wall.
export function route(a:P,goal:P,walls:Box[]):P[]{
 const b=nearest(goal,walls)
 if(!open(b,walls))return []
 if(clear(a,b,walls))return gap(a,b)<1e-5?[]:[b]
 const points=[a,b]
 for(const o of walls)for(const x of [o.l-1,o.r+1])for(const y of [o.t-1,o.b+1]){
  if(open({x,y},walls))points.push({x,y})
 }
 const cost=points.map(()=>Infinity),prev:number[]=[],visited=new Set<number>()
 cost[0]=0
 let last=0
 for(;;){
  let i=-1,low=Infinity
  for(let j=0;j<points.length;j++)if(!visited.has(j)&&cost[j]<low){i=j;low=cost[j]}
  if(i<0)break
  if(gap(points[i],b)<gap(points[last],b))last=i
  if(i===1)break
  visited.add(i)
  for(let j=1;j<points.length;j++){
   const d=low+gap(points[i],points[j])
   if(!visited.has(j)&&d<cost[j]&&clear(points[i],points[j],walls)){cost[j]=d;prev[j]=i}
  }
 }
 const result:P[]=[]
 while(last){result.unshift(points[last]);last=prev[last]}
 return result
}
