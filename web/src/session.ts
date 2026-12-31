import {useEffect,useRef,useState} from 'react'
import {caseScoped} from '../../shared/cases'
import type {ClientMessage,GameState,Profile,ServerMessage} from '../../shared/index.ts'
import {SwitchReceipt} from './switchReceipt'
import {claim,reset} from './identity'
import {Sound} from './audio'
import {groupKey,usePending} from './pending'
import {useVoice} from './voice-control'

export const forbidden=(s:string)=>/(?:data\s*:|blob:|image\/|<\s*(?:img|svg|picture)|!\[.*?\]\(|iVBORw0KG|\/9j\/|R0lGOD|UklGR.{6}XRUJQ|\.(?:jpe?g|png|gif|webp|avif|svg|bmp|heic)\b|\/\/|www\.|[a-z0-9-]+\.[a-z]{2,}\b|(?:https?|ftp|javascript)\s*:|[a-z0-9+/]{80}|[\x00-\x08\x0b-\x1f\x7f])/i.test(s)
export type T=(zh:string,en:string)=>string
// Storage may be denied in embedded/private tabs. Never send a second hello
// without the original identity when a transport reconnects in the same page.
const ephemeral=new Map<string,unknown>()
export function read<V>(key:string,initial:V):V{
 if(ephemeral.has(key))return ephemeral.get(key) as V
 try{return JSON.parse(sessionStorage.getItem(key)??'null')??initial}catch{return initial}
}
export function save(key:string,value:unknown){
 try{sessionStorage.setItem(key,JSON.stringify(value));ephemeral.delete(key)}
 catch{ephemeral.set(key,value)}
}
type Contact=Pick<Profile,'name'|'country'|'target'> & {id:string}
export function useSession(profile:Profile|null,translate:T){
  const menu=useRef(translate)
  menu.current=translate
  const t:T=(zh,en)=>menu.current(zh,en)
  const [state,setState]=useState<GameState>()
  const [clerk,setClerk]=useState<{walk:number}>()
  const [switchTime,stampSwitch]=useState<number|null>(null)
  const [status,setStatus]=useState<'connecting'|'offline'|'online'>('connecting')
  const [error,report]=useState('')
  const [hint,setHint]=useState('')
  const [sentNotes,setSentNotes]=useState<Extract<ServerMessage,{type:'myVoice'}>>()
  const [pending,count]=useState(0)
  const [locked,lock]=useState(true)
  const outbox=useRef(new Map<string,{data:string,room:string,sent:number}>())
  const current=useRef('')
  const receipts=usePending()
  const [queued,setQueued]=useState<{nonce:string;to:string;text:string;topic?:import('../../shared/index.ts').SignalTopic}[]>([])
  const ready=useRef(false)
  const flush=()=>{
    const ws=socket.current
    if(!ready.current||ws?.readyState!==1||ws.bufferedAmount>64000)return
    const first=outbox.current.values().next().value
    if(first&&Date.now()-first.sent>4500){
      if(first.room&&first.room!==current.current)return
      first.sent=Date.now()
      ws.send(first.data)
    }
  }
  const settle=(nonce:string)=>{
    receipts.remove(nonce)
    setQueued(q=>q.filter(item=>item.nonce!==nonce))
    outbox.current.delete(nonce);count(outbox.current.size)
  }
  const [blocked,block]=useState<string[]>(read('blocked',[]))
  const [contacts,setContacts]=useState<Contact[]>([])
  const translator=useRef(t);translator.current=t
  const latest=useRef(profile); latest.current=profile
  const socket=useRef<WebSocket|null>(null)
  const muted=useRef({blocked})
  muted.current={blocked}
  const [sound]=useState(()=>new Sound())
  const me=useRef('')
  const send=(m:ClientMessage):boolean=>{
    if(['switchHome','leave','retreat','board','start','home'].includes(m.type))voice.interrupt('background')
    const ws=socket.current
    if((m.type==='chat'||m.type==='voice')&&(!current.current||state?.channel!==current.current)){
      report(t('频道变化，已取消待发消息','Channel changed. Pending messages cancelled.'))
      return false
    }
    if(m.type==='recall'||m.type==='chat'||m.type==='voice'){
      if(outbox.current.size>=16){report(t('待发送队列已满','Outbox full'));return false}
      const nonce=m.type==='recall'?m.id:Array.from(crypto.getRandomValues(new Uint32Array(4))).join('-')
      const room=m.type==='recall'?'':current.current
      // Freeze the topic in the outgoing frame, including retries after reconnect.
      const story=state?.story
      if((m.type==='chat'||m.type==='voice')&&!m.topic&&story?.ribbon)m={...m,topic:{
        step:story.step,round:story.ribbon.round,batch:story.ribbon.batch}}
      if(m.type==='chat'){
        if(!state)return false
        const to=m.to??'',recipients=state.hearing?.recipients??[]
        if(!to)m={...m,recipients}
        receipts.add({nonce,channel:room,me:state.me,to,group:to?'':groupKey(recipients)})
        const text=m.text
        const topic=m.topic
        setQueued(q=>[...q,{nonce,to,text,topic}])
      }
      outbox.current.set(nonce,{room,data:JSON.stringify(m.type==='recall'?m:{...m,nonce,channel:room}),sent:0})
      count(outbox.current.size);flush();return true
    }
    if(m.type==='move'&&ready.current&&ws?.readyState===1&&ws.bufferedAmount<450000)
      setState(g=>g&&{...g,players:g.players.map(p=>p.id===g.me?{...p,x:m.x,y:m.y}:p)})
    if(m.type==='mic'&&(ws?.bufferedAmount??0)>32000)return false
    if((m.type!=='hello'&&!ready.current)||ws?.readyState!==1||ws.bufferedAmount>450000){report(t('网络不稳，请重试','Connection slow. Try again.'));return false}
    const epoch=state?.cases?.epoch
    ws.send(JSON.stringify(epoch&&caseScoped(m.type)?{...m,caseEpoch:epoch}:m))
    return true
  }
  const voice=useVoice(sound,send,t,report)
  useEffect(()=>{
    if(!profile)return
    let disposed=false,timer=0,tries=0,key='',receiptKey=''
    const warn=(e:BeforeUnloadEvent)=>{
      if(!outbox.current.size)return
      e.preventDefault();e.returnValue=true
    }
    window.addEventListener('beforeunload',warn)
    let release=()=>{}
    const busy=()=>reset(t('角色已在其他标签页使用','Character already active in another tab'))
    const resume=(event?:Event)=>{
      if(!sound.canPlay||document.hidden||event?.target instanceof Element&&event.target.closest('[data-audio-control]'))return
      void sound.unlock().then(ctx=>{lock(ctx.state!=='running');ctx.onstatechange=()=>lock(ctx.state!=='running')}).catch(()=>lock(true))
    }
    let checkSocket=()=>{}
    const recover=()=>{if(sound.context)resume()}
    const background=()=>voice.interrupt('background')
    const foreground=()=>{if(document.hidden)background();else{recover();checkSocket()}}
    window.addEventListener('blur',background)
    document.addEventListener('freeze',background)
    window.addEventListener('pagehide',background)
    document.addEventListener('pointerdown',resume)
    document.addEventListener('keydown',resume)
    document.addEventListener('visibilitychange',foreground)
    window.addEventListener('online',foreground)
    window.addEventListener('pageshow',foreground)
    recover()
    window.addEventListener('focus',recover)
    window.visualViewport?.addEventListener('resize',recover)
    const retry=window.setInterval(flush,180)
    const cleanup=window.setInterval(receipts.expire,30000)
    function connect(){
      const ws=new WebSocket((location.protocol==='https:'?'wss://':'ws://')+location.host+'/ws')
      socket.current=ws
      const receipt=new SwitchReceipt()
      const positions=new Map<string,{x:number,y:number}&import('../../shared/index.ts').MotionSample>()
      let frame=0,last=Date.now()
      const timeout=window.setTimeout(()=>disconnect(),9000)
      checkSocket=()=>{
        if(Date.now()-last>35000)disconnect()
        else if(ws.readyState===1)ws.send('{"type":"ping"}')
      }
      const heartbeat=window.setInterval(checkSocket,10000)
      ws.onopen=()=>send({type:'hello',delta:true,profile:latest.current!,token:read('token',undefined)})
      ws.onmessage=e=>{
        const t=translator.current
        if(disposed||ws!==socket.current)return
        last=Date.now()
        const m:ServerMessage=JSON.parse(e.data)
        switch(m.type){
          case 'timeline':{
            const {entry,expired}=m
            setState(g=>{
              if(!g||g.channel!==m.channel)return g
              const messages=g.messages.filter(row=>row.id!==expired)
              if(entry&&!messages.some(row=>row.id===entry.id))messages.push(entry)
              return {...g,messages}
            })
            break
          }
          case 'position':
            if(m.id===me.current)break
            if((positions.get(m.id)?.serial??-1)>(m.serial??Infinity))break
            positions.set(m.id,{x:m.x,y:m.y,serial:m.serial,facing:m.facing})
            if(!frame)frame=requestAnimationFrame(()=>{
              frame=0
              const updates=new Map(positions)
              positions.clear()
              setState(g=>g&&{...g,players:g.players.map(p=>updates.has(p.id)&&(updates.get(p.id)?.serial??Infinity)>(p.serial??-1)?{...p,...updates.get(p.id)}:p)})
            })
            break
          case 'probe':
            if(ws.readyState===1)ws.send(JSON.stringify({type:'read',mark:m.mark}))
            break
          case 'myVoice':setSentNotes(m);break
          case 'armed':voice.armed(m);break
          case 'textReceipts':
            if(m.channel===current.current)receipts.reconcile(m.channel,m.confirmed)
            break
          case 'ack':{
            if(outbox.current.get(m.nonce)?.room==='')send({type:'myVoice',offset:0})
            settle(m.nonce);break
          }
          case 'welcome':
            if(!read('identity',''))release=claim(m.id,()=>{},busy)
            save('identity',m.id);save('token',m.token);me.current=m.id;break
          case 'state':{
            const update=receipt.accept(m.state,performance.now(),!document.hidden)
            if(!update)break
            stampSwitch(update.at)
            clearTimeout(timeout);tries=0;setStatus('online')
            positions.clear()
            const s=m.state
            const viewKey=[s.channel,s.code,s.phase,s.chapter,s.story?.step,s.party?.revision,s.post?.round?.id,s.post?.round?.stage].join('/')
            if(key!==viewKey){key=viewKey;setHint('');report('')}
            if(current.current!==(s.channel??'')){
              current.current=s.channel??''
              const before=outbox.current.size
              for(const [key,item] of outbox.current)if(item.room)settle(key)
              if(before!==outbox.current.size){count(outbox.current.size);report(t('频道变化，已取消待发消息','Channel changed. Pending messages cancelled.'))}
              voice.interrupt('channel')
            }
            const checkKey=JSON.stringify([s.me,s.channel,s.hearing?.recipients])
            if(receiptKey!==checkKey){
              receiptKey=checkKey
              receipts.restore(s,outbox.current,ws)
            }
            voice.update(s.hearing)
            sound.reconcile(new Set(s.messages.flatMap(m=>m.id&&m.voice?[m.id]:[])))
            if(s.social)block(s.social.blocked)
            ready.current=true
            flush()
            setContacts(s.squad??s.roster??s.players)
            setState(s)
            break
          }
          case 'clerk':setClerk({walk:m.walk});break
          case 'hint':setHint(m.text);break
          case 'error':
            if(voice.denied(m)||!m.nonce&&['MIC_CLOSED','NO_LISTENERS','AUDIENCE_CHANGED'].includes(m.code))break
            if(m.nonce&&!['RATE_LIMIT','INTERNAL'].includes(m.code))settle(m.nonce)
            if(m.code==='INVALID_TOKEN'){
              // A stale replica or a restored server may temporarily reject a
              // valid traveller. Only the user can forget a remembered role.
              reset(t('本次连接无法恢复角色，请检查服务地址和存档后重试','Cannot restore on this server. Check the address and save, then retry.'))
              return
            }

            report(({
              AUDIENCE_CHANGED:t('听众已变化，请核对后再操作。','Audience changed. Check the list and retry.'),
              MIC_CLOSED:t('已关麦，继续发言请重新开麦。','Mic off. Turn it on again to speak.'),
              NO_LISTENERS:t('暂无收听者，可先打字。','No listeners. You can type instead.'),
              IN_PROGRESS:t('先完成进行中的冒险并回家。','Finish your active adventure and return home first.'),
              WRONG_ANSWER:t('密码不对，请再核对线索。','Incorrect code. Check both clues.'),
              STORY_COMPLETE:t('本小队已完成四章，试试动态案件。','Story finished. Try a dynamic case.'),
              TRANSLATION_MISSING:t('本案缺少译文，请换案。','Translation unavailable. Choose another case.'),
              INSPECT_FIRST:t('请先调查本房的线索。','Inspect your clue first.'),
              IMAGE_FORBIDDEN:t('禁止图片和附件。','Images and attachments are not allowed.'),
              WRONG_BUTTON:t('请再核对开关图案。','Check the switch symbol.'),
              INCOMPATIBLE_TEAM:t('本案不支持当前分组，请尝试双人组队。','This team is incompatible. Try a pair.'),
              INVALID_CODE:t('请检查房间码','Check the room code'),
              COUNTRY_LIMIT:t('最多三个国家','Up to three countries'),
              NOT_FOUND:t('未找到家园','Home not found'),
              RATE_LIMIT:t('请稍等再试','Slow down and retry'),
              SEAT_RESERVED:t('该位置已保留或已重连','Seat reserved or already reconnected'),
              HOME_FULL:t('家园已满，请等空位或请房主检查掉线席位','Home full. Wait or ask the host about offline seats.'),
              TOO_FAR:t('走近好友再邀请','Move closer to invite'),
              LAYOUT_CHANGED:t('伙伴刚调整了房间，请重新选位置','Layout changed. Select a spot again.'),
              NO_SPACE:t('位置被占、越界或无法撤销','Occupied, out of bounds or undo unavailable'),
              POST_BUSY:t('请先收好来信','Put the letter away first'),
              POST_CHANGED:t('来信已更新，请重新查看','The letter changed. Check again.'),
              POST_AWAY:t('同伴暂离，可等候或收起','A partner is offline. Wait or put the letter away.'),
              WAIT_READY:t('等大家准备好再出发','Wait until everyone is ready'),
              DEPARTURE_CHANGED:t('同行名单已变，请重新确认','Party changed. Check the list again.'),
              WAIT_DISCOVERY:t('等大家查看标记','Wait for everyone to inspect the sign'),
              STALE_STEP:t('队伍已更新，请核对记录','Team changed. Recheck your note.'),
              NEED_PLAYERS:t('需要至少两位玩家','At least two players required')
            } as Record<string,string>)[m.code]??t('当前无法执行该操作。','Action unavailable.'))
            break
          case 'voice':
            if(muted.current.blocked.includes(m.from))break
            void sound.receive(m.id,m.audio).catch(()=>report(t('无法播放','Playback failed')))
            break
          case 'mic': if(voice.hear(m.ticket)&&!muted.current.blocked.includes(m.from)){
            if(sound.context?.state!=='running'){lock(true);break}
            void sound.play(m.audio,m.from).catch(()=>lock(true))
          }
        }
      }
      ws.onclose=event=>disconnect(event.code)
      function disconnect(code?:number){
        clearTimeout(timeout);clearInterval(heartbeat);cancelAnimationFrame(frame)
        ws.onopen=ws.onmessage=ws.onclose=null
        if(ws.readyState<2)ws.close()
        if(disposed||ws!==socket.current)return
        socket.current=null;stampSwitch(null)
        checkSocket=()=>{}
        ready.current=false;receiptKey=''
        for(const item of outbox.current.values())item.sent=0
        voice.interrupt('disconnected');setStatus('offline')
        if(code===4001){
          busy()
          return
        }
        timer=window.setTimeout(connect,Math.min(8000,500*2**tries++))
      }
    }
    const id=read('identity','')
    if(id&&!read('token',''))reset(t('标签页缺少凭据，请重新选择已记住的角色','Missing tab credentials. Choose a remembered character again.'))
    else if(id)release=claim(id,connect,busy)
    else connect()
    return ()=>{
      clearInterval(retry);clearInterval(cleanup)
      window.removeEventListener('beforeunload',warn)
      document.removeEventListener('pointerdown',resume)
      document.removeEventListener('keydown',resume)
      document.removeEventListener('visibilitychange',foreground)
      window.removeEventListener('online',foreground)
      window.removeEventListener('pageshow',foreground)
      window.removeEventListener('focus',recover)
      window.removeEventListener('blur',background)
      document.removeEventListener('freeze',background)
      window.removeEventListener('pagehide',background)
      window.visualViewport?.removeEventListener('resize',recover)
      disposed=true;voice.interrupt('disconnected');release();clearTimeout(timer);socket.current?.close();sound.dispose();setState(undefined);setStatus('connecting')}
  },[!!profile,sound])
  return {state,clerk,switchTime,status,error,report,send,hint,sentNotes,pending,queued,receipts,locked,sound,contacts,blocked,...voice,
    enable:async(scope?:string)=>{
      const request=voice.requestListen(scope)
      if(!request)return
      try{
        const ctx=await sound.unlock()
        lock(ctx.state!=='running')
        ctx.onstatechange=()=>lock(ctx.state!=='running')
        if(voice.subscribe(request,ctx.state==='running')&&ctx.state==='running'){
          report(old=>old===t('播放未解锁，请重试','Audio locked. Retry.')?'':old)
        }
      }catch(e){if(voice.subscribe(request,false))throw e}
    },
    toggle:(id:string)=>{const next=blocked.includes(id)?blocked.filter(i=>i!==id):[...blocked,id];block(next);save('blocked',next)}}
}
export type Session=ReturnType<typeof useSession>
