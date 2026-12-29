import {useState,useEffect,useRef} from 'react'
import {FURNITURE,type GameState,type Profile,type Position,type Mode,type Ending} from '../../shared/index.ts'
import {Backdrop,Sprite} from './art'
import {People} from './social'
import {Chat} from './chat'
import {catName,type Prefs} from './main'
import {forbidden,type Session,type T} from './session'

type Props={state:GameState,s:Session,t:T,prefs:Prefs,profile:Profile}
function Stick({step,label}:{step:(dx:number,dy:number)=>void,label:string}){
 const move=useRef(step)
 move.current=step
 const ticker=useRef(0)
 const halt=()=>window.clearInterval(ticker.current)
 useEffect(()=>halt,[])
 return <button className="stick" aria-label={label}
   onPointerDown={e=>{e.currentTarget.setPointerCapture(e.pointerId)}}
   onPointerMove={e=>{
     if(!e.currentTarget.hasPointerCapture(e.pointerId))return
     const r=e.currentTarget.getBoundingClientRect()
     const x=e.clientX-r.left-r.width/2,y=e.clientY-r.top-r.height/2
     const length=Math.hypot(x,y)
     halt()
     if(length<6)return
     const walk=()=>move.current(x/length,y/length)
     walk()
     ticker.current=window.setInterval(walk,125)
   }} onLostPointerCapture={halt} onPointerCancel={halt} onPointerUp={halt}>✥</button>
}
const clamp=(x:number)=>Math.min(100,Math.max(0,x))
// Reserve a full traveller + pet footprint without changing network coordinates.
function arrange(players:GameState['players']){
 const occupied:Position[]=[]
 return players.map(p=>{
   const origin={x:9+p.x*.78,y:62+p.y*.34}
   const available=(a:Position)=>occupied.every(b=>Math.abs(a.x-b.x)>=19||Math.abs(a.y-b.y)>=24)
   const candidates=[origin]
   for(const y of [origin.y,94,68])for(let x=10;x<=88;x+=2)candidates.push({x,y})
   const pos=candidates.filter(available).sort((a,b)=>distance(a,origin)-distance(b,origin))[0]??origin
   occupied.push(pos)
   return {p,style:{left:pos.x+'%',top:pos.y+'%',zIndex:Math.round(pos.y/10)}}
 })
}
const point=({x,y}:Position)=>({left:6+x*.88+'%',top:12+y*.82+'%'})
const distance=(a:Position,b:Position)=>Math.hypot(a.x-b.x,a.y-b.y)

export function World(props:Props){
 const {state:g,s,t,prefs,profile}=props
 const {send}=s
 const {scene,phase,players,story}=g
 const lobby=phase==='lobby',home=phase==='home'
 const [leaving,confirmLeave]=useState(false)
 const [place,setPlace]=useState('')
 const [chosen,mark]=useState(-1)
 const [npc,talk]=useState(false)
 const [memory,recall]=useState('')
 const [code,setCode]=useState(()=>new URLSearchParams(location.search).get('code')?.slice(0,6).toUpperCase()??'')
 const [size,setSize]=useState<2|3|4>(2)
 const [mode,choose]=useState<Mode>('quick')
 const [answer,write]=useState('')
 const [ending,end]=useState<Ending>('garden')
 const [level,guide]=useState<1|2|3>((Number(prefs.support)||1) as 1|2|3)
 useEffect(()=>{guide((Number(prefs.support)||1) as 1|2|3)},[prefs.support])
 const me=players.find(p=>p.id===g.me)
 const lastMove=useRef(0)
 const prepared=g.prepared.includes(g.me)
 const ready=g.ready.includes(g.me)
 const key=[g.code,phase,g.chapter,story?.step].join('/')
 const items=scene?.items??[]
 const inspect=(item:Position & {id:string})=>{
   if(me&&distance(me,item)>12)send({type:'move',x:item.x,y:item.y})
   send({type:'inspect',id:item.id})
 }
 const step=(x:number,y:number)=>{
   if(me&&Date.now()-lastMove.current>80){
     lastMove.current=Date.now()
     send({type:'move',x:clamp(me.x+x*6),y:clamp(me.y+y*9)})
   }
 }
 useEffect(()=>{confirmLeave(false);mark(-1);setPlace('');talk(false);recall('');write('')},[key])
 useEffect(()=>{
   const onKey=(e:KeyboardEvent)=>{
     if(e.altKey||e.metaKey||e.ctrlKey||/INPUT|TEXTAREA|SELECT/.test((e.target as Element)?.tagName))return
     const d:Record<string,[number,number]>={w:[0,-1],a:[-1,0],s:[0,1],d:[1,0],arrowup:[0,-1],arrowdown:[0,1],arrowleft:[-1,0],arrowright:[1,0]}
     const dir=d[e.key.toLowerCase()]
     if(dir){e.preventDefault();step(...dir)}
     if(e.key.toLowerCase()==='e'&&me&&!e.repeat){
       const item=items.find(i=>distance(i,me)<=15)
       if(item)inspect(item)
       else s.report(t('靠近标记，或点击它自动前往','Move closer or tap a marker to approach'))
     }
   }
   window.addEventListener('keydown',onKey)
   return()=>window.removeEventListener('keydown',onKey)
 })
 const furniture=Object.fromEntries(FURNITURE.map((id,i)=>[id,t(['沙发','桌子','盆栽','立灯','地毯'][i],['Sofa','Table','Plant','Lamp','Rug'][i])]))
 const names:Record<string,string>={...furniture,...Object.fromEntries(g.souvenirs.map(i=>[i.id,i.name]))}
 const invite=async()=>{
   const url=location.origin+'/?code='+g.code
   try{await navigator.clipboard.writeText(url);s.report(t('已复制邀请链接','Invite link copied'))}
   catch{s.report(url)}
 }
 const gift=g.souvenirs.find(o=>o.id===memory)
 const title=lobby?t('星灯大厅','Starlight lobby'):home?t('我们的家','Our home'):scene?.title
 const action=phase==='station'?t('分头搜证','Split up'):phase==='split'?t('投票汇合','Regroup'):t('收藏并回家','Collect & return')
 return <>
 <nav><a href="#map">{t('探索','Explore')}</a><a href="#case">{t('冒险','Adventure')}</a><a href="#messages">{t('消息','Messages')}</a>
 <div className="grow"/>{g.code&&<><b data-testid="room-code">{g.code}</b><button onClick={invite}>{t('邀请好友','Invite')}</button></>}</nav>
 <div className="layout"><article id="map">
 <div className="row"><h2>{title}</h2><div className="grow"/><small>{lobby?t('在线','Online')+' · '+players.length:t('第 ','Chapter ')+g.chapter+(story&&g.mode==='story'?' · '+Math.min(12,story.step+1)+'/12':'')}</small></div>
 <div className="scene" data-testid="scene" onClick={e=>{
   const r=e.currentTarget.getBoundingClientRect()
   const x=clamp(((e.clientX-r.left)/r.width*100-6)/.88)
   const y=(e.clientY-r.top)/r.height*100
   if(home&&place){send({type:'place',id:place,x,y:clamp((y-12)/.82)});setPlace('')}
   else send({type:'move',x,y:clamp((y-57)/.39)})
 }}>
 <Backdrop phase={phase} room={g.room} theatre={!home&&!lobby&&g.mode!=='story'&&g.chapter===2}/>
 {home&&g.placements.map(o=><button key={o.id} title={names[o.id]} className={'prop '+(furniture[o.id]?o.id:'frame '+o.id)} style={point(o)} onClick={e=>{e.stopPropagation();if(furniture[o.id])setPlace(o.id);else recall(o.id)}}><i/></button>)}
 {arrange(players.filter(p=>p.online&&!s.blocked.includes(p.id))).map(({p,style})=>{
 const close=players.some(q=>q.id!==p.id&&q.online&&distance(p,q)<10)
 return <div key={p.id} className={'walker '+(p.id===g.me?'self':'')} style={style}>
 <span>{p.name}</span><Sprite n={p.avatar}/><div className={'pet '+(close?'play':'')}><Sprite n={p.cat} cat/>{close&&<i>♥</i>}</div></div>})}
 {!lobby&&!home&&<button className="npc" onClick={e=>{e.stopPropagation();send({type:'move',x:14,y:28});talk(!npc)}}><Sprite n={3}/><span>{t('值班员','Clerk')} · ?</span></button>}
 {items.map(item=><button className="marker" key={item.id} data-testid={'item-'+item.id} style={point(item)} onClick={e=>{e.stopPropagation();inspect(item)}}>{g.inspected.includes(item.id)?'✓':'✦'} {item.label}</button>)}
 </div>
 <div className="row directions"><small>{place?t('点击场景摆放','Tap to place')+' · '+names[place]:t('点击移动或调查 · 方向键 / E','Tap to walk or inspect · Arrows / E')}</small><div className="grow"/>
 <Stick step={step} label={t('拖动行走','Drag to walk')}/>
 {place?<button onClick={()=>setPlace('')}>×</button>:['←','↑','↓','→'].map((v,i)=><button key={v} onClick={()=>step([-1,0,0,1][i],[0,-1,1,0][i])}>{v}</button>)}</div>
 <section className="panel" id="case">
 {lobby?<><h3>{t('约上语伴','Find a partner')}</h3>
 <div className="row"><button className="primary" data-testid="create" onClick={()=>send({type:'create'})}>{t('创建家园','Create home')}</button>
 <select aria-label={t('人数','Players')} disabled={g.matching} value={size} onChange={e=>setSize(+e.target.value as 2|3|4)}>{[2,3,4].map(n=><option key={n} value={n}>{n}{t(' 人',' players')}</option>)}</select>
 <button data-testid="match" onClick={()=>send(g.matching?{type:'cancelMatch'}:{type:'match',size})}>{g.matching?t('匹配中 · 取消','Matching · Cancel'):t('随机匹配','Random match')}</button></div>
 <form className="row" onSubmit={e=>{e.preventDefault();send({type:'join',code})}}><input className="grow" data-testid="code" value={code} placeholder={t('6 位房间码','6-character code')} required pattern="[A-Z0-9]{6}" maxLength={6} onChange={e=>setCode(e.target.value.toUpperCase())}/><button data-testid="join">{t('加入家园','Join home')}</button></form></>:home?<><div className="row"><select data-testid="mode" value={mode} onChange={e=>choose(e.target.value as Mode)}><option value="quick">{t('教学快演','Tutorial')}</option><option value="story">{t('四章故事 · 继续','Story · Resume')}</option><option value="dynamic">{t('动态案件','Dynamic case')}</option></select>
 <button data-testid="ready" aria-pressed={prepared} onClick={()=>send({type:'ready',ready:!prepared})}>{prepared?t('已准备','Ready ✓'):t('准备','Ready')} {g.prepared.length}/{players.length}</button>
 <button className="primary" data-testid="start" onClick={()=>send({type:'start',mode})}>{t('出发','Depart')} →</button></div>
 <h3>{t('共同装修','Decorate together')}</h3>
 <div className="row">{Object.entries(names).map(([id,label])=><button key={id} data-testid={'place-'+id} aria-pressed={place===id} onClick={()=>{setPlace(id===place?'':id);recall(furniture[id]?'':id)}}>{furniture[id]?'':t('装框 · ','Frame · ')}{label}</button>)}</div>
 {memory&&<button onClick={()=>recall('')}>{gift?.name} · {gift?.partners?.join(' + ')} {gift?.earnedAt&&new Date(gift.earnedAt).toLocaleDateString(profile.target)} {gift?.memory} ×</button>}
 {g.souvenirs.length>0&&<small>{t('章节进度已保存 · 选择纪念品后点墙面','Progress saved · Select a keepsake and tap a wall')}</small>}
 {g.review&&<p>{t('私人复习','Private review')} · {g.review}</p>}</>:<>
 <h3>{scene?.task}</h3>
 {npc&&<p>{t('值班员：请先查看发光的标记，再向同伴确认你读到的内容。','Clerk: Check the glowing marker and compare what you read with your partner.')}</p>}
 {items.filter(i=>g.inspected.includes(i.id)||phase==='solved').map(i=><p className="clue" key={i.id}>{i.label} · {i.text}</p>)}
 {phase==='split'&&story&&<div className="row">{story.activated&&<small>{t('机关已激活','Activated')}</small>}{story.buttons.map((label,button)=><button data-testid={'activate-'+button} key={button} disabled={story.activated||g.inspected.length<items.length} onClick={()=>{mark(button);send({type:'activate',step:story.step,button})}}>{story.activated&&chosen===button?'✓ ':''}{label}</button>)}</div>}
 {phase==='reunion'?<form className="row" onSubmit={e=>{e.preventDefault();if(!forbidden(answer))send({type:'answer',answer,...(story?.step===11?{ending}:{})})}}>
 <input data-testid="answer" placeholder={t('输入密码','Enter combination')} value={answer} required maxLength={32} onChange={e=>write(e.target.value)}/>
 {story?.step===11&&<select data-testid="ending" value={ending} onChange={e=>end(e.target.value as Ending)}><option value="garden">{t('花园','Garden')}</option><option value="station">{t('车站','Station')}</option></select>}
 <button className="primary" data-testid="submit">{t('验证','Unlock')}</button></form>:
 <button className="primary" data-testid={phase==='station'?'split':phase==='split'?'reunite':'home'} disabled={phase==='split'&&(ready||!g.inspected.length||!!story?.buttons.length&&!story.activated)} onClick={()=>send({type:phase==='station'?'split':phase==='split'?'reunite':'home'})}>{action}{phase==='split'?' · '+g.ready.length+'/'+(s.contacts.length||'?'):''}</button>}
 {story?.ending&&<p>{story.ending}</p>}
 <div className="row tutor"><Sprite n={profile.cat} cat/><b>{catName(profile,prefs,t)}</b><small>{t('私教 · 离线规则','Private · Offline')}</small>
 <select value={level} onChange={e=>guide(+e.target.value as 1|2|3)}>{[t('关键词','Words'),t('句型','Phrases'),t('解释','Explain')].map((l,i)=><option key={l} value={i+1}>{l}</option>)}</select><button data-testid="hint" onClick={()=>send({type:'hint',level})}>{t('问猫咪','Ask cat')}</button></div>
 {s.hint&&<p data-testid="hint-text">{s.hint}</p>}</>}
 </section></article>
 <aside id="messages"><section className="panel">
 <small>{t('2–4 人 · 最多 3 国','2–4 players · Up to 3 countries')}</small>
 <People {...{g,s,t}}/>
 </section>
 {!lobby&&<Chat key={g.code+String(home)} {...{s,g,t}}/>}
 <section className="panel"><h3>{t('我的家园','My homes')}</h3>
 {g.homes?.filter(h=>h.code!==g.code).map(h=><button key={h.code} onClick={()=>send({type:'switchHome',code:h.code})}>{h.names.join(' + ')} · {h.code} · {h.chapter}</button>)}
 {!lobby&&<div className="row"><button data-testid="lobby" onClick={()=>send({type:'switchHome',code:null})}>{t('回大厅','Lobby')}</button>
 <button data-testid="leave" onClick={()=>confirmLeave(!leaving)}>{leaving?t('取消','Cancel'):t('退出家园','Leave home')}</button>
 {leaving&&<><p>{t('退出将删除包含你的冒险存档。想保留进度，请选回大厅。','Leaving deletes runs that include you. Choose Lobby to keep progress.')}</p><button onClick={()=>send({type:'leave'})}>{t('确认退出','Confirm leave')}</button></>}</div>}
 {lobby&&!g.homes?.length&&<p>{t('创建家园后，复制邀请链接给好友。','Create a home to copy an invitation link.')}</p>}</section>
 </aside></div></>
}
