import {useLayoutEffect,useRef} from 'react'
import type {Profile} from '../../shared/index.ts'
import {ActorSprite,paintActor} from './ActorSprite'
import {animate} from './clock'

// World previews breathe on the same clock. Wardrobe thumbnails stay still.
export function PreviewPair({p}:{p:Profile}){
 const actor=useRef<SVGSVGElement>(null),pet=useRef<SVGSVGElement>(null)
 useLayoutEffect(()=>animate((time,dt,reduced)=>{
  paintActor(actor.current,{timeMs:reduced?0:time,facing:'S'})
  paintActor(pet.current,{timeMs:reduced?0:time,facing:'SW'})
 }),[])
 return <div className="sample"><ActorSprite ref={actor} actorKey="preview" n={p.avatar} look={p.look}/>
  <ActorSprite ref={pet} actorKey="preview" n={p.cat} look={p.look} cat/></div>
}
