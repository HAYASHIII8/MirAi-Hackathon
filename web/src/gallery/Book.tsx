import {useState} from 'react'
import type {GameState,Language} from '../../../shared/index'
import {coastOf,exhibits,keepsake,reverseTrip,type Exhibit} from '../../../shared/gallery'
import type {Session} from '../session'
import {Leg,RailShelf,railCount,words,type RailId} from './Rail'
import {Mini} from './miniatures'
import './gallery.css'

type Text=(zh:string,en:string,yue:string)=>string
export function pieceName(item:Exhibit,l:Text){
 return {
   beacon:l('守夜小灯塔','Night beacon','守夜小燈塔'),
   gardenia:l('月下栀子篮','Gardenia basket','月下梔子籃'),
   bottle:l('瓶中归帆','Ship in a bottle','瓶中歸帆'),
   chime:l('晚风铃','Evening chime','晚風鈴')
 }[item]
}
export function tale(item:Exhibit,l:Text){
 return {
   beacon:l('守塔人给我们留了一盏小灯。回家后，它还亮着。','The keeper left us a tiny light. It was still shining when we got home.','守塔人留咗盞小燈畀我哋。返到屋企，佢仲着住。'),
   gardenia:l('收摊时，花婆婆往篮里多放了一朵。她说，留给一起走夜路的人。','At closing time the florist slipped in one extra flower. “For the friend who walks you home.”','收檔嗰陣，花婆婆放多咗朵花落籃。佢話，留畀陪你行夜路嗰個。'),
   bottle:l('回程看见的小帆船，竟然停在了玻璃瓶里。摇一摇，还有浪花。','The little sailboat we saw on the way back is in a bottle now. A wave rises when you tilt it.','回程見到嗰隻帆船，竟然泊咗喺玻璃樽入面。搖一搖，仲有浪花。'),
   chime:l('花市打烊后，我们循着叮当声找到出口。现在，风一吹就听见那条街。','After the market closed, a chime led us out. Now a breeze brings that street back.','花墟收檔之後，我哋跟住鈴聲搵到出口。依家風一吹，就聽返條街嘅聲。')
 }[item]
}

export type Page={item:Exhibit;stamp?:string;series?:'train'|'post'}
type Props={ui:Language;frame:(id:RailId)=>void;g:GameState;s:Session;tx:Text;learn:Text;target:Language;route:(r:0|1)=>string
 gifts:string[];page:Page;select:(page:Page)=>void;read:(i:number)=>void}
export function Book({ui,frame,g,s,tx,learn,target,route,gifts,page,select,read}:Props){
 const shelf=g.gallery!,cards=g.post?.cards??[],{item}=page
 const [removing,setRemoving]=useState<string>()
 const owned=shelf.unlocked.includes(item),onShow=shelf.featured===item
 const coast=coastOf(item),reverse=reverseTrip(item)
 const basic=keepsake(coast)
 const index=cards.findIndex(c=>keepsake(c.route,c.reverse)===item&&(!page.stamp||page.stamp===c.id))
 const card=cards[index]
 const possible=!reverse||shelf.unlocked.includes(basic)
 const train=page.series==='train',labels=words[ui]
 const series=(name:'train'|'post',count:number)=><button type="button" data-testid={'series-'+name}
   aria-pressed={name==='train'?train:!train} onClick={()=>{select({...page,series:name});setRemoving(undefined)}}>
   <span>{labels[name]}</span> <b>{count}/4</b>
   <span aria-hidden="true" className="relic-meter">{exhibits.map((_,i)=><i key={i} data-lit={i<count}/>)}</span>
 </button>
 const online=g.players.filter(p=>p.online).length
 return <section className="relic-book" data-testid="collection-book">
  <div className="relic-series">
    {series('train',railCount(g))}
    {series('post',shelf.unlocked.length)}
  </div>
  {train?<RailShelf {...{g,ui,target,frame}} unknown={tx('待发现','To find','待發現')}/>:<>
  <div className="relic-tabs">
   {exhibits.map(k=><button type="button" key={k} aria-pressed={k===item}
     data-testid={'collect-'+k} onClick={()=>{select({item:k});setRemoving(undefined)}}>
     {shelf.unlocked.includes(k)?<Mini item={k}/>:<Leg reverse={reverseTrip(k)} ui={ui}/>}
     <span lang={target}>{shelf.unlocked.includes(k)?pieceName(k,learn):route(coastOf(k))}</span>
     <small>{shelf.featured===k?tx('展出中','On show','展出中'):shelf.unlocked.includes(k)?tx('已收藏','Kept','已收藏'):tx('待发现','To find','待發現')}</small>
   </button>)}
  </div>
  <div className="relic-scene" data-testid="collection-item">
   {owned&&<Mini item={item}/>}
   <div><Leg reverse={reverse} ui={ui}/> <strong lang={target}>{route(coast)}</strong>
    {owned&&<div lang={target}>{pieceName(item,learn)}</div>}</div>
  </div>
  {owned&&<button type="button" data-testid="exhibit" disabled={s.status!=='online'}
    onClick={()=>s.send({type:'post',op:'exhibit',item:onShow?null:item,version:shelf.version})}>
    {onShow?tx('收回册中','Take off display','收返入冊'):tx('在家展出','Display at home','喺屋企展出')}
  </button>}
  {card&&<div className="relic-memory" key={card.id} data-testid="private-tale">
    <small lang={target}>{learn('我送的是','I delivered','我送嘅係')} · {gifts[card.mine]}</small>
    <p lang={target}>{tale(item,learn)}</p>
    <button type="button" data-testid="read-stamp" onClick={()=>read(index)}>{tx('看同行明信片','Open our postcard','睇同行明信片')}</button>
    {card.next!==undefined&&!card.archived&&(card.next===coast&&!reverse?
      <p>{tx('约好了','See you there','約好咗')} · <b lang={target}>{route(card.next)}</b></p>:
      <button type="button" className="relic-again" data-testid="visit-plan"
      onClick={()=>select({item:keepsake(card.next!)})}>
      {tx('约好了','See you there','約好咗')} · <b lang={target}>{route(card.next)}</b> →
    </button>)}
  </div>}
  {owned&&!reverse?<button type="button" className="relic-again" data-testid="try-return" onClick={()=>select({item:keepsake(coast,true)})}>
    {tx('换个方向找','On the return trip','回程搵')} · <span lang={target}>{shelf.unlocked.includes(keepsake(coast,true))?pieceName(keepsake(coast,true),learn):route(coast)}</span> →
  </button>:<p>{!possible?tx('先带回','Bring home first','先帶返嚟')+' · '+route(coast)+' '+labels.out
   :reverse?tx('返程换向。告诉同伴地标在礼物的哪边。','Return trip. Describe the landmark relative to the gift.','回程掉轉講。話畀同伴知地標喺禮物邊一邊。')
   :tx('一起送完这条路线，就能带回这件纪念物。','Finish this delivery together to bring it home.','一齊送完呢條路線，就可以帶佢返屋企。')}</p>}
  {possible&&(g.party||g.post?.busy?<small>{tx('这趟结束后再约','Invite after this trip','今趟完咗再約')}</small>
   :online<2?<small>{tx('邀请同伴加入家园','Invite a friend home','邀請同伴返屋企')} · {g.code}</small>
   :g.me!==g.hostId?<small>{tx('请房主发起邀约','Ask the host to invite you','請屋主發出邀請')}</small>
   :<button type="button" className="primary" data-testid="collection-invite" disabled={s.status!=='online'}
      onClick={()=>s.send({type:'post',op:'invite',item,version:shelf.version})}>
     {reverse?tx('约返程','Invite back','約回程'):tx('邀请去','Invite to','邀請去')} · <span lang={target}>{route(coast)}</span>
   </button>)}
  <details key={item}>
    <summary>{tx('用自己的话回忆或相约','Recall or invite in your own words','用自己嘅話回想或者相約')}</summary>
    <p lang={target}>{card?learn('我还记得……你呢？','I still remember … What about you?','我仲記得……你呢？')+' ':''}
     {reverse?learn('回程换我带路，一起去……好吗？','Could I lead the way back to … this time?','回程換我帶路，一齊去……好唔好？'):
       learn('下次我们一起去……好吗？','Could we go to … together next time?','下次一齊去……好唔好？')}</p>
  </details>
  </>}
  <small>{tx('展品全家可见。仅同行者能回看最近四枚邮戳。','Everyone sees the exhibits. Only travellers can read the last four stamps.','展品全屋睇到。淨係同行嘅人睇到最近四個郵戳。')}</small>
  {!train&&card&&(removing===card.id?<div className="relic-remove">
    <p>{tx('删除我这页的回忆并取消这次约定？展品和同伴的明信片会保留。','Remove my memory and cancel this plan? The exhibit and other copies stay.','刪除我呢頁回憶同取消今次約定？展品同其他人嘅明信片會保留。')}</p>
    <button type="button" autoFocus onClick={()=>setRemoving(undefined)}>{tx('取消','Cancel','取消')}</button>
    <button data-testid="forget-confirm" onClick={()=>{
      if(s.send({type:'post',op:'forget',id:card.id})){select({item,stamp:card.id});setRemoving(undefined)}
    }}>{tx('确认删除','Delete my copy','確定刪除')}</button>
   </div>:<button type="button" className="relic-manage" data-testid="forget-card" onClick={()=>setRemoving(card.id)}>{labels.manage} ›</button>)}
 </section>
}
