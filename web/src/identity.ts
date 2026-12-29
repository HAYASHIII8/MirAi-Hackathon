import type {Profile} from '../../shared/index.ts'

const prefix='mirai:traveller:'
export interface Traveller {id:string,profile:Profile,token:string,catName:string}
export function roster(){
 const people:Traveller[]=[]
 try{
   for(const k of Object.keys(localStorage).filter(k=>k.startsWith(prefix))){
     const item=JSON.parse(localStorage.getItem(k)!)
     if(item?.id&&item.profile?.name&&item.token)people.push(item)
   }
 }catch{/* Unavailable storage leaves tab-only play enabled. */}
 return people
}
export function remember(id:string,profile:Profile,catName:string,enabled:boolean){
 if(!enabled){localStorage.removeItem(prefix+id);return}
 const token=JSON.parse(sessionStorage.getItem('token')??'null')
 if(token)localStorage.setItem(prefix+id,JSON.stringify({id,profile,token,catName}))
}
export function reset(reason=''){
 for(const key of ['profile','token','contacts','blocked','prefs','identity','remember'])sessionStorage.removeItem(key)
 for(const key of Object.keys(sessionStorage))if(key.startsWith('contacts:'))sessionStorage.removeItem(key)
 if(reason)sessionStorage.setItem('notice',reason)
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
