import {useEffect,useRef,useState} from 'react'
import type {ClientMessage,GameState,Profile,ServerMessage} from '../../shared/index.ts'
import {claim,remember,reset} from './identity'
import {Sound,type Mode} from './audio'

export const forbidden=(s:string)=>/(?:data\s*:|blob:|image\/|<\s*(?:img|svg|picture)|!\[.*?\]\(|iVBORw0KG|\/9j\/|R0lGOD|UklGR.{6}XRUJQ|\.(?:jpe?g|png|gif|webp|avif|svg|bmp|heic)\b|\/\/|www\.|[a-z0-9-]+\.[a-z]{2,}\b|(?:https?|ftp|javascript)\s*:|[a-z0-9+/]{80}|[\x00-\x08\x0b-\x1f\x7f])/i.test(s)
export type T=(zh:string,en:string)=>string
export const read=<V,>(key:string,initial:V):V=>JSON.parse(sessionStorage.getItem(key)??'null')??initial
export const save=(key:string,value:unknown)=>sessionStorage.setItem(key,JSON.stringify(value))
type Note={from:string,audio:string,at:number}
type Contact=Pick<Profile,'name'|'country'|'target'> & {id:string}
export function useSession(profile:Profile|null,t:T){
  const [state,setState]=useState<GameState>()
  const [status,setStatus]=useState<'connecting'|'offline'|'online'>('connecting')
  const [error,report]=useState('')
  const [hint,setHint]=useState('')
  const [notes,setNotes]=useState<Note[]>([])
  const [mode,setMode]=useState<Mode>()
  const [listening,listen]=useState(true)
  const [blocked,block]=useState<string[]>(read('blocked',[]))
  const [contacts,setContacts]=useState<Contact[]>([])
  const socket=useRef<WebSocket|null>(null)
  const muted=useRef({listening,blocked})
  muted.current={listening,blocked}
  const [sound]=useState(()=>new Sound())
  const me=useRef('')
  const send=(m:ClientMessage)=>{
    const ws=socket.current
    if(ws?.readyState!==1||ws.bufferedAmount>450000){report(t('网络不稳，请重试','Connection slow. Try again.'));return false}
    ws.send(JSON.stringify(m))
    return true
  }
  const note=(from:string,audio:string)=>setNotes(n=>[...n.slice(-11),{from,audio,at:Date.now()}])
  const stop=()=>{
    const audio=sound.stop()
    setMode(undefined)
    if(audio&&send({type:'voice',audio}))note(me.current,audio)
  }
  const record=async(kind:Mode)=>{
    if(mode){stop();return}
    setMode(kind)
    try{await sound.begin(kind,send,stop)}
    catch{sound.stop();setMode(undefined);report(t('无法开启麦克风。请检查权限与安全连接，仍可打字。','Mic unavailable. Check permission and secure context, or type instead.'))}
  }
  useEffect(()=>{
    if(!profile)return
    let disposed=false,channel=false,timer=0,tries=0,key='',code:string|null=null
    let release=()=>{}
    const busy=()=>reset(t('角色已在其他标签页使用','Character already active in another tab'))
    function connect(){
      const ws=new WebSocket((location.protocol==='https:'?'wss://':'ws://')+location.host+'/ws')
      socket.current=ws
      const timeout=window.setTimeout(()=>ws.close(),9000)
      ws.onopen=()=>send({type:'hello',profile:profile!,token:read('token',undefined)})
      ws.onmessage=e=>{
        if(disposed)return
        const m:ServerMessage=JSON.parse(e.data)
        switch(m.type){
          case 'welcome':
            if(!read('identity',''))release=claim(m.id,()=>{},busy)
            save('identity',m.id);save('token',m.token);me.current=m.id;break
          case 'state':{
            clearTimeout(timeout);tries=0;setStatus('online')
            const s=m.state
            if(key!==s.code+s.phase+s.chapter+':'+s.story?.step){key=s.code+s.phase+s.chapter+':'+s.story?.step;setHint('');report('')}
            if(code!==s.code||channel!==Boolean(s.code&&s.phase!=='home')){
              channel=Boolean(s.code&&s.phase!=='home')
              code=s.code;setNotes([]);sound.stop();setMode(undefined)
            }
            if(s.social)block(s.social.blocked)
            if(code&&s.phase!=='split')save('contacts:'+code,{code,list:s.players.map(({name,country,target,id})=>({name,country,target,id}))})
            const book=read<{code:string|null,list:Contact[]}>('contacts:'+code,{code:null,list:[]})
            setContacts(book.code===code?book.list:[])
            setState(s)
            break
          }
          case 'hint':setHint(m.text);break
          case 'error':
            if(m.code==='INVALID_TOKEN'){
              const id=read('identity','')
              if(id)remember(id,profile!,'',false)
              reset(t('存档凭据已失效，请重新选择角色','Session expired. Choose a new character.'))
              return
            }

            report(({
              WRONG_ANSWER:t('密码不对，请再核对线索。','Incorrect code. Check both clues.'),
              STORY_COMPLETE:t('本小队已完成四章，试试动态案件。','Story finished. Try a dynamic case.'),
              WRONG_BUTTON:t('请再核对开关图案。','Check the switch symbol.'),
              INCOMPATIBLE_TEAM:t('本案不支持当前分组，请尝试双人组队。','This team is incompatible. Try a pair.'),
              INVALID_CODE:t('请检查房间码','Check the room code'),
              COUNTRY_LIMIT:t('最多三个国家','Up to three countries'),
              NOT_FOUND:t('未找到家园','Home not found'),
              RATE_LIMIT:t('请稍等再试','Slow down and retry'),
              NEED_PLAYERS:t('需要至少两位玩家','At least two players required')
            } as Record<string,string>)[m.code]??m.message+' · '+m.code)
            break
          case 'voice': if(!muted.current.blocked.includes(m.from))note(m.from,m.audio);break
          case 'mic': if(muted.current.listening&&!muted.current.blocked.includes(m.from)){
            if(sound.context?.state!=='running'){listen(false);break}
            void sound.play(m.audio,m.from).catch(()=>listen(false))
          }
        }
      }
      ws.onclose=event=>{
        clearTimeout(timeout)
        if(disposed)return
        sound.stop();setMode(undefined);setStatus('offline')
        if(event.code===4001){
          busy()
          return
        }
        timer=window.setTimeout(connect,Math.min(8000,500*2**tries++))
      }
    }
    const id=read('identity','')
    if(id)release=claim(id,connect,busy)
    else connect()
    return ()=>{disposed=true;release();clearTimeout(timer);socket.current?.close();sound.dispose();setState(undefined);setStatus('connecting')}
  },[profile,sound])
  return {state,status,error,report,send,hint,notes,mode,record,sound,contacts,listening,listen,blocked,
    toggle:(id:string)=>{const next=blocked.includes(id)?blocked.filter(i=>i!==id):[...blocked,id];block(next);save('blocked',next)}}
}
export type Session=ReturnType<typeof useSession>
