import {useRef,useState} from 'react'
import type {GameState} from '../../shared'

// Only receipt keys live across reload, in the current tab. No message,
// microphone data, profile, token or replayable payload is stored here.
type Mark={me:string;channel:string;nonce:string;to:string;group:string;at:number}
type Review=Mark&{status:'checking'|'missing'|'changed'}
const ttl=10*60*1000
function load():Mark[]{
 try{
   const marks=JSON.parse(sessionStorage.getItem('pendingText')||'[]')
   return marks.filter((m:Mark)=>m&&Date.now()-m.at<ttl&&Date.now()>=m.at&&
     [m.nonce,m.channel,m.me,m.to,m.group].every(v=>typeof v==='string')).slice(-16)
 }catch{return []}
}
export const groupKey=(ids:string[])=>[...ids].sort().join(',')
export function usePending(){
 const queue=useRef<Mark[]|null>(null)
 if(!queue.current)queue.current=load()
 const [review,show]=useState<Review[]>([])
 const save=(list:Mark[])=>{
   queue.current=list
   try{
     if(list.length)sessionStorage.setItem('pendingText',JSON.stringify(list))
     else sessionStorage.removeItem('pendingText')
   }catch{/* The in-memory queue and beforeunload warning still work. */}
 }
 const remove=(nonce:string)=>{
   save(queue.current!.filter(m=>m.nonce!==nonce))
   show(list=>list.filter(m=>m.nonce!==nonce))
 }
 const add=(entry:Omit<Mark,'at'>)=>save([...queue.current!,{...entry,at:Date.now()}].slice(-16))
 const restore=(s:GameState,sending:Map<string,unknown>,ws:WebSocket)=>{
   const group=s.hearing?.recipients??[]
   const list=queue.current!.filter(m=>m.me===s.me&&Date.now()-m.at<ttl)
   save(list)
   const pending:Review[]=list.filter(m=>!sending.has(m.nonce)).map(m=>({...m,
     status:m.channel===s.channel&&(m.to?group.includes(m.to):m.group===groupKey(group))?'checking':'changed'}))
   show(pending)
   const nonces=pending.filter(m=>m.status==='checking').map(m=>m.nonce)
   if(nonces.length)ws.send(JSON.stringify({type:'checkText',channel:s.channel,nonces}))
 }
 const reconcile=(channel:string,confirmed:string[])=>{
   for(const m of queue.current!)if(m.channel===channel&&confirmed.includes(m.nonce))remove(m.nonce)
   show(list=>list.map(m=>m.channel===channel&&m.status==='checking'?{...m,status:'missing'}:m))
 }
 const expire=()=>{
   for(const m of queue.current!)if(Date.now()-m.at>=ttl)remove(m.nonce)
 }
 return {review,remove,add,restore,reconcile,expire}
}
