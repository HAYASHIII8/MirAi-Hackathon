import {memo,useImperativeHandle,useLayoutEffect,useRef,type Ref} from 'react'
import {switchWidth,switchHeight,switchFrame,switchLast,switchMark,switchPixels,type SwitchPose} from './switchMotion'
import './switchMechanism.css'

type Props={place:'map'|'row',pose:SwitchPose,ref?:Ref<SVGSVGElement>}
const drawn=new WeakMap<SVGSVGElement,string>()
const slots=Array.from({length:24},(_,i)=><path key={i}/>)
const paths=(a:string[])=>{
 const runs=new Map<string,string>()
 for(let i=0;i<a.length;){
  const color=a[i],start=i++,x=start%switchWidth
  if(!color)continue
  while(i%switchWidth&&a[i]===color)i++
  const w=i-start
  runs.set(color,(runs.get(color)??'')+'M'+x+' '+Math.floor(start/switchWidth)+'h'+w+'v1h-'+w+'z')
 }
 return runs
}
let reduced:MediaQueryList|undefined
// Return true only while another frame is needed. The caller supplies the
// same monotonic timestamp for both instances. No timers or listeners.
export function paintSwitch(svg:SVGSVGElement|null|undefined,pose:SwitchPose){
 if(!svg)return false
 if(typeof matchMedia==='function')reduced??=matchMedia('(prefers-reduced-motion: reduce)')
 const n=pose.activated&&reduced?.matches?switchLast:switchFrame(pose)
 const mark=n?switchMark(pose.ownMark):''
 const key=[n,pose.room,mark].join('/')
 if(drawn.get(svg)!==key){
  const runs=paths(switchPixels(n,pose.room,mark))
  let i=0
  for(const [color,d] of runs){
   const el=svg.children[i++]
   if(el.getAttribute('fill')!==color)el.setAttribute('fill',color)
   if(el.getAttribute('d')!==d)el.setAttribute('d',d)
  }
  for(;i<svg.children.length;i++){
   const el=svg.children[i]
   if(el.hasAttribute('d'))el.removeAttribute('d')
  }
  drawn.set(svg,key)
 }
 return n>0&&n<switchLast
}

export const SwitchMechanism=memo(function SwitchMechanism({place,pose,ref}:Props){
 const svg=useRef<SVGSVGElement>(null)
 useImperativeHandle(ref,()=>svg.current!,[])
 useLayoutEffect(()=>{paintSwitch(svg.current,pose)},[pose])
 return <svg ref={svg} aria-hidden="true" focusable="false" data-switch-device={place}
   width={switchWidth} height={switchHeight} viewBox={'0 0 '+switchWidth+' '+switchHeight}
   shapeRendering="crispEdges">{slots}</svg>
})
