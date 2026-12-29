import {useEffect,useRef,useState} from 'react'
import type {GameState} from '../../shared/index.ts'
import {forbidden,type Session,type T} from './session'

export function Chat({g,s,t}:{g:GameState,s:Session,t:T}){
 const [to,target]=useState('')
 const [text,type]=useState('')
 const box=useRef<HTMLDivElement>(null)
 const name=(id:string)=>s.contacts.find(c=>c.id===id)?.name??'…'
 const messages=[...g.messages,...s.notes].filter(m=>!s.blocked.includes(m.from)&&(
   'audio'in m?!to:to?m.to===to||m.to===g.me&&m.from===to:!m.to)).sort((a,b)=>a.at-b.at)
 useEffect(()=>{if(box.current)box.current.scrollTop=box.current.scrollHeight},[messages.at(-1)?.at,to])
 return <section className="panel chat">
 <select data-testid="recipient" value={to} disabled={!!s.mode} onChange={e=>{target(e.target.value);type('')}}>
 <option value="">{t('家园群聊','Group chat')}</option>
 {s.contacts.filter(c=>c.id!==g.me).map(c=><option key={c.id} value={c.id}>{t('私聊 · ','Private · ')}{c.name}</option>)}</select>
 <div className="log" ref={box} aria-live="polite">{!messages.length&&<p>{t('用自己的话告诉伙伴，你发现了什么？','What did you find? Tell your partner in your own words.')}</p>}
 {messages.map((m,i)=><div className={m.from===g.me?'mine':''} key={i}><small>{name(m.from)}</small>
 {'audio'in m?<button onClick={()=>void s.sound.play(m.audio).catch(()=>s.report(t('无法播放','Playback failed')))}>▶ {t('语音','Voice')} · {(m.audio.length*0.75/32000).toFixed(1)}s</button>:<span>{m.text}</span>}</div>)}</div>
 <form className="row" onSubmit={e=>{e.preventDefault()
 if(!text.trim()||forbidden(text)){s.report(t('请发送纯文字','Send plain text only'));return}
 if(s.send({type:'chat',text:text.trim(),...(to?{to}:{})}))type('')}}>
 <input data-testid="chat" className="grow" value={text} maxLength={300} onChange={e=>type(e.target.value)} placeholder={t('输入消息…','Message…')}/><button data-testid="send">{t('发送','Send')}</button></form>
 {!to&&<><div className="row">
 <button data-testid="voice" disabled={s.mode==='mic'} aria-pressed={s.mode==='voice'} onClick={()=>s.record('voice')}>{s.mode==='voice'?t('停止并发送','Stop & send'):t('录语音','Record')}</button>
 <button data-testid="mic" disabled={s.mode==='voice'} aria-pressed={s.mode==='mic'} onClick={()=>s.record('mic')}>{s.mode==='mic'?t('关麦','Mic off'):t('开麦','Mic on')}</button>
 <button onClick={()=>{if(s.listening)s.listen(false);else void s.sound.unlock().then(()=>s.listen(true))}}>{s.listening?t('静音','Mute'):t('收听','Listen')}</button></div>
 <small>{s.status==='online'?t('队内语音已连接','Team audio connected'):t('语音断开','Voice offline')} · PCM16 · {s.mode==='mic'?t('正在直播','Live'):t('录音最多 10 秒','Notes up to 10s')}</small></>}
 </section>
}
