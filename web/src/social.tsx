import {languages} from './Editor'
import {PracticeFlag} from './PracticeFlag'
import {memberTag,useHub} from './Hub'
import {useCopy} from './journey'
import {Sprite} from './art'
import {useState} from 'react'
import type {GameState,Preferences,Player,ClientMessage} from '../../shared/index.ts'
import type {Session,T} from './session'
type Action=Extract<ClientMessage,{type:'social'}>['action']
export function People({g,s,t}:{g:GameState,s:Session,t:T}){
 const [filter,set]=useState<Preferences & {target?:string}>({})
 const [prefs,edit]=useState<Preferences|null>(null)
 const lobby=g.phase==='lobby'
 const social=g.social
 const c=useCopy()
 const hub=useHub()
 const directory=hub.page==='social'
 const inviteOnly=directory&&hub.folder==='invites'
 const requests=social?.requests.map(p=><div className="row" key={p.id}>{p.name}
   <button data-testid="accept" onClick={()=>act(p.id,'friend')}>{t('同意好友','Accept friend')}</button>
   <button onClick={()=>act(p.id,'decline')}>{t('拒绝','Decline')}</button></div>)
 const friends=social?.friends.map(p=><div className="row hub-friend" key={p.id}>
  <b>{p.online?'●':'○'} <bdi>{p.name}</bdi> {memberTag(p.id,social?.friends??[])}</b><small>{t('好友','Friend')}</small>
  {g.phase==='home'&&!g.players.some(q=>q.id===p.id)&&g.players.length<4&&<button data-testid="invite" onClick={()=>act(p.id,'invite')}>{t('邀请','Invite')}</button>}
  {directory&&g.hearing?.recipients.includes(p.id)&&!s.mode&&!s.draft&&<button onClick={()=>{hub.target(p.id);hub.navigate('talk');hub.read(true)}}>{c('私信','Message','私訊')}</button>}
 </div>)
 const mine=g.players.find(p=>p.id===g.me)?.preferences??{}
 const act=(to:string,action:Action)=>s.send({type:'social',to,action})
 const choices={
   skill:[['beginner',t('入门','Beginner')],['intermediate',t('中级','Intermediate')],['advanced',t('进阶','Advanced')]],
   interest:[['maps',t('地图','Maps')],['trains',t('列车','Trains')],['theatre',t('剧院','Theatre')]],
   intent:[['chat',t('聊天','Chat')],['adventure',t('找搭档','Adventure')],['both',t('都可以','Both')]]
 }
 const fields=(publish:boolean)=>{
   const value=publish?prefs??mine:filter
   return (Object.keys(choices) as (keyof Preferences)[]).map((k,i)=><select key={k} data-testid={(publish?'public-':'filter-')+k} value={value[k]??''} onChange={e=>{
     const next={...value,[k]:e.target.value||undefined}
     if(publish)edit(next);else set(next)
   }}><option value="">{[t('水平','Level'),t('兴趣','Interests'),t('状态','Status')][i]}</option>
   {choices[k].map(([id,name])=><option key={id} value={id}>{name}</option>)}</select>)
 }
 const match=(p:Player)=>Object.entries(filter).every(([k,v])=>!v||v===(k==='target'?p.target:p.preferences?.[k as keyof Preferences]))
 if(inviteOnly)return <>{social?.invites.length?social.invites.map(v=>
  <div className="row" key={v.from+v.code}><b>{v.name}</b><span>{v.code}</span>
    {lobby?<button data-testid="accept-invite" onClick={()=>s.send({type:'join',code:v.code})}>{t('加入','Join')}</button>:
      <small>{c('回大厅后可加入','Join from the lobby','返大廳先可以加入')}</small>}</div>)
  :<p>{c('还没有家园邀请','No home invitations yet','未有家園邀請')}</p>}
  {!lobby&&!!social?.invites.length&&<button onClick={()=>s.send({type:'switchHome',code:null})}>{t('回大厅','Lobby')}</button>}
 </>;
 return <>
 {directory&&<>{requests}{friends}{!friends?.length&&<p>{c('还没有好友。向旅人打个招呼吧。','No friends yet. Say hi to a traveller.','未有好友，同旅人打聲招呼啦。')}</p>}
 <h3>{lobby?c('大厅旅人','Travellers in the lobby','大廳旅人'):c('同行伙伴','Here with you','同行拍檔')}</h3></>}
 {lobby&&social&&<details><summary>{t('找搭档 · 筛选在线旅人','Find partners · Online filters')}</summary>
 <div className="row">{filter.target&&<PracticeFlag lang={filter.target as Player['target']}/>}<select value={filter.target??''} onChange={e=>set({...filter,target:e.target.value})}><option value="">{t('想练习的语言','Language to practise')}</option>{languages}</select>{fields(false)}</div>
 <p>{t('可选公开资料，留空不公开','Optional public profile. Leave blank to hide.')}</p>
 <div className="row">{fields(true)}<button onClick={()=>s.send({type:'preferences',preferences:prefs??mine})}>{t('保存','Save')}</button></div></details>}
 {g.players.filter(p=>!lobby||match(p)||p.id===g.me).map(p=>{
 const blocked=social?.blocked.includes(p.id)??s.blocked.includes(p.id)
 const friend=social?.friends.some(f=>f.id===p.id)
 return <div className="row member" key={p.id}><Sprite n={p.avatar} look={p.look}/><b>{p.name}</b><small>{p.country} · <PracticeFlag lang={p.target}/> {p.id===g.hostId?t('房主','Host'):''} {!p.online?'○':g.prepared.includes(p.id)?'✓':'●'}</small>
 {lobby&&p.preferences&&<small>{(Object.keys(choices) as (keyof Preferences)[]).map(k=>choices[k].find(c=>c[0]===p.preferences?.[k])?.[1]).filter(Boolean).join(' · ')}</small>}
 {p.id!==g.me&&<details><summary>{t('互动','Actions')}</summary>
 {social&&!blocked&&!friend&&<button data-testid="friend" disabled={social.sent.includes(p.id)} onClick={()=>act(p.id,'friend')}>{social.sent.includes(p.id)?t('已申请','Sent'):t('打招呼 · 加好友','Say hi · Add friend')}</button>}
 <button onClick={()=>social?act(p.id,blocked?'unblock':'block'):s.toggle(p.id)}>{blocked?t('取消屏蔽','Unblock'):t('屏蔽','Block')}</button>
 {social&&<button onClick={()=>act(p.id,'report')}>{t('本地举报','Report locally')}</button>}</details>}</div>})}
 {!directory&&<>{requests}{friends}</>}
 {!directory&&lobby&&social?.invites.map(v=><button key={v.from+v.code} data-testid="accept-invite" onClick={()=>s.send({type:'join',code:v.code})}>{t('加入','Join')} · {v.name} · {v.code}</button>)}
 {social?.blocked.map((id,i)=><button key={id} onClick={()=>act(id,'unblock')}>{t('解除屏蔽','Unblock')} #{i+1}</button>)}
 </>
}
