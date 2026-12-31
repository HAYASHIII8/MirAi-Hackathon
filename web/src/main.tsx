import {PreviewPair} from './PreviewPair'
import {CasePicker} from './CasePicker'
import {GroupAudio} from './GroupAudio'
import {SentNotes} from './sent-notes'
import {JourneyLocale,copy} from './journey'
import {PetCoach} from './Coach'
import {FirstPost} from './firstPost'
import {Editor,Preferences,languages} from './Editor'
import {menu5} from '../../shared/ui5'
import './five.css'
import {preset} from '../../shared/look'
import {useEffect,useState} from 'react'
import {animate} from './clock'
import {setSceneMotionClock} from './sceneMotion'
import {createRoot} from 'react-dom/client'
import {LANGUAGES,type Profile} from '../../shared/index.ts'
import {Sprite,Backdrop} from './art'
import {forbidden,read,save,useSession,type T} from './session'
import {remember,reset,roster,safeProfile} from './identity'
import {ui as coachLabels} from './coachLines'
import {World} from './world'
import './style.css'
import './fonts/index.css'
import './express.css'
import './arrival.css'
import {Hub,Dock,RoomLabel,SocialHub,useNavigation} from './Hub'
import {PracticeFlag} from './PracticeFlag'
import './hub.css'
import './h1-flow.css'
import {Stage,Emblem} from './stage'
import {usePlatformEdges} from './TicketStudio'
import './entryPass.css'

const passCopy={
 zh:['你们各有一条线索。聊一聊，拼出故事。','线索用你选的语言，和菜单、地区无关。'],
 yue:['一人一條線索，傾吓偈，拼返個故事。','線索用你揀嘅語言，同選單、地區無關。'],
 en:['You each have a clue. Talk to piece the story together.','Choose clue language separately from menu and region.'],
 ja:['一人ずつ違う手がかり。話して物語をつなごう。','手がかりの言語はメニューや地域と別に選べます。'],
 ko:['서로 다른 단서로 이야기를 함께 풀어 보세요.','메뉴나 지역과 상관없이 단서의 언어를 고르세요.']
} as const

const initial:Profile={name:'',avatar:0,cat:0,country:'CN',target:'zh',look:preset(0,0)}
const defaults={tone:'',exam:'',catName:'',native:'',fluent:'',level:'',interest:'',goal:'',style:'',support:'1'}
export type Prefs=typeof defaults
function privatePrefs(raw:Partial<Prefs>){
 const result={...defaults}
 for(const k of Object.keys(defaults) as (keyof Prefs)[]){
  const v=raw[k]
  if(typeof v==='string'&&v.length<=64&&!forbidden(v))result[k]=v
 }
 if(!/^[123]$/.test(result.support))result.support='1'
 if(!['gentle','curious'].includes(result.tone))result.tone=''
 return result
}
const cats=['豆豆','雪团','味噌','墨点']
export const catName=(p:Profile,prefs:Prefs,t:T)=>prefs.catName||t(cats[p.cat],['Bean','Snow','Miso','Ink'][p.cat])
function matchesPreset(p:Profile,part:'avatar'|'cat'){
 const base=preset(p.avatar,p.cat)
 const keys=Object.keys(base) as (keyof typeof base)[]
 const boundary=keys.indexOf('breed')
 return !p.look||keys.every((k,i)=>(i>=boundary)!==(part==='cat')||p.look![k]===base[k])
}
function App(){
 const [profile,login]=useState<Profile|null>(()=>safeProfile(read('profile',null)))
 const [p,edit]=useState(profile??initial)
 const [prefs,change]=useState<Prefs>(()=>privatePrefs(read('prefs',{})))
 const [ui,setUI]=useState<string>(()=>LANGUAGES.find(l=>l===read<string>('ui',read('menu','zh')))??'zh')
 const c=copy(ui)
 const [solo,trySolo]=useState(false)
 const [design,open]=useState(false)
 const platform=usePlatformEdges(!profile&&!solo)
 const wording=passCopy[ui as Profile['target']]
 const t:T=(zh,en)=>menu5(ui,zh,en)
 const s=useSession(profile,t)
 const hub=useNavigation(s)
 const mine=hub.page==='profile'
 const g=s.state
 const reject=()=>s.report(t('只接受纯文字，不支持图片、附件或链接。','Plain text only. Images, files and links are blocked.'))
 const [keep,setKeep]=useState(read('remember',false))
 const [people,list]=useState(roster)
 const id=s.state?.me
 const exit=()=>reset()
 useEffect(()=>{
  const self=s.state?.players.find(q=>q.id===id)
  if(!self)return
  const {avatar,cat,country,name,target,look}=self
  const current={name,avatar,cat,country,target,look}
  if(JSON.stringify(profile)!==JSON.stringify(current)){save('profile',current);edit(current);login(current)}
 },[s.state])
 const apply=(next:Profile)=>{
   if(profile){if(!s.send({type:'dress',profile:next}))return}
   else edit(next)
   open(false)
 }
 useEffect(()=>{
  if(mine)document.querySelector('.studio')?.scrollIntoView({block:'start'})
 },[mine])
 const editor=<><button type="button" data-testid="custom" aria-haspopup="dialog" aria-expanded={design} onClick={()=>open(true)}>{t('定制角色与宠物','Style character & pet')}</button>
 {design&&<Editor p={p} t={t} apply={apply} close={()=>open(false)}/>}</>
 const locked=!!s.state?.practiceLocked||!!profile&&s.status!=='online'
 const target=<label>{c('我想练习','I want to practise','我想練習')}<span className="practice-select"><PracticeFlag lang={p.target} text={false}/><select disabled={locked||design} data-testid="target" value={p.target} onChange={e=>apply({...p,target:e.target.value as Profile['target']})}>{languages}</select></span></label>
 const explain=<small>{profile&&s.status!=='online'?t('连接后可修改练习语言。','Reconnect to edit your practice language.'):locked?t('请先完成各家园进行中的冒险并回家，或退出匹配，再改练习语言。','Finish active adventures in all homes or leave matchmaking before switching.'):t('决定剧情、线索和提示用语，保存即生效。例如英文界面练粤语。自由作答，不按国籍分配。','Sets story, clues and hints immediately. Try English menus with Cantonese clues. Reply freely regardless of country.')}</small>
 useEffect(()=>{
   let message:string|null=null
   try{message=sessionStorage.getItem('notice')}catch{/* Storage denied. */}
   if(message){sessionStorage.removeItem('notice');s.report(message)}
   const update=()=>list(roster())
   window.addEventListener('storage',update)
   return()=>window.removeEventListener('storage',update)
 },[])
 useEffect(()=>{
   save('remember',keep)
   if(id&&profile)try{remember(id,profile,prefs.catName,keep,prefs,ui)}catch{
    if(keep){setKeep(false);s.report(t('本机存储不可用','Storage unavailable'))}
    else s.report(coachLabels.forgetFailed[ui as Profile['target']])
   }
 },[id,profile,keep,prefs,ui])
 const optIn=navigator.locks&&<label className="row"><input style={{width:'auto'}} type="checkbox" data-testid="remember" checked={keep} onChange={e=>setKeep(e.target.checked)}/>{t('本机记住此角色 · 限私人设备','Remember on this private device')}</label>
 useEffect(()=>{save('ui',ui);document.documentElement.lang=ui;document.title=t('MirAi · 夜行列车','MirAi · Night Express')},[ui])
 useEffect(()=>{save('prefs',prefs)},[prefs])
 useEffect(()=>{if(!s.error)return;const timer=setTimeout(()=>s.report(''),5300);return()=>clearTimeout(timer)},[s.error])
 const settings=<Preferences compact={!!profile} {...{prefs,change,t}} target={p.target}/>
 return <JourneyLocale.Provider value={c}><Hub.Provider value={hub}><main data-hub={g?hub.page:undefined} data-folder={hub.folder} data-reading={hub.reading} data-phase={s.state?.phase??'setup'} onPasteCapture={e=>{if(e.clipboardData.files.length||forbidden(e.clipboardData.getData('text'))){e.preventDefault();reject()}}} onDropCapture={e=>{e.preventDefault();reject()}} onDragOver={e=>e.preventDefault()}>
 <header className={profile?'profile-access':undefined}><strong><Emblem/> MirAi</strong> {g?<RoomLabel {...{g,s,t}}/>:<span>{t('夜行列车','Night Express')}</span>}<div className="grow"/>
 <label className="menu-locale">{t('界面语言','Menus')} <select className="interface" data-testid="ui" value={ui} onChange={e=>setUI(e.target.value)}>{languages}</select></label>
 {profile?<><small className={s.status}>{s.status==='online'?t('● 已连接','● Online'):s.status==='offline'?t('○ 正在重连','○ Reconnecting'):t('连接中…','Connecting…')}</small>
 <PracticeFlag lang={profile.target}/>
 </>:null}</header>
 {g&&<GroupAudio {...{g,s,t}} menu={ui as Profile['target']}/>}
 {g&&<Dock g={g}/>}
 {g?.cases&&profile&&<CasePicker key={g.code} menu={ui as Profile['target']} {...{g,s,profile}}/>}
 {s.error&&<button role="alert" onClick={()=>s.report('')}>{s.error} ×</button>}
 {profile&&(mine||design)&&<section hidden={!mine} className="studio hub-profile">
  <div className="panel hub-card">
   <div className="row"><Sprite n={p.avatar} look={p.look}/><Sprite n={p.cat} cat look={p.look}/><div><h2>{p.name}</h2><small>{p.country} · {catName(p,prefs,t)}</small></div></div>
   {editor}
  </div>
  <section className="panel hub-study"><h3>{c('语言与伙伴','Languages & pet','語言同夥伴')}</h3>
   {target}{explain}
   <small>{t('以下偏好仅保存在本标签页，勾选记住后保存在本机。','Private to this tab, or this device if remembered.')}</small>{settings}
  </section>
  <section className="panel hub-security">
   <h3>{c('声音与隐私','Sound & privacy','聲音同私隱')}</h3>
   {g?.hearing&&s.sound.canPlay&&<button data-testid="profile-listen" disabled={s.status!=='online'||!g.hearing?.listenScope} onClick={()=>{
    if(s.listening&&!s.locked)s.subscribe()
    else void s.enable(g.hearing?.listenScope).catch(()=>s.report(t('播放未解锁，请重试','Audio locked. Retry.')))
   }}>{s.joining?t('取消','Cancel'):s.listening&&!s.locked?c('暂停收听群聊','Mute group audio','暫停收聽群組'):c('收听群聊','Listen to group','收聽群組')}</button>}
   <SentNotes {...{s,t}}/>{optIn}
   {(!g||g.phase==='lobby')&&<button onClick={exit}>{t('切换角色','Change character')}</button>}
  </section>
 </section>}
 {g&&hub.page==='social'&&<SocialHub g={g} s={s}/>}
 {!profile&&solo?<FirstPost p={p} edit={edit}
 help={<PetCoach scene="post" target={p.target} menu={ui as Profile['target']} intent="clarify"
  pet={{cat:p.cat,look:p.look,name:catName(p,prefs,(zh,en)=>menu5(p.target,zh,en)),tone:prefs.tone}}/>}
 close={joining=>{
   trySolo(false)
   requestAnimationFrame(()=>{
    const field=document.querySelector<HTMLElement>(joining?'[data-testid=name]':'[data-testid=solo]')
    field?.focus({preventScroll:true});field?.scrollIntoView({block:'center'})
   })
 }}/>:!profile?<div className="layout intro night-entry">
 <article ref={platform}><div className="headline"><small>✦　{t('双人至四人 · 语言冒险','2–4 players · Language adventure')}</small>
 <h1>{t('下一站，和你一起。','Next stop, together.')}</h1>
 <p>{wording[0]}</p></div>
 <Stage preview><Backdrop phase="lobby"/><PreviewPair p={p}/></Stage>
 <ol className="route"><li>{t('选练习语言','Pick a language')}</li><li>{t('和朋友会合','Meet friends')}</li><li>{t('分享发现','Share clues')}</li></ol>
 <div className="departures">
 <button className="try" data-testid="solo" onClick={()=>trySolo(true)}>{c('一个人先试试','Try it solo','自己試玩先')}　→</button>
 <button className="jump-pass" onClick={()=>{
   const field=document.querySelector<HTMLElement>('[data-testid=target]')
   field?.focus({preventScroll:true});field?.closest('form')?.scrollIntoView({block:'start'})
 }}>{c('和朋友玩','Play with friends','同朋友玩')}</button></div>
</article>
 <form className="panel setup" onSubmit={e=>{e.preventDefault();if(design)return;if(!p.name.trim()||forbidden(p.name)){reject();return}
 const next={...p,name:p.name.trim()};save('profile',next);login(next);if(s.sound.canPlay)void s.sound.unlock().catch(()=>{})}}>
 {people.map(record=><div key={record.id} className="row"><button type="button" className="resume" data-testid="restore" onClick={()=>{
   const {profile,token,id,catName}=record
   save('token',token);save('identity',id);save('profile',profile)
   if(record.ui&&LANGUAGES.includes(record.ui))setUI(record.ui)
   setKeep(true);change(privatePrefs({catName,...record.prefs}));edit(profile);login(profile)
   if(s.sound.canPlay)void s.sound.unlock().catch(()=>{})
 }}><b>{t('继续','Resume')} · {record.profile.name}</b> <PracticeFlag lang={record.profile.target}/></button>
 <button type="button" onClick={()=>{
  try{remember(record.id,record.profile,'',false)}catch{s.report(coachLabels.forgetFailed[ui as Profile['target']])}
  list(roster())
 }}>{t('忘记','Forget')}</button></div>)}
 <div className="ticket-top"><h2>{c('你的车票','Your ticket','你嘅車飛')}</h2>
 {(!matchesPreset(p,'avatar')||!matchesPreset(p,'cat'))?<div className="row current-look" data-testid="current-look"><Sprite n={p.avatar} look={p.look}/><Sprite cat n={p.cat} look={p.look}/><small>{c('已定制','Custom look','已自訂')}</small></div>:<i className="pass-bars" aria-hidden="true"/>}
 </div>
 {target}
 <small className="example">{wording[1]}</small>
 <div className="fields ticket-country">
 <label>{t('昵称','Nickname')}<input required data-testid="name" maxLength={24} placeholder={t('怎么称呼你？','Your name')} value={p.name} onChange={e=>edit({...p,name:e.target.value})}/></label>
 <label>{t('国家','Country')}<select data-testid="country" value={p.country} onChange={e=>edit({...p,country:e.target.value})}>{['CN','GB','US','JP','KR','FR','DE','CA','AU','SG','ES','IT','IN','BR','MX','NZ','TH','MY','ID','VN','RU'].map(c=><option key={c} value={c}>{new Intl.DisplayNames([ui],{type:'region'}).of(c)}</option>)}</select></label>
 </div>
 {(['avatar','cat'] as const).map(k=><div key={k} className="ticket-choice">{k==='cat'?t('我的伙伴','My pet')+' · '+catName(p,prefs,t):t('选择角色','Character')}
 <div className="picks">{[0,1,2,3].map(n=><button type="button" key={n} data-testid={k+'-'+n} aria-pressed={p[k]===n&&matchesPreset(p,k)} aria-label={(k==='cat'?c('伙伴','Pet','夥伴'):t('角色','Character'))+(n+1)} disabled={design} onClick={()=>{
 const next={...p,[k]:n}
 if(p.look){const base=preset(next.avatar,next.cat);next.look={...p.look}
 let pet=false
 for(const key of Object.keys(base) as (keyof typeof base)[]){if(key==='breed')pet=true;if(pet===(k==='cat'))next.look[key]=base[key]}}
 edit(next)
 }}><Sprite n={n} cat={k==='cat'} look={preset(n,n)}/></button>)}</div></div>)}
 {editor}

 <details><summary>{t('给伙伴取名 · 母语与学习偏好','Pet name · Native languages & preferences')}</summary>{settings}</details>
 {optIn}
 <button className="primary" disabled={design} data-testid="enter">{c('进入真人大厅','Meet players','入真人大廳')}　→</button>
 </form></div>:s.state?<div className="hub-world" hidden={mine} inert={mine}><World menu={ui as Profile['target']} remembered={keep} {...{s,t,prefs,profile}} state={s.state}/></div>:<div className="panel">{t('正在连接本地车站…','Connecting to local station…')} <button onClick={()=>location.reload()}>{t('重试','Retry')}</button></div>}
 </main></Hub.Provider></JourneyLocale.Provider>
}
// A saved page offset from the profile editor can hide the resume ticket
// after switching travellers. Navigation within a trip owns its scroll position.
history.scrollRestoration='manual'
setSceneMotionClock(tick=>animate(ms=>tick(ms)))
createRoot(document.getElementById('root')!).render(<App/>)
