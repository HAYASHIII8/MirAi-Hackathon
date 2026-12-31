import {useRef,useState} from 'react'
import type {ClientMessage,Hearing,ServerMessage} from '../../shared'
import type {Sound,Mode} from './audio'
import type {T} from './session'

type Pause='audience'|'background'|'channel'|'disconnected'|'denied'|'device'|'unavailable'
type ListenIntent={id:number;roster:string;unlockOnly:boolean}
type Control={
 mode?:Mode;scope?:string;grant?:string;ticket?:string;roster?:string
 micId?:number;listenId?:number;listenSent?:string;seq:number;armTimer?:number;listenTimer?:number
}
// All intent is per mounted client. The session also drops messages from
// superseded sockets. Neither a state receipt nor a playback click starts input.
export function useVoice(sound:Sound,send:(m:ClientMessage)=>boolean,t:T,report:(text:string)=>void){
 const c=useRef<Control>({seq:0}).current
 const [draft,setDraft]=useState('')
 const [capturing,capture]=useState(false)
 const [mode,setMode]=useState<Mode>()
 const [listening,listen]=useState(false)
 const [joining,join]=useState(false)
 const [permitted,permit]=useState(false)
 const [reason,pause]=useState<Pause>()
 const [listenPaused,notePause]=useState(false)
 const stop=(why?:Pause)=>{
   const id=c.micId,scope=c.scope
   c.mode=undefined;c.grant=undefined;c.micId=undefined
   clearTimeout(c.armTimer)
   const heard=sound.lastInput>0
   const audio=sound.stop()
   capture(false);setMode(undefined);permit(false)
   if(id!==undefined&&scope&&why!=='disconnected')send({type:'closeMic',request:id,scope})
   pause(why)
   if(audio){
     if(!heard)report(t('录音未检测到声音，请重听或检查麦克风。','No signal in this note. Preview it or check your microphone.'))
     setDraft(audio)
   }
 }
 const unsubscribe=(notify=true,interrupted=false)=>{
   const active=c.listenId!==undefined,sent=c.listenSent
   c.ticket=undefined;c.listenId=undefined;c.listenSent=undefined
   clearTimeout(c.listenTimer)
   join(false);listen(false)
   sound.silence()
   if(sent&&notify)send({type:'listen',on:false,scope:sent,request:++c.seq})
   if(active)notePause(interrupted)
 }
 const interrupt=(why:Pause)=>{
   if(c.mode)stop(why)
   unsubscribe(why==='background',true)
   if(why==='channel')setDraft('')
   if(why==='disconnected'||why==='channel'){c.scope=undefined;c.roster=undefined}
 }
 const update=(view?:Hearing)=>{
   if(c.scope!==view?.scope){
     if(c.mode==='mic')stop('audience')
     if(c.scope)sound.silence()
     c.scope=view?.scope
   }
   const changed=c.roster!==view?.listenScope
   c.roster=view?.listenScope
   if(c.listenId===undefined)return
   // An existing playback choice may continue on the same socket and channel.
   // A new or still-pending choice never follows a changed roster.
   if((changed&&!c.ticket)||!view){
     unsubscribe(!!view,true)
     return
   }
   if(view.ticket&&view.listenRequest===c.listenId){
     c.ticket=view.ticket;clearTimeout(c.listenTimer)
     join(false);listen(true);notePause(false)
   }else if(c.ticket)unsubscribe(false,true)
 }
 const requestListen=(roster?:string):ListenIntent|undefined=>{
   if(!roster||roster!==c.roster||document.hidden||!sound.canPlay)return
   if(c.ticket)return {id:c.listenId!,roster,unlockOnly:true}
   if(c.listenId!==undefined){unsubscribe();return}
   const id=++c.seq
   c.listenId=id;join(true);notePause(false)
   c.listenTimer=window.setTimeout(()=>{
     if(c.listenId===id&&!c.ticket)unsubscribe(true,true)
   },6000)
   return {id,roster,unlockOnly:false}
 }
 const subscribe=(intent?:ListenIntent,playable=true)=>{
   if(!intent){unsubscribe();return}
   if(intent.id!==c.listenId||intent.roster!==c.roster||document.hidden)return
   if(!playable){unsubscribe(true,true);return true}
   if(!intent.unlockOnly){
     if(send({type:'listen',on:true,scope:intent.roster,request:intent.id}))c.listenSent=intent.roster
     else unsubscribe(false,true)
   }
   return true
 }
 const start=async(kind:Mode)=>{
   const generation=sound.generation+1
   const id=c.micId
   try{
     await sound.begin(kind,msg=>{
       if(msg.type==='mic'&&c.mode==='mic'&&id!==undefined&&id===c.micId&&c.grant&&!document.hidden)
        send({...msg,grant:c.grant,request:id})
     },ended=>{
       if(generation!==sound.generation)return
       if(ended)sound.device=''
       stop(ended?'device':undefined)
     })
     if(sound.stream&&generation===sound.generation)capture(true)
   }catch{
     if(generation!==sound.generation)return
     stop('denied')
   }
 }
 const record=(kind:Mode,scope?:string)=>{
   if(c.mode){stop();return}
   if(document.hidden||!sound.canRecord)return
   if(kind==='mic'&&(!sound.canLive||!c.roster||!scope||scope!==c.scope)){pause('audience');return}
   c.mode=kind;setMode(kind);pause(undefined)
   if(kind==='voice')void start(kind)
   else{
     const id=c.micId=++c.seq
     if(!c.scope||!send({type:'openMic',scope:c.scope,request:id})){stop('unavailable');return}
     c.armTimer=window.setTimeout(()=>{
       if(c.micId===id&&!c.grant)stop('unavailable')
     },6000)
   }
 }
 const armed=(m:Extract<ServerMessage,{type:'armed'}>)=>{
   if(c.mode!=='mic'||c.grant||!c.micId||c.micId!==m.request||c.scope!==m.scope||document.hidden)return
   clearTimeout(c.armTimer);c.grant=m.grant;permit(true)
   void start('mic')
 }
 const denied=(m:Extract<ServerMessage,{type:'error'}>)=>{
   if(!m.voiceCommand||m.request===undefined)return false
   if(m.voiceCommand==='listen'){
     if(c.listenId===m.request&&!c.ticket)unsubscribe(false,true)
   }else if(m.voiceCommand!=='closeMic'&&c.micId===m.request&&c.mode==='mic'){
     if(m.voiceCommand==='mic'&&!c.grant||m.voiceCommand==='openMic'&&c.grant)return true
     stop(m.code==='NO_LISTENERS'||m.code==='AUDIENCE_CHANGED'?'audience':'unavailable')
   }
   return true
 }
 const hear=(ticket:string)=>!!c.ticket&&ticket===c.ticket&&!document.hidden
 return {draft,setDraft,mode,capturing,record,listening,joining,permitted,listenPaused,requestListen,subscribe,reason,interrupt,update,armed,denied,hear}
}
