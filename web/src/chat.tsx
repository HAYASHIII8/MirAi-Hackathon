import {voiceText} from './voiceText'
import {AudioWarning} from './GroupAudio'
import {DraftReview} from './DraftReview'
import {partyTag,partyName,useHub} from './Hub'
import {useEffect,useMemo,useRef,useState} from 'react'
import type {GameState,Language,SignalTopic} from '../../shared/index.ts'
import './chat.css'
import {useComposerViewport} from './useComposerViewport'
import {Notice,returnToCase,useCopy,useReadLog,type Inbox} from './journey'
import {ChatPet,ChatHelp} from './Coach'
import {Practice} from './practice'
import {forbidden,type Session,type T} from './session'

function Levels({s,t,menu}:{s:Session;t:T;menu:Language}){
 const [levels,set]=useState(()=>s.sound.levels())
 useEffect(()=>{
   const timer=window.setInterval(()=>{
     const next=s.sound.levels()
     set(old=>old.input===next.input&&old.output===next.output?old:next)
   },80)
   return ()=>clearInterval(timer)
 },[s.sound])
 return <small data-testid="levels">
 {s.mode&&s.capturing&&(levels.input?t('麦克风有信号 · ','Mic signal · '):t('麦克风无信号 · ','No mic signal · '))}
 {s.locked?t('点击收听解锁播放','Tap Listen to enable audio'):levels.output?({zh:'近一秒有播放信号',yue:'近一秒有聲',en:'Audio in the last second',ja:'直近1秒に音声あり',ko:'지난 1초간 소리 감지'}[menu]):t('当前没有播放声音','No audio playing')}
 </small>
}

import {signalOrigin} from './signalLabel.ts'
type Draft={text:string,topic?:SignalTopic,audience:string,turn:symbol|null}
export function Chat({g,s,t,inbox,menu}:{menu:Language,g:GameState,s:Session,t:T,inbox:Inbox}){
 const c=useCopy()
 const hub=useHub()
 const ownTarget=g.players.find(p=>p.id===g.me)?.target
 const context=(topic?:import('../../shared/index.ts').SignalTopic)=>{
   const detail=ownTarget&&signalOrigin(ownTarget,topic,g.story)
   return detail?<bdi data-testid="signal-origin" lang={ownTarget}> · {detail}</bdi>:null
 }
 const {to,target}=hub
 const [drafts,setDrafts]=useState(()=>new Map<string,Draft>())
 const key=JSON.stringify([g.me,g.code,g.channel,to])
 const draft=drafts.get(key)
 const text=draft?.text??''
 const story=g.story
 const topic=story?.ribbon?{step:story.step,round:story.ribbon.round,batch:story.ribbon.batch}:undefined
 // A new local identity even on a return to the same phase. Only compare the
 // private ballot in memory. Never put it in drafts, public topics or the outbox.
 const ballot=g.phase==='reunion'?g.answerRound:undefined
 const revision=g.phase==='home'?undefined:g.party?.revision
 const turn=useMemo(()=>Symbol(),[g.me,g.code,g.channel,g.mode,g.phase,g.chapter,
   story?.step,revision,topic?.round,topic?.batch,ballot])
 // Snapshot on the first character. Editing text must not silently reassign its audience or round.
 const audience=JSON.stringify(to?[to]:[...(g.hearing?.recipients??[])].sort())
 const type=(value:string,renew=false)=>setDrafts(old=>{
  const next=new Map(old)
  const first=renew?undefined:old.get(key)
  // With no reliable ballot, require explicit review even on the initial draft.
  const origin=!renew&&g.phase==='reunion'&&!ballot?null:turn
  if(value)next.set(key,{...(first??{topic,audience,turn:origin}),text:value})
  else next.delete(key)
  return next
 })
 const composing=useRef(false)
 const imeEnter=useRef(false)
 useEffect(()=>{composing.current=false;imeEnter.current=false},[key])
 useComposerViewport()
 const box=useRef<HTMLDivElement>(null)
 useReadLog(box,to,inbox)
 const [devices,update]=useState<MediaDeviceInfo[]>([])
 useEffect(()=>{
   const refresh=()=>void navigator.mediaDevices?.enumerateDevices?.().then(list=>{
     if(!list.some(d=>d.deviceId===s.sound.device))s.sound.device=''
     if(s.sound.outputDevice&&!list.some(d=>d.deviceId===s.sound.outputDevice))
       void s.sound.selectOutput('').catch(()=>s.report(t('请重新选择扬声器','Select a speaker')))
     update(list.filter(d=>d.deviceId))
   }).catch(()=>{})
   refresh()
   navigator.mediaDevices?.addEventListener?.('devicechange',refresh)
   return ()=>navigator.mediaDevices?.removeEventListener?.('devicechange',refresh)
 },[s.mode,s.capturing,s.locked])
 const inputs=devices.filter(d=>d.kind==='audioinput')
 const outputs=devices.filter(d=>d.kind==='audiooutput')
 const listeners=g.hearing?.listeners??[]
 const words=voiceText(menu)
 const protocol=!!g.hearing?.listenScope
 const online=s.status==='online'
 const micOn=s.mode==='mic'&&s.capturing
 const roster=g.roster??g.players
 const waiting=roster.filter(p=>p.online&&g.hearing?.recipients.includes(p.id))
 const liveReady=!!(protocol&&online&&s.sound.canLive&&listeners.length&&!s.draft&&!s.mode)
 const receive=s.joining?words.joining:s.listening&&!s.locked?words.joined:s.listenPaused?words.paused:t('未收听','Not listening')
 const transmit=s.mode==='mic'?(micOn?t('已开麦','Mic live'):s.permitted?words.permission:words.pending)
   :s.mode==='voice'?(s.capturing?t('仅本机录音，尚未发送','Recording locally, not sent'):words.permission)
   :s.draft?words.draft:liveReady&&!s.reason?words.off+' · '+words.ready:words.off
 const toggleAudio=()=>{
   if(s.listening&&!s.locked){s.subscribe();return}
   void s.enable(g.hearing?.listenScope).catch(()=>s.report(t('播放未解锁，请重试','Audio locked. Retry.')))
 }
 const name=(id:string)=>s.contacts.find(c=>c.id===id)?.name??c('已离开','Left','已離開')
 const label=(id:string)=>name(id)+' '+partyTag(g,id)
 const privateText=t('私聊 · ','Private · ')
 const stale=!!to&&(!s.contacts.some(p=>p.id===to)||s.blocked.includes(to))
 const group=g.phase==='home'?c('家园群聊','Home chat','家園群組'):c('小队群聊','Party chat','小隊群組')
 const canSend=!to||!stale&&!!g.hearing?.recipients.includes(to)
 const changed=!!draft&&(draft.audience!==audience||!canSend)
 const earlier=!!draft&&draft.turn!==turn
 const busy=()=>composing.current||imeEnter.current
 function deliver(original=false){
  if(!draft||!canSend||changed||busy()||(earlier?!original||!draft.topic:original))return
  if(!text.trim()||forbidden(text)){s.report(t('请发送纯文字','Send plain text only'));return}
  if(s.send({type:'chat',text:text.trim(),topic:draft.topic,...(to?{to}:{})}))type('')
 }
 const messages=stale?[]:g.messages.filter(m=>!s.blocked.includes(m.from)&&(
   to?m.to===to||m.to===g.me&&m.from===to:!m.to))
 useEffect(()=>{if(box.current)box.current.scrollTop=box.current.scrollHeight},[messages.at(-1)?.id,messages.at(-1)?.at,to])
 return <section className="panel chat" data-private={!!to}>
 {(!to||s.pending>0)&&<small data-testid="roster">{!to&&<>{s.contacts.map(c=>((g.roster??g.players).find(p=>p.id===c.id)?.online?'● ':'○ ')+partyName(g,c.id,c.name)).join(' · ')}</>} {s.pending>0&&t('待发送 ','Pending ')+s.pending}</small>}
 <div className="mail-switch"><select aria-label={c('收件人','Recipient','收件人')} data-testid="recipient" value={to} disabled={!!s.mode||!!s.draft} onChange={e=>{target(e.target.value)}}>
 <option value="">{group}</option>
 {stale&&<option disabled value={to}>{privateText}{partyTag(g,to)}</option>}
 {s.contacts.filter(c=>c.id!==g.me&&!s.blocked.includes(c.id)).map(c=><option key={c.id} value={c.id}>{partyTag(g,c.id)} · {privateText}{name(c.id)}{inbox.count(c.id)?' • '+inbox.count(c.id):''}</option>)}</select>
 <Notice inbox={inbox}/></div>
 {to&&<div className="dm-route" data-testid="dm-route">
  <small>{g.phase==='home'?c('私聊只发文字，语音在家园',hub.page==='social'?'Text only · Home voice':'Private chat is text only. Voice in Home.','私訊只限文字，語音喺家園'):
   c('私聊只发文字，语音在小队',hub.page==='social'?'Text only · Party voice':'Private chat is text only. Voice in Party.','私訊只限文字，語音喺小隊')}</small>
  <button type="button" data-testid="back-group" onClick={()=>target('')}>{c('返回群聊','Group chat','返群組')}</button>
 </div>}
 {to&&<AudioWarning {...{s,t,menu}}/>}
 <div className="log" ref={box} aria-live="polite">{!messages.length&&<p>{t('用自己的话告诉伙伴，你发现了什么？','What did you find? Tell your partner in your own words.')}</p>}
 {messages.map((m,i)=><div className={m.from===g.me?'mine':''} key={m.id??i}><small><bdi>{m.name??name(m.from)}</bdi> <bdi className="author-tag">{partyTag(g,m.from)}</bdi>{context(m.topic)}</small>
 {m.voice&&m.id?<><button disabled={!s.sound.canPlay} onClick={()=>{s.sound.wanted=m.id!;s.send({type:'replay',id:m.id!})}}>▶ {t('语音','Voice')} · {(m.voice*0.75/32000).toFixed(1)}s</button>
 {m.from===g.me&&<button onClick={()=>s.send({type:'recall',id:m.id!})}>{t('撤回','Recall')}</button>}</>:<span>{m.text}</span>}</div>)}
 </div>
 <ChatHelp/>
 {to&&<label className="dm-recipient" data-testid="dm-recipient" htmlFor="chat-input">{privateText}<bdi>{stale?c('不可用','Unavailable','未能傳送'):name(to)}</bdi> <span>{partyTag(g,to)}</span></label>}
 <form className="row" onSubmit={e=>{e.preventDefault();deliver()}}>
 <button type="button" className="to-case" data-testid="to-case" onClick={()=>{if(hub.page==='social')hub.open('game');else returnToCase()}}>{c('返回','Back','返回')}</button>
 <ChatPet/><input key={key} id="chat-input" aria-label={to?privateText+label(to):group} disabled={stale} enterKeyHint="send" onCompositionStart={()=>composing.current=true} onCompositionEnd={()=>composing.current=false} onKeyDown={e=>{if(e.key==='Enter'&&(e.nativeEvent.isComposing||e.keyCode===229)){imeEnter.current=true;setTimeout(()=>imeEnter.current=false,0)}}} data-testid="chat" className="grow" value={stale?'':text} maxLength={300} onChange={e=>type(e.target.value)} placeholder={t('输入消息…','Message…')}/><button data-testid="send" disabled={!canSend||changed||earlier}>{t('发送','Send')}</button></form>
 {(earlier||changed)&&!stale&&<DraftReview kind="chat" menu={menu}
   origin={draft?.topic?signalOrigin(menu,draft.topic,story):undefined}
   sendOriginal={!changed&&draft?.topic?()=>deliver(true):undefined}
   edit={changed?undefined:()=>{if(!busy())type(text,true)}} clear={()=>{if(!busy())type('')}}/>}
 {!canSend&&<small role="status">{t('对方不在当前可发范围，请核对频道与屏蔽设置。','Recipient unavailable. Check the channel and block settings.')}</small>}
 {s.queued.filter(q=>q.to===to).map(q=><small key={q.nonce} data-testid="queued-text" role="status">
 {t('等待确认，重连后会重试。刷新会丢失正文。','Pending. Retries on reconnect. Reload discards text.')}{context(q.topic)} · {q.text}</small>)}
 {s.receipts.review.map(r=><div key={r.nonce} className="row" role="status" data-testid="pending-review">
 {r.status==='checking'?t('正在核对上次发送的文字…','Checking the last send…'):r.status==='changed'?
 t('原会话或成员已变，未补发上次的文字。','Chat or members changed. Previous text was not resent.'):
 <>{r.to?t('私聊 · ','Private · ')+name(r.to)+' '+partyTag(g,r.to):g.phase==='home'?t('家园群聊','Group chat'):t('小队群聊','Team chat')} · {t('上次有文字未确认，未保存正文。请核对原会话，需要时重新输入。','Unconfirmed text. No copy saved. Check the original chat and retype if needed.')}</>}
 {r.status!=='checking'&&<button data-testid="dismiss-receipt" onClick={()=>s.receipts.remove(r.nonce)}>{t('知道了','Got it')}</button>}
 </div>)}
 {!to&&<>
 <div className="voice-status" data-testid="voice-status">
 <strong>{g.phase==='home'?t('家园群聊','Group chat'):t('小队群聊 · 跨调查室','Team · across rooms')}</strong>
 <small aria-live="polite" data-testid="voice-state" style={{color:micOn?'#ffce72':'#a1ebd7'}}>{!s.sound.canPlay?t('本机不支持语音播放、录音及实时通话，请用文字。','Playback, recording and live voice unavailable here. Use text.'):
   !online?t('语音断开','Voice offline'):!protocol?words.legacy:
   <>{receive} · {s.sound.canRecord?transmit:t('可播放，无法录音或开麦。请用文字发言。','Playback only. Recording and live mic unavailable. Type instead.')}</>}</small>
 {online&&protocol&&s.sound.canLive&&<small data-testid="listeners" id="mic-listeners">
   {listeners.length?<>{micOn?words.now:t('开麦时能听到你的人','Who can hear your mic')} · {listeners.map(q=>q.name+' '+partyTag(g,q.id)).join('、')}</>:
    waiting.length?words.wait.replace('{who}',()=>waiting.map(q=>partyName(g,q.id,q.name)).join(menu==='en'?', ':'、')):words.alone}
   {!s.listening&&!s.joining&&!s.listenPaused&&!s.locked&&waiting.length>0&&<> · {words.listen}</>}
 </small>}
 <AudioWarning {...{s,t,menu}}/>
 {s.sound.canPlay&&<Levels {...{s,t,menu}}/>}
 </div>
 <div className="row" style={{alignItems:'stretch'}}>
 <button data-testid="voice" disabled={!s.sound.canRecord||s.mode==='mic'||!!s.draft} aria-pressed={s.mode==='voice'} onClick={()=>s.record('voice')}>{s.mode==='voice'?t('停止并预听','Review'):t('录语音','Record')}</button>
 <button data-testid="mic" style={liveReady?{borderColor:'#e0ad62'}:undefined} disabled={s.mode!=='mic'&&!liveReady} aria-busy={s.mode==='mic'&&!s.capturing} aria-describedby={online&&protocol&&s.sound.canLive?'mic-listeners':undefined} aria-pressed={s.mode==='mic'} onClick={()=>s.record('mic',g.hearing?.scope)}>{s.mode==='mic'?s.capturing?t('关麦','Mic off'):words.cancel:t('开麦','Mic on')}</button>
 <button data-testid="listen" style={online&&protocol&&s.sound.canPlay&&!s.listening?{borderColor:'#85dcc9'}:undefined} disabled={!s.sound.canPlay||!online||!protocol} aria-busy={s.joining} data-audio-control="" aria-pressed={s.listening&&!s.locked} onClick={toggleAudio}>{s.joining?words.cancel:s.listening&&!s.locked?t('暂停收听','Mute playback'):t('收听','Listen')}</button></div>
 <details className="chat-privacy" key={s.draft?'review':'idle'} open={!!s.draft}><summary>{c('语音与消息保留时间','Voice and message retention','語音同訊息保留時間')}</summary>
 <small>{t('每频道保留最近 50 条。已发录音最多 24 小时，可在「我的」撤回。实时通话不保存。','Last 50 per channel. Sent notes expire within 24 hours. Recall from Profile. Live calls are not saved.')}</small></details>
 {s.sound.canRecord&&inputs.length>0&&<select data-testid="mic-device" aria-label={t('麦克风','Microphone')} disabled={!!s.mode} value={s.sound.device} onChange={e=>{s.sound.device=e.target.value;update([...devices])}}>
 <option value="">{t('默认麦克风','Default microphone')}</option>{inputs.map((d,i)=><option value={d.deviceId} key={d.deviceId}>{d.label||t('麦克风','Microphone')+' '+(i+1)}</option>)}</select>}
 {outputs.length>0&&s.sound.context&&'setSinkId' in s.sound.context&&
 <select data-testid="speaker-device" aria-label={t('扬声器','Speaker')} value={s.sound.outputDevice} onChange={e=>void s.sound.selectOutput(e.target.value)
   .then(()=>update([...devices])).catch(()=>s.report(t('无法切换扬声器，请检查权限','Unable to switch speakers. Check permissions.')))}>
 <option value="">{t('默认扬声器','Default speaker')}</option>{outputs.map((d,i)=><option value={d.deviceId} key={d.deviceId}>{d.label||t('扬声器','Speaker')+' '+(i+1)}</option>)}</select>}
 {s.draft&&<>
 <small data-testid="note-audience">{t('发送给群内成员，含离线','Send to group, including offline members')} · {g.hearing?.recipients.map(id=>label(id)).join('、')||t('仅自己','Only me')}</small>
 {ownTarget&&<Practice s={s} t={t} target={ownTarget}/>}
 <div className="row"><button data-testid="preview" onClick={()=>void s.sound.play(s.draft).catch(()=>s.report(t('无法播放','Playback failed')))}>{t('重听','Preview')}</button>
 <button data-testid="cancel-note" onClick={()=>{s.sound.silence();s.setDraft('')}}>{t('取消','Cancel')}</button>
 <button data-testid="voice-send" onClick={()=>{if(s.send({type:'voice',audio:s.draft,recipients:g.hearing?.recipients}))s.setDraft('')}}>{t('发送并保存语音','Send & save voice')}</button></div></>}

 {s.sound.canRecord&&<small>{t('录音最多 10 秒','Notes up to 10s')}</small>}</>}
 </section>
}
