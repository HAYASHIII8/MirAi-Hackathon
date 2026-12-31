// Adventure plates are already rasterised at a whole source-cell size.
// Move only their paint, never the interaction anchors or world coordinates.
type Box={x:number,y:number,w:number,h:number}
const overlaps=(a:Box,b:Box)=>a.x<b.x+b.w&&a.x+a.w>b.x&&a.y<b.y+b.h&&a.y+a.h>b.y
const clamp=(value:number,min:number,max:number)=>Math.max(min,Math.min(value,max))

export function placeLabels(scene:HTMLElement,track:HTMLElement){
 if(!scene.querySelector('.npc'))return
 const base=scene.getBoundingClientRect(),unit=base.width/360
 if(!unit)return
 const box=(node:Element):Box=>{
  const r=node.getBoundingClientRect()
  return {x:Math.round((r.x-base.x)/unit),y:Math.round((r.y-base.y)/unit),w:Math.round(r.width/unit),h:Math.round(r.height/unit)}
 }
 const view=box(track)
 const taken=Array.from(scene.querySelectorAll('.person,.cat'),box)
 // Text buttons can end between source cells. Reserve their outer edge too.
 const buttons=scene.closest('.h1-field')?.querySelectorAll('.marker,.h1-controls>button')
 buttons?.forEach(el=>{
  const {x,y,w,h}=box(el)
  if(w&&h)taken.push({x:x-1,y:y-1,w:w+2,h:h+2})
 })
 const changes:Array<[HTMLElement,string]>=[]
 for(const selector of ['.walker.self','.npc','.walker:not(.self)']){
  for(const actor of scene.querySelectorAll(selector)){
   const label=actor.querySelector<HTMLElement>('.nameplate')
   if(!label)continue
   const body=box(actor),plate=box(label)
   // Recover the original CSS placement without mutating between layout reads.
   const [dx=0,dy=0]=label.style.translate.split(' ').map(v=>parseInt(v)||0)
   const x=plate.x-dx,y=plate.y-dy
   if(!overlaps(body,view)){changes.push([label,'']);continue}
   const right=view.x+view.w-plate.w,bottom=view.y+view.h-plate.h
   let best:Box|undefined,score=Infinity
   for(const row of [y,body.y-plate.h,body.y+body.h,...taken.flatMap(b=>[b.y-plate.h-1,b.y+b.h+1])]){
    for(const shift of [0,-8,8,-16,16,-24,24,-32,32]){
     const candidate={...plate,x:clamp(x+shift,view.x,right),y:clamp(row,view.y,bottom)}
     const cost=Math.abs(candidate.x-x)+Math.abs(candidate.y-y)
     if(cost<score&&!taken.some(b=>overlaps(b,candidate))){best=candidate;score=cost}
    }
    if(!score)break
   }
   if(best){
    taken.push(best)
    changes.push([label,score?`${best.x-x}px ${best.y-y}px`:''])
   }
  }
 }
 for(const [el,offset] of changes)if(el.style.translate!==offset)el.style.translate=offset
}
