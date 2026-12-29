import {useEffect,useState} from 'react'
import {createRoot} from 'react-dom/client'
import type {Profile} from '../../shared/index.ts'
import {Sprite,Backdrop} from './art'
import {forbidden,read,save,useSession,type T} from './session'
import {remember,reset,roster} from './identity'
import {World} from './world'
import './style.css'

const initial:Profile={name:'',avatar:0,cat:0,country:'CN',target:'zh'}
const defaults={catName:'',native:'',fluent:'',level:'',interest:'',goal:'',style:'',support:'1'}
export type Prefs=typeof defaults
const cats=['豆豆','雪团','味噌','墨点']
export const catName=(p:Profile,prefs:Prefs,t:T)=>prefs.catName||t(cats[p.cat],['Bean','Snow','Miso','Ink'][p.cat])
function Preferences({prefs,change,t}:{prefs:Prefs,change:(p:Prefs)=>void,t:T}){
 const labels={catName:t('猫咪昵称','Cat name'),native:t('母语','Native language'),fluent:t('熟练语言','Fluent languages'),level:t('水平','Level'),interest:t('兴趣','Interests'),goal:t('学习目标','Goal'),style:t('游戏偏好','Play style'),support:t('辅助强度 1–3','Support 1–3')}
 return <div className="fields">{(Object.keys(labels) as (keyof Prefs)[]).map(k=><label key={k}>{labels[k]}
 <input value={prefs[k]} maxLength={k==='support'?1:20} onChange={e=>{const v=e.target.value;if(!forbidden(v)&&(k!=='support'||/^[123]?$/.test(v)))change({...prefs,[k]:v})}}/></label>)}</div>
}
function App(){
 const [profile,login]=useState<Profile|null>(()=>read('profile',null))
 const [p,edit]=useState(profile??initial)
 const [prefs,change]=useState<Prefs>(()=>read('prefs',defaults))
 const [mine,show]=useState(false)
 const t:T=(zh,en)=>p.target==='zh'?zh:en
 const s=useSession(profile,t)
 const reject=()=>s.report(t('只接受纯文字，不支持图片、附件或链接。','Plain text only. Images, files and links are blocked.'))
 const [keep,setKeep]=useState(read('remember',false))
 const [people,list]=useState(roster)
 const id=s.state?.me
 const exit=()=>reset()
 useEffect(()=>{
   const message=sessionStorage.getItem('notice')
   if(message){sessionStorage.removeItem('notice');s.report(message)}
   const update=()=>list(roster())
   window.addEventListener('storage',update)
   return()=>window.removeEventListener('storage',update)
 },[])
 useEffect(()=>{
   save('remember',keep)
   if(id&&profile)try{remember(id,profile,prefs.catName,keep)}catch{if(keep){setKeep(false);s.report(t('本机存储不可用','Storage unavailable'))}}
 },[id,profile,keep,prefs.catName])
 const optIn=navigator.locks&&<label className="row"><input style={{width:'auto'}} type="checkbox" data-testid="remember" checked={keep} onChange={e=>setKeep(e.target.checked)}/>{t('本机记住此角色 · 限私人设备','Remember on this private device')}</label>
 useEffect(()=>{document.documentElement.lang=p.target;document.title=t('MirAi · 夜行列车','MirAi · Night Express')},[p.target])
 useEffect(()=>{save('prefs',prefs)},[prefs])
 useEffect(()=>{if(!s.error)return;const timer=setTimeout(()=>s.report(''),5300);return()=>clearTimeout(timer)},[s.error])
 const settings=<Preferences {...{prefs,change,t}}/>
 return <main data-phase={s.state?.phase??'setup'} onPasteCapture={e=>{if(e.clipboardData.files.length||forbidden(e.clipboardData.getData('text'))){e.preventDefault();reject()}}} onDropCapture={e=>{e.preventDefault();reject()}} onDragOver={e=>e.preventDefault()}>
 <header><strong><i>✦</i> MirAi</strong><span>{t('夜行列车','Night Express')}</span><div className="grow"/>
 {profile?<><small className={s.status}>{s.status==='online'?t('● 已连接','● Online'):s.status==='offline'?t('○ 正在重连','○ Reconnecting'):t('连接中…','Connecting…')}</small>
 <button onClick={()=>show(!mine)}>{t('我的','Profile')} · {p.name}</button></>:<button onClick={()=>edit({...p,target:p.target==='zh'?'en':'zh'})}>{t('English','中文')}</button>}</header>
 {s.error&&<button role="alert" onClick={()=>s.report('')}>{s.error} ×</button>}
 {mine&&<section className="panel"><h2>{p.name} · {p.country} → {p.target.toUpperCase()} / {catName(p,prefs,t)}</h2>{settings}{optIn}<button onClick={()=>show(false)}>{t('收起 · 仅本标签页','Close · This tab only')}</button>
 {(!s.state||s.state.phase==='lobby')&&<button onClick={exit}>{t('切换角色','Change character')}</button>}</section>}
 {!profile?<div className="layout intro">
 <article><div className="headline"><small>✦　{t('双人至四人 · 语言冒险','2–4 players · Language adventure')}</small>
 <h1>{t('下一站，和你一起。','Next stop, together.')}</h1>
 <p>{t('各自读懂一条线索，一起解开午夜列车的秘密。','Two clues, two voices. Uncover the secret of the midnight train.')}</p></div>
 <div className="scene preview"><Backdrop phase="lobby"/><div className="sample"><Sprite n={p.avatar}/><Sprite cat n={p.cat}/></div></div></article>
 <form className="panel setup" onSubmit={e=>{e.preventDefault();if(!p.name.trim()||forbidden(p.name)){reject();return}
 const next={...p,name:p.name.trim()};save('profile',next);login(next);void s.sound.unlock().catch(()=>s.listen(false))}}>
 {people.map(record=><div key={record.id} className="row"><button type="button" data-testid="restore" onClick={()=>{
   const {profile,token,id,catName}=record
   save('token',token);save('identity',id);save('profile',profile)
   setKeep(true);change({...defaults,catName});edit(profile);login(profile)
   void s.sound.unlock().catch(()=>s.listen(false))
 }}><b>{t('继续','Resume')} · {record.profile.name}</b> · {record.profile.target.toUpperCase()}</button>
 <button type="button" onClick={()=>{remember(record.id,record.profile,'',false);list(roster())}}>{t('忘记','Forget')}</button></div>)}
 <small>01 / {t('旅人档案','Traveller pass')}</small>
 <label>{t('昵称','Nickname')}<input required data-testid="name" maxLength={24} placeholder={t('怎么称呼你？','Your name')} value={p.name} onChange={e=>edit({...p,name:e.target.value})}/></label>
 <div className="fields"><label>{t('国家','Country')}<select data-testid="country" value={p.country} onChange={e=>edit({...p,country:e.target.value})}>{['CN','GB','US','JP','KR','FR','DE','CA','AU','SG','ES','IT','IN','BR','MX','NZ','TH','MY','ID','VN','RU'].map(c=><option key={c} value={c}>{new Intl.DisplayNames([p.target],{type:'region'}).of(c)}</option>)}</select></label>
 <label>{t('目标语言','Learning')}<select data-testid="target" value={p.target} onChange={e=>edit({...p,target:e.target.value as Profile['target']})}><option value="zh">中文</option><option value="en">English</option></select></label></div>
 {(['avatar','cat'] as const).map(k=><div key={k}>{k==='cat'?t('我的猫咪','My cat')+' · '+catName(p,prefs,t):t('选择角色','Character')}
 <div className="picks">{[0,1,2,3].map(n=><button type="button" key={n} data-testid={k+'-'+n} aria-pressed={p[k]===n} aria-label={(k==='cat'?t('猫','Cat'):t('角色','Character'))+(n+1)} onClick={()=>edit({...p,[k]:n})}><Sprite n={n} cat={k==='cat'}/></button>)}</div></div>)}
 <details><summary>{t('给猫取名与学习偏好 · 仅本标签页','Name your cat & preferences · This tab')}</summary>{settings}</details>
 {optIn}
 <button className="primary" data-testid="enter">{t('进入大厅','Enter lobby')}　→</button>
 </form></div>:s.state?<World {...{s,t,prefs,profile}} state={s.state}/>:<div className="panel">{t('正在连接本地车站…','Connecting to local station…')} <button onClick={()=>location.reload()}>{t('重试','Retry')}</button></div>}
 </main>
}
createRoot(document.getElementById('root')!).render(<App/>)
