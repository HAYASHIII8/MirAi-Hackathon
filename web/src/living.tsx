import {useState} from 'react'
import {useCopy} from './journey'
import {piece} from '../../shared/decor.ts'
import {type GameState,type Placement,type Gesture} from '../../shared/index.ts'
import type {T,Session} from './session'
import './living.css'

const tiles:Record<string,string[]>={
 sofa:['..##############..','.#rrrrrrrrrrrrrr#.','.#r++++++++++++r#.','###rrrr##rrrrrr###','#o##############o#','#orrrrrrrrrrrrrro#','#oooooooooooooooo#','##################'],
 rug:['###########################','#ygggggggggggggggggggggggy#','#gg+gg+gg+gg+++gg+gg+gg+gg#','#ygggggggggggggggggggggggy#','###########################'],
 plant:['..gg....','.gggg.gg','..gg.ggg','gggggg..','.gggggg.','...gg.g.','.######.','.#++++#.','..#oo#..','..####..'],
 lamp:['..####..','.#yyyy#.','.#ywwy#.','#yyyyyy#','########','...++...','...oo...','...oo...','..#++#..','.######.'],
 table:['..########..','.#y++++++y#.','#y++++++++y#','############','#oooooooooo#','############','.#o#....#o#.','.###....###.'],
 chair:['.######.','.#oooo#.','.#o++o#.','.#oooo#.','########','#++++++#','########','.#o..o#.','.#o..o#.'],
 shelf:['########','#oooooo#','#r++gg+#','#r++gg+#','########','#++rroo#','#ggrr++#','########'],
 vase:['...rr...','.gr++r..','..grrg..','...g....','..####..','.#+oo+#.','.#+oo+#.','..####..'],
}
const colors:Record<string,string>={'#':'#281e37',o:'#bf603a','+':'#ffce66',g:'#569984',
 r:'#f25d5f',y:'#ffe5a4',w:'#fff6de',s:'#ffcc96',b:'#48436a'}
function Pixels({rows}:{rows:string[]}){
 const width=rows[0].length
 return <svg aria-hidden="true" viewBox={'0 0 '+width+' '+rows.length} shapeRendering="crispEdges">
   {rows.map((row,y)=>Array.from(row,(c,x)=>colors[c]&&
     <rect key={x+width*y} x={x} y={y} width="1" height="1" fill={colors[c]}/>))}
 </svg>
}
export function Tile({id}:{id:string}){
 return tiles[id]?<Pixels rows={tiles[id]}/>:<i/>
}
const actions:Record<string,string[]>={
 sit:['.###..###.','#bbb##bbb#','#bb#..#bb#','#++#..#++#','####..####'],
 hold:['.######.','#++ysss#','#oo+sss#','.######.'],
 hug:['.#########..','#oo++++yss#.','#oooo++ysss#','.##########.'],
 dance:['..+.....','.+y+....','..+...+.','.....+y+','......+.'],
 tea:['..w..w..','.w..w...','..w..w..','######..','#oooo###','#wwwr#w#','#wwww###','.####...'],
 admire:['..+..','.+y+.','+ywy+','.+y+.','..+..']
}
export function PoseLayer({kind}:{kind?:string}){
 return kind&&actions[kind]?<i className="pose-layer"><Pixels rows={actions[kind]}/></i>:null
}
type Props={g:GameState;t:T;send:Session['send']}
export function Seats({g,t,send}:Props){
 const [confirm,setConfirm]=useState('')
 if(!g.releasable?.length)return null
 return <div className="row playbar">
   <small>{t('家园已满。以下成员重连宽限已过，腾出位置后，他们可在有空位时从「我的家园」回来。','Home full. These seats timed out. Members can rejoin from My homes when space opens.')}</small>
   {g.releasable.map(q=><button key={q.id} onClick={()=>{
      if(confirm===q.id){send({type:'freeSeat',id:q.id});setConfirm('')}
      else setConfirm(q.id)
   }}>{q.name} · {confirm===q.id?t('确认腾位','Confirm'):t('腾出空位','Free seat')}</button>)}
   {confirm&&<button onClick={()=>setConfirm('')}>{t('取消','Cancel')}</button>}
 </div>
}
export function Party({g,t,send}:Props){
 const a=g.party
 if(!a)return null
 const home=g.phase==='home'
 const changes={
   left:t('有成员离开，已重新分配线索。','A member left. Compare the new notes.'),
   expired:t('重连超时，已重算人数和汇合票。','Reconnect window elapsed. Votes and seats updated.'),
   joined:t('有成员加入，请核对最新线索。','A member joined. Recheck your notes.')
 }
 const open=['split','station'].includes(a.phase)||a.phase==='reunion'&&a.size<2
 return <div className="row playbar">
 <b>{t('同行','Party')} {a.online}/{a.size} · {t('章节','Chapter')} {a.chapter}</b>
 {!!g.recap?.length&&!g.story&&<small>{g.recap[0]}</small>}
 {!!g.recap?.length&&g.story&&<details><summary>{t('已完成的任务','Completed tasks')}</summary>{g.recap.map(task=><p key={task}>✓ {task}</p>)}</details>}
 {a.change&&!home&&<small role="status">{changes[a.change]} {g.phase==='split'&&g.voteRound&&(g.ready.includes(g.me)?t('你的汇合票已记录。','Your vote is recorded.'):!g.inspected.length&&t('请重新调查并投票，只用当前记录。','Inspect and vote again. Use only current notes.'))}</small>}
 {!!a.grace&&<small>{t('断线保留 30 秒，可原位重连','Disconnected · seat held for 30s')}</small>}
 {a.phase!=='solved'&&a.online<2&&<small>{t('至少两人，请邀请补位或返回家园','Need two · invite a partner or return home')}</small>}
 {open&&a.phase==='reunion'&&<small>{t('已汇合，补位后核对个人记录即可开锁。','Already regrouped. Compare your notes and unlock after joining.')}</small>}
 {home?open?<button data-testid="board" onClick={()=>send({type:'board'})}>{t('加入当前冒险','Join adventure')}</button>:<small role="status" data-testid="board-wait">{a.phase==='reunion'
   ?t('队友正在核对答案，本题已锁定。下一题开放时可在这里加入，也可以回大厅。','Teammates are checking the answer. Join here when the next task opens, or return to the lobby.')
   :t('这一章已解开，请等队友回家再一起出发，也可以回大厅。','Chapter solved. Wait for teammates to return home, or go to the lobby.')}</small>:g.phase!=='solved'&&<button onClick={()=>send({type:'retreat'})}>{t('退出冒险','Return home')}</button>}
 {!home&&g.phase==='split'&&(g.story||g.voteRound)&&!g.story?.activated&&!g.story?.submitted&&<small>{g.story?t('交换证词、标记和印记后一起开锁。','Trade clues, marks and seals to unlock together.'):t('调查标记，交换信息后汇合。','Inspect markers and compare notes before regrouping.')}</small>}
 </div>
}
export function Actions({g,t,send,select,names}:Props&{select:(o:Placement)=>void;names:Record<string,string>}){
 return <>
 <div className="row playbar">
 {g.placements.map(o=><div key={piece(o)}><button onClick={()=>select(o)}>{names[o.id]} #{o.slot??1} ↔</button>
 { !g.souvenirs.some(s=>s.id===o.id)&&<button data-testid={'use-'+piece(o)} onClick={()=>send({type:'use',item:piece(o)})}>{['chair','sofa'].includes(o.id)?t('坐下','Sit'):o.id==='table'?t('喝茶','Tea'):t('欣赏','Admire')}</button>}</div>)}
 {!!g.decor?.undo&&<button data-testid="undo" onClick={()=>send({type:'undo'})}>{t('撤销摆放','Undo placement')}</button>}
 </div>
 </>
}
export function Interactions({g,t,send}:Props){
 const c=useCopy()
 const mine=g.poses?.find(a=>a.actor===g.me||a.partner===g.me)
 const labels={hold:t('牵手','Hold hands'),hug:t('拥抱','Hug'),dance:t('共舞','Dance')}
 const name=(id?:string)=>g.players.find(p=>p.id===id)?.name
 const me=g.players.find(p=>p.id===g.me)
 const friends=g.players.filter(p=>p.online&&g.social?.friends.some(f=>f.id===p.id))
 if(!mine&&!friends.length)return null
 if(mine)return <div className="row playbar">{mine.gesture&&<b>{name(mine.actor===g.me?mine.partner:mine.actor)} · {labels[mine.gesture]} {!mine.accepted&&'…'}</b>}
 {mine.partner===g.me&&!mine.accepted&&<button onClick={()=>send({type:'acceptPose',request:mine.request})}>{t('接受','Accept')}</button>}
 <button onClick={()=>send({type:'release'})}>{mine.item?t('起身','Stand up'):mine.accepted?t('解除','Release'):mine.actor===g.me?t('取消','Cancel'):t('拒绝','Decline')}</button></div>
 return <details className="friend-poses"><summary data-testid="friend-poses">{c('好友动作','Gestures','好友動作')}</summary>
 <div className="row playbar">{friends.map(q=><div className="row" key={q.id}>
   <b>{q.name}</b>
   {me&&Math.hypot(q.x-me.x,q.y-me.y)>20
     ?<button onClick={()=>send({type:'move',x:q.x,y:q.y})}>{t('走近好友','Approach')}</button>
     :(Object.keys(labels) as Gesture[]).map(gesture=><button key={gesture} onClick={()=>send({type:'gesture',gesture,to:q.id})}>{labels[gesture]}</button>)}
 </div>)}</div></details>

}

export function poseStyle(g:GameState,id:string){
 const a=g.poses?.find(a=>a.actor===id||a.partner===id)
 if(!a)return {}
 const o=g.placements.find(o=>piece(o)===a.item)
 if(o)return {kind:['chair','sofa'].includes(o.id)?'sit':o.id==='table'?'tea':'admire',style:{left:Math.round((6+o.x*.88)*3.6),top:Math.round(Math.max(35,15+o.y*.82)*2.1)}}
 if(!a.accepted)return {}
 const p=g.players.find(p=>p.id===a.actor)
 if(!p)return {}
 const side=id===a.actor?-1:1
 return {kind:a.gesture,side:side===1?'right':'left',style:{left:Math.round((15+p.x*.70)*3.6)+side*(a.gesture==='hug'?7:14),top:Math.round((62+p.y*.34)*2.1)}}
}
