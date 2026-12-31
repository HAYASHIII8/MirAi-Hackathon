import {useImperativeHandle,useLayoutEffect,useRef,type Ref} from 'react'
import {preset,type Look} from '../../shared/look'
import {actorPixels,actorTiming,samplePose,type ActorPose,type PoseSample} from './actorMotion'

type Props={
 actorKey:string
 n:number
 look?:Look
 cat?:boolean
 pose?:ActorPose
 ref?:Ref<SVGSVGElement>
}
type State={
 key:string
 clock:ReturnType<typeof actorTiming>
 look:Look
 legacy:boolean
 pet:boolean
 pose:ActorPose
 sample?:PoseSample
 pixels:string[]
 nodes:SVGRectElement[]
 free:SVGRectElement[]
}
const states=new WeakMap<SVGSVGElement,State>()
const still:ActorPose={facing:'S',timeMs:0}

// Keep the world SVG contract (one rect per visible cell). Reuse pixel nodes
// across frames. The sprite owns only the contents of its own empty SVG.
export function paintActor(svg:SVGSVGElement|null|undefined,pose:ActorPose){
 if(!svg)return false
 const state=states.get(svg)
 if(!state)return false
 state.pose=pose
 const m=samplePose(pose,state.clock),prev=state.sample
 if(pose===still)m.blink=false
 if(prev&&prev.facing===m.facing&&prev.gait===m.gait&&prev.weight===m.weight&&
    prev.run===m.run&&prev.turn===m.turn&&prev.lag===m.lag&&prev.lead===m.lead&&prev.blink===m.blink&&
    (m.weight===1||prev.idle===m.idle))return false
 state.sample=m
 const {pixels,nodes,free,pet}=state,width=pet?13:16
 const next=actorPixels(state.look,pet,m,state.legacy)
 for(let i=0;i<next.length;i++){
  if(pixels[i]&&!next[i])free.push(nodes[i])
 }
 let changed=false
 for(let i=0;i<next.length;i++){
  const color=next[i]
  if(!color||color===pixels[i])continue
  let node=nodes[i]
  if(!pixels[i]){
   const reuse=free.pop()
   node=reuse??document.createElementNS('http://www.w3.org/2000/svg','rect')
   if(!reuse){
    node.setAttribute('width','1');node.setAttribute('height','1')
   }
   node.setAttribute('x',String(i%width));node.setAttribute('y',String(Math.floor(i/width)))
   if(!node.parentNode)svg.appendChild(node)
   nodes[i]=node
  }
  node.setAttribute('fill',color)
  changed=true
 }
 for(const node of free)if(node.parentNode){node.remove();changed=true}
 state.pixels=next
 return changed
}

function original(n:number,pet:boolean):Look{
 // Pre-editor identities, including the blond clerk in the yellow coat.
 return {...preset(n,n),hair:0,fringe:1,face:1,top:0,accessory:3,
  breed:0,pattern:1,collar:1,band:3,fur:pet?n:0}
}

export function ActorSprite({actorKey,n,look,cat=false,pose,ref}:Props){
 const node=useRef<SVGSVGElement>(null)
 useImperativeHandle(ref,()=>node.current!,[])
 useLayoutEffect(()=>{
  const svg=node.current!
  const key=JSON.stringify([actorKey,n,cat,look])
  let state=states.get(svg)
  if(!state){
   state={key,clock:actorTiming(actorKey,cat),look:look??original(n,cat),legacy:!look,
     pet:cat,pose:pose??still,pixels:[],nodes:[],free:[]}
   states.set(svg,state)
  }else if(state.key!==key){
   if(state.pet!==cat){
    svg.replaceChildren()
    state.nodes=[];state.free=[];state.pixels=[]
   }
   state.key=key
   state.look=look??original(n,cat)
   state.legacy=!look
   state.pet=cat
   state.clock=actorTiming(actorKey,cat)
   state.sample=undefined
  }
  paintActor(svg,pose??state.pose)
 },[actorKey,cat,look,n,pose])
 return <svg ref={node} aria-hidden="true" className={cat?'cat':'person'} data-actor-motion=""
   viewBox={cat?'0 0 13 9':'0 0 16 19'} shapeRendering="crispEdges"/>
}
