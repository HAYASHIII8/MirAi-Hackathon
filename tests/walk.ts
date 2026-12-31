import {floor,approach,route,gap,obstacles,wire} from '../shared/path.ts'
import type {GameState} from '../shared/index.ts'

// Advance a synthetic movement clock in the local fixture, never the game rules.
export function motionClock(){
 let now=0
 return ()=>now+=220
}
export async function walkTo(s:GameState,id:string,send:(type:string,data:object)=>void){
 const target=s.scene?.items.find(x=>x.id===id)
 if(!target)return
 const me=s.players.find(p=>p.id===s.me)!
 let a=floor(me)
 const walls=obstacles(s.phase,s.placements)
 for(const b of route(a,approach(target),walls)){
   const steps=Math.ceil(gap(a,b)/11)
   for(let j=1;j<=steps;j++){
     // Keep even synthetic walkers below the transport frame budget.
     await new Promise(done=>setTimeout(done,24))
     send('move',{...wire({x:a.x+(b.x-a.x)*j/steps,y:a.y+(b.y-a.y)*j/steps}),walk:s.walk,halt:j===steps})
   }
   a=b
 }
 send('move',{...wire(a),walk:s.walk,halt:true})
}