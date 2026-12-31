import {LANGUAGES,type Profile} from '../../shared/index.ts'
import {forgetCoach,resetCoachTab} from './coachMemory'
import {validLook} from '../../shared/look'
export function safeProfile(raw:Profile|null):Profile|null{
 if(!raw||typeof raw.name!=='string'||!raw.name.trim()||!LANGUAGES.includes(raw.target)||!/^[A-Z]{2}$/.test(raw.country))return null
 const {name,country,target,avatar,cat,look}=raw
 if(![cat,avatar].every(n=>Number.isInteger(n)&&n>=0&&n<4))return null
 // Send only public fields, even if a legacy record also contained private data.
 return {name,country,target,avatar,cat,...(validLook(look)?{look}:{})}
}

const prefix='mirai:traveller:'
export interface Traveller {id:string,profile:Profile,token:string,catName:string,prefs?:import('./main').Prefs,ui?:Profile['target']}
export function roster(){
 const people:Traveller[]=[]
 try{
   for(const k of Object.keys(localStorage).filter(k=>k.startsWith(prefix))){
     try{
       const item=JSON.parse(localStorage.getItem(k)!)
       const profile=safeProfile(item?.profile)
       if(item?.id&&profile&&item.token)people.push({...item,profile})
     }catch{/* Skip one unreadable record without hiding other identities. */}
   }
 }catch{/* Unavailable storage leaves tab-only play enabled. */}
 return people
}
export function remember(id:string,profile:Profile,catName:string,enabled:boolean,prefs?:import('./main').Prefs,ui?:string){
 if(!enabled){
  const cleared=forgetCoach(id,!prefs)
  localStorage.removeItem(prefix+id)
  if(!cleared||localStorage.getItem(prefix+id)!==null)throw Error('Incomplete removal')
  return
 }
 const token=JSON.parse(sessionStorage.getItem('token')??'null')
 if(token)localStorage.setItem(prefix+id,JSON.stringify({id,profile,token,catName,prefs,ui}))
}
export function reset(reason=''){
 try{
 const owner=sessionStorage.getItem('identity')
 for(const key of ['profile','token','contacts','blocked','prefs','identity','remember','pendingText'])sessionStorage.removeItem(key)
 for(const key of Object.keys(sessionStorage))if(key.startsWith('contacts:'))sessionStorage.removeItem(key)
 if(owner)resetCoachTab(JSON.parse(owner))
 if(reason)sessionStorage.setItem('notice',reason)
 }catch{/* Reload also clears page-only data. */}
 location.reload()
}
// Acquire before sending hello with a restored token. Release on page teardown.
export function claim(id:string,start:()=>void,deny:()=>void){
 if(!navigator.locks){start();return ()=>{}}
 let release=()=>{}
 let closed=false
 void navigator.locks.request(prefix+id,{ifAvailable:true},lock=>{
   if(closed)return
   if(!lock){deny();return}
   return new Promise<void>(resolve=>{release=resolve;start()})
 }).catch(deny)
 return ()=>{closed=true;release()}
}
