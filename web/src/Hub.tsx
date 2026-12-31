import {createContext,useContext,useEffect,useLayoutEffect,useRef,useState} from 'react'
import {useStepVisibility} from './stepVisibility'
import type {GameState} from '../../shared'
import {useCopy,useInbox} from './journey'
import type {Session,T} from './session'

type Page='game'|'social'|'profile'
type Folder='talk'|'friends'|'invites'
export function useNavigation(s:Session){
 const g=s.state
 const inbox=useInbox(g,s.blocked)
 const [page,setPage]=useState<Page>('game')
 const [folder,folderTo]=useState<Folder>('talk')
 const [reading,read]=useState(false)
 const [recipient,setRecipient]=useState({scope:'',id:''})
 const scope=JSON.stringify([g?.me,g?.code,g?.channel])
 const to=recipient.scope===scope?recipient.id:''
 const target=(id:string)=>setRecipient({scope,id})
 const [expanded,expand]=useState(false)
 const previous=useRef('game')
 const position=useRef(0)
 const open=(next:Page)=>{
  if(page==='game'&&next!=='game')position.current=scrollY
  if(next==='social'&&page!=='social'){
   folderTo(g?.social?.invites.length?'invites':g?.social?.requests.length?'friends':'talk')
   read(false)
  }
  expand(false);setPage(next)
 }
 const navigate=(f:Folder)=>{folderTo(f);read(false)}
 const previousScope=useRef(scope)
 useLayoutEffect(()=>{
  if(previousScope.current===scope)return
  previousScope.current=scope
  setRecipient({scope,id:''})
  read(false)
 },[scope])
 const oldCode=useRef(g?.code)
 useLayoutEffect(()=>{
  if(oldCode.current!==g?.code){
   oldCode.current=g?.code
   position.current=0
   if(page==='social')open('game')
  }
 },[g?.code])
 useLayoutEffect(()=>{
  if(previous.current!==page){
   previous.current=page
   window.scrollTo(0,page==='game'?position.current:0)
  }
 },[page])
 useEffect(()=>{
  const social=(event:Event)=>{event.preventDefault();open('social')},profile=(event:Event)=>{event.preventDefault();open('profile')}
  const key=(e:KeyboardEvent)=>{
   if(e.key!=='Escape'||e.defaultPrevented||e.isComposing||document.querySelector('dialog[open]')||
     (e.target as Element)?.closest?.('input,textarea,select,.atelier,.coach-card'))return
   if(expanded)expand(false)
   else if(page==='social'&&reading)read(false)
   else if(page!=='game')open('game')
  }
  if(!g)return
  window.addEventListener('mirai:open-social',social)
  window.addEventListener('mirai:open-profile',profile)
  window.addEventListener('keydown',key)
  return ()=>{
   window.removeEventListener('mirai:open-social',social)
   window.removeEventListener('mirai:open-profile',profile)
   window.removeEventListener('keydown',key)
  }
 },[page,expanded,reading,g?.me,g?.social?.invites.length,g?.social?.requests.length])
 return {page,open,folder,navigate,inbox,reading,read,to,target,expanded,expand}
}
type HubState=ReturnType<typeof useNavigation>
export const Hub=createContext<HubState|null>(null)
export const useHub=()=>useContext(Hub)!

function Tile({kind}:{kind:Page}){
 const icon={
  game:<><path d="M4 2h8v1h2v9h-2v1h1v2h-2v-1H5v1H3v-2h1v-1H2V3h2z"/><path fill="#231e39" d="M4 5h3v3H4zm5 0h3v3H9zm-5 5h2v1H4zm6 0h2v1h-2z"/></>,
  social:<><path d="M1 2h11v8H7v1H6v1H4v-2H1zM13 5h2v8h-2v2h-2v-1h-1v-1H8v-2h5z"/><path fill="#231e39" d="M3 5h7v1H3zm0 2h4v1H3z"/></>,
  profile:<><path d="M6 1h4v1h2v5h-2v1H6V7H4V2h2zm-1 8h6v1h2v1h1v4H2v-4h1v-1h2z"/><path fill="#231e39" d="M6 4h1v2H6zm3 0h1v2H9zm-2 6h2v2H7z"/></>
 }
 return <svg aria-hidden="true" viewBox="0 0 16 16" fill="currentColor" shapeRendering="crispEdges">{icon[kind]}</svg>
}
export function Dock({g}:{g:GameState}){
 useStepVisibility()
 const h=useHub(),c=useCopy()
 const names={game:c('游戏','Game','遊戲'),social:c('社交','Social','社交'),profile:c('我的','Me','我的')}
 const dot=h.inbox.count()+h.inbox.count('')+(g.social?.requests.length??0)+(g.social?.invites.length??0)
 return <div className="hub-dock" data-expanded={h.expanded}>
 <button className="hub-menu" type="button" aria-expanded={h.expanded} onClick={()=>h.expand(!h.expanded)} aria-label={c('主菜单','Main menu','主選單')}>
  <svg viewBox="0 0 16 16" aria-hidden="true" fill="currentColor" shapeRendering="crispEdges"><path d="M2 3h12v2H2zm0 4h12v2H2zm0 4h12v2H2z"/></svg>
  {!!dot&&<i aria-label={c('有未读消息或邀请','Unread activity','有未讀訊息或邀請')}/>}
 </button>
 <nav aria-label={c('主导航','Main navigation','主導覽')}>
 {(['game','social','profile'] as const).map(k=>
  <button type="button" data-testid={k==='profile'?'profile':'hub-'+k} key={k} aria-current={h.page===k?'page':undefined}
   onClick={()=>h.open(k==='profile'&&h.page===k?'game':k)}>
   <Tile kind={k}/><span>{names[k]}</span>
   {k==='social'&&!!dot&&<i data-testid="hub-dot" role="img" aria-label={c('有未读消息或邀请','Unread activity','有未讀訊息或邀請')}/>}
  </button>)}
 </nav></div>
}
// Use the shortest unambiguous public tag. Names are not unique and the
// first four characters of two different member IDs can also coincide.
export function memberTag(id:string,people:readonly {id:string}[]){
 let n=4
 while(n<id.length&&people.some(p=>p.id!==id&&p.id.slice(0,n)===id.slice(0,n)))n++
 return '#'+id.slice(0,n)
}
// Resolve collisions against visible history too, including authors who left.
function identities(g:GameState){
 return [...(g.roster??g.players),...(g.squad??[]),...g.messages.map(m=>({id:m.from,name:m.name}))]
}
export function partyTag(g:GameState,id:string){
 return memberTag(id,identities(g))
}
export function partyName(g:GameState,id:string,name?:string){
 if(!name)return partyTag(g,id)
 const contacts=identities(g)
 return contacts.some(p=>p.id!==id&&p.name===name)?name+' '+memberTag(id,contacts):name
}
export function SocialHub({g,s}:{g:GameState;s:Session}){
 const h=useHub(),c=useCopy()
 const labels={talk:c('会话','Chats','對話'),friends:c('好友','Friends','好友'),invites:c('邀请','Invites','邀請')}
 const counts={talk:h.inbox.count()+h.inbox.count(''),friends:g.social?.requests.length,invites:g.social?.invites.length}
 const group=g.phase==='home'?c('家园群聊','Home chat','家園群組'):c('小队群聊','Party chat','小隊群組')
 const contacts=s.contacts.filter(p=>p.id!==g.me&&!s.blocked.includes(p.id))
 const name=contacts.find(p=>p.id===h.to)?.name
 const online=(id:string)=>(g.roster??g.players).some(p=>p.id===id&&p.online)
 const thread=(id:string,title:string,subtitle:string)=>{
  const count=h.inbox.count(id)
  return <button type="button" key={id} data-testid={'thread-'+(id||'group')} aria-pressed={h.to===id}
   disabled={id!==h.to&&(!!s.mode||!!s.draft)} onClick={()=>{h.target(id);h.read(true)}}>
    <span><b>{title}</b><small>{subtitle}</small></span>
    {!!count&&<strong>{count}</strong>}
  </button>
 }
 return <section className="hub-social">
  <div className="hub-folders">{(['talk','friends','invites'] as const).map(k=>
   <button key={k} data-testid={'hub-'+k} aria-pressed={h.folder===k} onClick={()=>h.navigate(k)}>{labels[k]}{!!counts[k]&&' · '+counts[k]}</button>)}
  </div>
  {h.folder==='talk'&&(g.phase==='lobby'?<div className="panel">
   <h2>{c('还没有当前会话','No active conversation','暫時未有對話')}</h2>
   <p>{c('加入家园后，就能和同伴聊天。','Join a home to chat with its members.','加入家園就可以同拍檔傾偈。')}</p>
   {g.homes?.map(home=><button key={home.code} onClick={()=>s.send({type:'switchHome',code:home.code})}>{home.names.join(' · ')}　{home.code}</button>)}
   <button onClick={()=>h.open('game')}>{c('去大厅找伙伴','Find a partner in the lobby','去大廳搵拍檔')}</button>
  </div>:<>
   <div className="hub-threads">
    {thread('',group,g.code??'')}
    {contacts.map(p=>thread(p.id,p.name,(online(p.id)?'● ':'○ ')+c('私聊','Private','私訊')+' · '+partyTag(g,p.id)))}
    {(s.mode||s.draft)&&<small>{c('请先处理当前语音。','Finish your voice session first.','請先處理而家嘅語音。')}</small>}
   </div>
   <div className="hub-thread-title"><button onClick={()=>h.read(false)}>‹ {labels.talk}</button><b>{h.to?<>{c('私聊','Private','私訊')} · <bdi>{partyName(g,h.to,name)}</bdi></>:group}</b></div>
  </>)}
 </section>
}
export function RoomLabel({g,s,t}:{g:GameState;s:Session;t:T}){
 const c=useCopy(),{page}=useHub()
 const invite=async()=>{
  const url=location.origin+'/?code='+g.code
  try{await navigator.clipboard.writeText(url);s.report(t('已复制邀请链接','Invite link copied'))}
  catch{s.report(url)}
 }
 if(!g.code)return page==='game'?null:<span className="hub-room">{c('公共大厅','Public lobby','公共大廳')}</span>
 return <span className="hub-room">
  {page!=='game'&&<span>{g.phase==='home'?c('家园','Home','家園'):c('小队','Party','小隊')} · </span>}
  <b data-testid="room-code" title={c('房间码','Room code','房間碼')}>{g.code}</b>
  {page==='game'&&<button type="button" data-testid="copy-invite" className={g.phase==='home'&&g.players.length===1?'primary':''} onClick={invite}
   aria-label={t('邀请好友','Invite')}>{c('邀请','Invite','邀請')}</button>}
 </span>
}
