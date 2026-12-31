import type {Language} from '../../shared/index.ts'
import {blank,decode,type Book} from './coachModel.ts'

const prefix='mirai:coach:1:'
const keyFor=(owner:string,target:Language)=>prefix+owner+':'+target
export type Mode='off'|'tab'|'device'
type Snapshot={book:Book;mode:Mode;volatile:boolean}
const temporary=new Map<string,Snapshot>()
function remove(key:string,device:boolean){
 try{
  const storage=device?localStorage:sessionStorage
  storage.removeItem(key)
  return storage.getItem(key)==null
 }catch{return false}
}
function pending(raw:string|null){
 try{return JSON.parse(raw??'null')?.pending===true}catch{return false}
}
// Never discard a failed-deletion marker when switching characters. Strip the
// tab-only trials so the marker cannot carry personal feedback into the next login.
export function resetCoachTab(owner:string){
 for(const lang of ['en','zh','yue','ja','ko'] as const){
  const key=keyFor(owner,lang)
  if(pending(sessionStorage.getItem(key)))sessionStorage.setItem(key,JSON.stringify({pending:true,disabled:true}))
  else sessionStorage.removeItem(key)
 }
}
function tabState(key:string,mode:'off'|'tab',book:Book,blocked:boolean):Snapshot{
 const next=mode==='off'?blank():book
 const snapshot={book:next,mode,volatile:blocked}
 try{
  const raw=blocked?JSON.stringify({...next,pending:true,disabled:mode==='off'}):mode==='off'?'off':JSON.stringify(next)
  sessionStorage.setItem(key,raw)
 }catch{snapshot.volatile=true}
 if(snapshot.volatile)temporary.set(key,snapshot)
 else temporary.delete(key)
 return snapshot
}
export function forgetCoach(owner:string,tab=true){
 let ok=true
 for(const lang of ['en','zh','yue','ja','ko'] as const){
  const key=keyFor(owner,lang)
  const erased=remove(key,true)
  if(tab){
   if(erased&&remove(key,false))temporary.delete(key)
   else{tabState(key,'off',blank(),true);ok=false}
  }else if(!erased){
   // Unchecking "remember" keeps the active session, never the device copy.
   const current=load(owner,lang,false)
   tabState(key,current.mode==='off'?'off':'tab',current.book,true)
   ok=false
  }
 }
 if(tab&&typeof window!=='undefined')window.dispatchEvent(new CustomEvent('mirai-forget-coach',{detail:owner}))
 return ok
}
export function load(owner:string|undefined,language:Language,keep:boolean):Snapshot{
 const fallback:Snapshot={book:blank(),mode:'tab',volatile:false}
 if(!owner)return {...fallback,mode:'off'}
 const key=keyFor(owner,language)
 const cached=temporary.get(key)
 if(cached)return cached
 // Tab consent takes precedence even after a reload. If the tab cannot be
 // checked, never assume the device record still has permission to load.
 let raw:string|null
 try{raw=sessionStorage.getItem(key)}catch{return {...fallback,volatile:true}}
 if(raw!=null){
  const blocked=pending(raw)
  const disabled=raw==='off'||blocked&&JSON.parse(raw).disabled===true
  return {book:disabled?blank():decode(raw),mode:disabled?'off':'tab',volatile:blocked}
 }
 if(keep)try{
  const data=localStorage.getItem(key)
  if(data)return {book:decode(data),mode:'device',volatile:false}
 }catch{return {...fallback,volatile:true}}
 return fallback
}
export function store(owner:string|undefined,target:Language,mode:Mode,book:Book):Snapshot{
 if(!owner)return {book:blank(),mode:'off',volatile:false}
 const key=keyFor(owner,target)
 if(mode==='device'){
  try{
   // Only explicit re-enabling can replace a revoked copy, using the visible
   // book, never the old device content. Keep the tab marker until replacement.
   localStorage.setItem(key,JSON.stringify(book))
   if(remove(key,false)){
    temporary.delete(key)
    return {book,mode,volatile:false}
   }
  }catch{/* Fall back to this tab and attempt removal below. */}
  remove(key,true)
  return tabState(key,'tab',book,true)
 }
 return tabState(key,mode,book,!remove(key,true))
}
