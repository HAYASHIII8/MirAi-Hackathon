// One monotonic source for locomotion, actors and scenery. No catch-up on resume.
type Listener=(timeMs:number,dtMs:number,reduced:boolean)=>void
const subscribers=new Set<Listener>()
let frame=0,then=0,time=0
const media=window.matchMedia('(prefers-reduced-motion: reduce)')
function tick(stamp:number){
 frame=0
 if(document.hidden||!subscribers.size)return
 const dt=then?Math.min(90,Math.max(0,stamp-then)):0
 then=stamp
 time+=dt
 frame=requestAnimationFrame(tick)
 for(const draw of subscribers)draw(time,dt,media.matches)
}
function resume(){
 cancelAnimationFrame(frame)
 then=frame=0
 if(!document.hidden&&subscribers.size)frame=requestAnimationFrame(tick)
}
export function animate(draw:Listener){
 subscribers.add(draw)
 if(subscribers.size===1){document.addEventListener('visibilitychange',resume);resume()}
 return ()=>{
  subscribers.delete(draw)
  if(!subscribers.size){document.removeEventListener('visibilitychange',resume);resume()}
 }
}
export function rhythm(id:string){
 let n=17
 for(const c of id)n=(n*31+c.charCodeAt(0))%10007
 return n/10007
}
