import {useRef,useLayoutEffect} from 'react'
import {animate} from './clock'
import {SwitchMechanism,paintSwitch} from './SwitchMechanism'
import {switchFrame,type SwitchPose} from './switchMotion'
import type {GameState} from '../../shared/index.ts'

export function useSwitchPair(g:GameState,at:number|null,index:number){
 const map=useRef<SVGSVGElement>(null),row=useRef<SVGSVGElement>(null)
 const active=g.phase==='split'&&!!g.story?.activated
 const room=g.room,ownMark=active&&index>=0?g.story?.buttons[index]:undefined
 const start=active&&!g.story?.relayOnly&&at!==null?at:undefined
 const pose:SwitchPose={room,activated:active,ownMark,startedAtMs:start,timeMs:performance.now()}
 useLayoutEffect(()=>{
  const pref=matchMedia('(prefers-reduced-motion: reduce)')
  let release:(()=>void)|undefined
  const draw=()=>{
   const state:SwitchPose={activated:active,room,ownMark,timeMs:performance.now(),startedAtMs:start,reducedMotion:pref.matches}
   const frame=String(switchFrame(state))
   const a=paintSwitch(map.current,state),b=paintSwitch(row.current,state)
   for(const node of [map.current,row.current])if(node&&node.dataset.frame!==frame)node.dataset.frame=frame
   if(!a&&!b)release?.()
   return a||b
  }
  if(draw())release=animate(draw)
  return ()=>release?.()
 },[active,room,ownMark,start,g.story?.step,g.story?.ribbon?.batch])
 return {
  map:<SwitchMechanism ref={map} place="map" pose={pose}/>,
  row:<SwitchMechanism ref={row} place="row" pose={pose}/>
 }
}
