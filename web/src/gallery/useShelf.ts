import {useLayoutEffect,useRef} from 'react'
import type {GameState} from '../../../shared'
import {keepsake} from '../../../shared/gallery'
import {railCount} from './Rail'
import type {Page} from './Book'

// Home unmounts during the adventure. Retain only one set of public counts
// in this tab, scoped to the current home and seat. No private mail or dates.
let previous:{home:string;train:number;post:number}|undefined
export function useShelf(g:GameState){
 const page=useRef<Page|undefined>(undefined)
 const home=JSON.stringify([g.code,g.me]),train=railCount(g),post=g.gallery?.unlocked.length??0
 const cards=g.post?.cards??[],top=cards[0],last=g.gallery?.unlocked.at(-1)
 const received=useRef(top?.id)
 const fallback:Page={
   series:train&&!top?'train':'post',
   item:top?keepsake(top.route,top.reverse):last??'beacon',stamp:top?.id
 }
 useLayoutEffect(()=>{
   const prior=previous?.home===home?previous:undefined
   const arrived=top&&top.id!==received.current&&cards.some(card=>card.id===received.current)
   if(prior&&train>prior.train)page.current={...fallback,series:'train'}
   else if(prior&&post>prior.post&&last)page.current={item:last,stamp:top&&keepsake(top.route,top.reverse)===last?top.id:undefined}
   else if(arrived||top&&!received.current)page.current=fallback
   previous={home,train,post}
   received.current=top?.id
 },[home,train,post,top?.id,last])
 return {
   open:()=>page.current??fallback,
   remember:(choice:Page)=>{page.current=choice}
 }
}
