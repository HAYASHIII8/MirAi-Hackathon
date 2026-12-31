import type {Placement,Position} from './index.ts'

// Old single-instance placements have no slot and remain editable as #1.
export const piece=(o:Pick<Placement,'id'|'slot'>)=>o.id+'#'+(o.slot??1)
export function nextSlot(id:string,all:Placement[]){
  const used=new Set(all.filter(q=>q.id===id).map(q=>q.slot??1))
  let slot=1
  while(used.has(slot))slot++
  return slot
}

// All limits in the world's 0–100 placement coordinates, including the
// 12:7 stage aspect and the inset shared by the preview and the server.
function footprint(id:string){
  const w=id==='rug'?18:id==='sofa'?12:7
  const h=id==='chair'?11:['shelf','lamp','plant','vase'].includes(id)?10:id==='sofa'?9:6
  const floor=['chair','table','sofa','rug','shelf'].includes(id)?62:16
  return {w,h,floor}
}
export function previewPosition(id:string,{x,y}:Position){
  const {w,h,floor}=footprint(id)
  return {x:Math.round(Math.min(100-w,Math.max(w,x))),y:Math.round(Math.min(100-h,Math.max(floor,y)))}
}
export function fits(o:Placement,all:Placement[],restore=false){
  const {w,h,floor}=footprint(o.id)
  // Undo may restore an old legal position predating the floor inset.
  const inside=restore?o.x>=0&&o.x<=100&&o.y>=0&&o.y<=100
    :o.x>=w&&o.x<=100-w&&o.y>=floor&&o.y<=100-h
  return inside&&!all.some(q=>{
    const other=footprint(q.id)
    return piece(q)!==piece(o)&&Math.abs(q.x-o.x)<w+other.w&&Math.abs(q.y-o.y)<h+other.h
  })
}

// Convert a prop's centre to the nearest legal walking point on the floor.
export function standBy(o:Position){
  const clamp=(v:number)=>Math.max(0,Math.min(100,Math.round(v)))
  return {x:clamp((6+o.x*.88-9)/.78),y:clamp((15+o.y*.82-62)/.34)}
}
