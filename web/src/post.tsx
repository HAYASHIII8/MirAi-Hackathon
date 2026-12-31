import {PostTide,PostLandmark,PostHeading} from './scenePost'
import {PostGuide} from './motion/Guide'
import {useEffect,useLayoutEffect,useRef,useState} from 'react'
import type {GameState,Language} from '../../shared/index.ts'
import type {Coast,PostView} from '../../shared/post.ts'
import {forbidden,type Session} from './session'
import {CaseEntry} from './CasePicker'
import {CasePet} from './Coach'
import {Icon,Postmark} from './post-art'
import {TidePrint} from './tide/TidePrint'
import {keepsake,reverseTrip} from '../../shared/gallery'
import {Leg,words,type RailId} from './gallery/Rail'
import {useShelf} from './gallery/useShelf'
import {Book,pieceName,tale,type Page} from './gallery/Book'
import {Mini} from './gallery/miniatures'
import './post.css'
import {useRibbon,Ribbon} from './Ribbon'

import {copy as translate} from './journey'
const gifts=[
 ['纸船','花灯','海螺','小花束'],
 ['paper boat','lantern','seashell','bouquet'],
 ['紙船仔','花燈','海螺','細花束'],
 ['紙の船','ちょうちん','巻き貝','花束'],['종이배','등불','소라','꽃다발']
]
const places=[
 ['码头','茶室','榕树','花市','钟楼','水井','灯塔','面包房','风车'],
 ['Pier','Tea room','Banyan','Florist','Belfry','Well','Beacon','Bakery','Windmill'],
 ['碼頭','茶記','榕樹','花墟','鐘樓','水井','燈塔','麵包舖','風車'],
 ['桟橋','茶屋','ガジュマル','花市','時計塔','井戸','灯台','パン屋','風車'],['부두','찻집','반얀나무','꽃시장','시계탑','우물','등대','빵집','풍차']
]
const directions=[['上','右','下','左'],['above','right of','below','left of'],['上面','右邊','下面','左邊'],['上','右','下','左'],['위','오른쪽','아래','왼쪽']]
const lang=(key:string)=>key==='en'?1:key==='yue'?2:key==='ja'?3:key==='ko'?4:0
type Props={g:GameState;ui:Language;target:Language;s:Session;visible:boolean;open:(value:boolean)=>void}
type Round=NonNullable<PostView['round']>


// The entire pick belongs to one delivery, seat and batch. A fresh key
// mounts empty controls in the SAME commit as the retry banner. Never enqueue
// a later reset: a real touch can arrive between paint and passive effects.
// Keep the letter composer and private coach outside this per-batch boundary.
type DeliveryProps={g:GameState}&Pick<Props,'s'|'ui'|'target'>&{
 r:Round;mine:number;away:boolean;from?:string;to?:string
}
function Delivery({g,r,s,target,ui,mine,away,from,to}:DeliveryProps){
 const tx=translate(ui),l=lang(target),n=r.joined.length
 const {stamp,choose}=useRibbon(r.ribbon)
 const [draft,pick]=useState<number>()
 const cell=r.myCell??draft
 const board=useRef<HTMLElement>(null)
 // On an actual turn keep a prepared submission or a focused draft in view.
 // Don't scroll on movement snapshots, coach updates, or soft keyboard resizes.
 useLayoutEffect(()=>{
   const landscape=matchMedia('(orientation:landscape)')
   let frame=0
   const turn=()=>{
     cancelAnimationFrame(frame)
     frame=requestAnimationFrame(()=>{
       const cross=board.current?.closest('.tidal-cross')
       const input=cross?.querySelector<HTMLElement>('form:focus-within')
       const action=board.current?.querySelector<HTMLButtonElement>('[data-testid=post-place]:enabled')
       const node=input??action
       const dialog=node?.closest('dialog[open]')
       if(!node||!dialog||cross?.querySelector('.coach-card,.mg-detail'))return
       // A small buffer also leaves room for the button shadow/focus outline.
       const end=node.getBoundingClientRect().bottom-dialog.getBoundingClientRect().bottom+15
       if(end>0||end<-dialog.clientHeight+90)dialog.scrollTop+=end
     })
   }
   landscape.addEventListener('change',turn)
   return ()=>{landscape.removeEventListener('change',turn);cancelAnimationFrame(frame)}
 },[])
 return <>
  <div className="tidal-tools">
   <PostGuide g={g} menu={ui} target={target} {...{stamp,cell,from,to}}/>
  {r.ribbon&&<Ribbon post view={r.ribbon} lang={target} from={from} to={to} stamp={stamp} choose={choose}/>}
  </div>
  <section className="tidal-board" ref={board}>
  <div className="tidal-grid" lang={target}>{places[l].map((label,i)=>
    <button key={i} type="button" disabled={r.myCell!==undefined} aria-pressed={cell===i} data-testid={'post-cell-'+i} onClick={()=>pick(i)}>
     {cell!==i&&(i===1||i===8)?<PostLandmark index={i===1?5:12}/>:<Icon index={cell===i?mine:i+4}/>}{label}
    </button>)}</div>
  <div className="tidal-row">
   <button className="primary" data-testid="post-place" disabled={away||cell===undefined||r.myCell!==undefined||stamp===undefined} onClick={()=>!away&&r.myCell===undefined&&r.ribbon&&stamp!==undefined&&cell!==undefined&&s.send({type:'post',op:'place',id:r.id,cell,attempt:r.attempt,stamp,batch:r.ribbon.batch})}>
    <span className="tidal-bearing">{r.chosen&&reverseTrip(r.chosen)?words[ui].back:words[ui].out} · </span>
    {r.myCell===undefined?tx('放下礼物','Place gift','放低禮物'):tx('已放好','Placed','放好咗')} {r.placed.length}/{n}
   </button>
  </div>
  </section>
 </>
}

import {DraftReview} from './DraftReview'
import {partyName,partyTag} from './Hub'
import {origin} from './signalLabel.ts'
function Crossing({g,s,ui,target,r,visible}:{r:Round}&Props){
 const tx=translate(ui),learn=translate(target),l=lang(target)
 const backwards=r.chosen&&reverseTrip(r.chosen)
 const mine=r.joined.indexOf(g.me),n=r.joined.length,step=backwards?-1:1
 const prev=(mine+n-step)%n,next=(mine+n+step)%n
 const names=r.joined.map(id=>g.players.find(p=>p.id===id))
 const away=names.some(p=>!p?.online)
 // The Crossing key isolates the letter, identity, channel and complete crew.
 const [draft,write]=useState<{text:string;attempt:number;batch?:string}>()
 const line=draft?.text??''
 const earlier=!!draft&&(draft.attempt!==r.attempt||draft.batch!==r.ribbon?.batch)
 const current={attempt:r.attempt,batch:r.ribbon?.batch}
 const [error,setError]=useState(false)
 const composing=useRef(false)
 const feed=useRef<HTMLDivElement>(null)
 // Follow new letters only while the reader is at the end. A resize can
 // reflow several lines without any new message arriving.
 const following=useRef(true)
 useLayoutEffect(()=>{
   const node=feed.current!
   const tail=()=>{if(following.current)node.scrollTop=node.scrollHeight}
   const observer=new ResizeObserver(tail)
   observer.observe(node)
   observer.observe(node.firstElementChild!)
   tail()
   return ()=>observer.disconnect()
 },[visible])
 useLayoutEffect(()=>{
   if(following.current&&feed.current)feed.current.scrollTop=feed.current.scrollHeight
 },[r.lines.length,r.lines.at(-1)?.text])
 const landmark=places[l][r.note!.landmark],direction=directions[l][r.note!.direction]
 const subj=backwards?landmark:gifts[l][next],base=backwards?gifts[l][next]:landmark
 const display=(i:number)=>partyName(g,r.joined[i],names[i]?.name)
 const name=(i:number)=><bdi>{display(i)}</bdi>
 const originalAllowed=!!draft&&draft.attempt<r.attempt
 function deliver(original=false){
   if(!draft||composing.current||(earlier?!original||!originalAllowed:original))return
   const text=line.trim()
   if(!text)return
   if(forbidden(text)){setError(true);return}
   if(s.send({type:'post',op:'say',id:r.id,attempt:draft.attempt,text})){write(undefined);setError(false)}
 }
 return <div className="tidal-cross">
  <section lang={target} className="tidal-note" data-testid="post-note">
   <div><Icon index={mine}/> {learn('问','Ask','問')} {name(prev)} · {target==='ja'?gifts[l][mine]+'の届け先は？':target==='ko'?gifts[l][mine]+' 어디에 놓을까?':learn('我的'+gifts[l][mine]+'送哪儿？','Where does my '+gifts[l][mine]+' go?','我嘅'+gifts[l][mine]+'送去邊？')}</div>
   <div><Icon index={next}/> {learn('告诉','Tell','話畀')} {name(next)} · {target==='ja'?subj+'は'+base+'の一マス'+direction+'です。':target==='ko'?subj+' 위치는 '+base+' 기준으로 '+direction+' 한 칸이에요.':backwards?
    learn(landmark+'在'+gifts[l][next]+'的'+direction+'一格。','The '+landmark+' is one square '+direction+' the '+gifts[l][next]+'.',landmark+'喺'+gifts[l][next]+direction+'一格。'):
    learn(gifts[l][next]+'在'+landmark+'的'+direction+'一格。','The '+gifts[l][next]+' goes one square '+direction+' the '+landmark+'.',gifts[l][next]+'喺'+landmark+direction+'一格。')}</div>
   {backwards&&<div>{learn('返程 · 从地标反向找礼物','Return · Reverse the direction from the landmark.','回程 · 由地標反方向搵禮物')}</div>}
  </section>
  <Delivery key={JSON.stringify([r.attempt,r.ribbon?.round,r.ribbon?.batch])}
    {...{g,r,s,target,ui,mine,away}} from={display(prev)} to={display(next)}/>
  <div className="tidal-messages">
  {away&&<small role="status">{tx('同伴离线，保留 30 秒。','Partner offline. Holding for 30s.','同伴離線，等三十秒。')}</small>}
  <div className="tidal-feed" ref={feed} role="log" aria-live="polite" tabIndex={0}
    onScroll={({currentTarget:n})=>{following.current=n.scrollHeight-n.clientHeight-n.scrollTop<4}}>
   <div>
    {r.lines.length?r.lines.map((m,i)=><div key={i} className="tidal-line" data-self={mine===m.sender}><div><bdi>{names[m.sender]?.name}</bdi> <bdi className="author-tag">{partyTag(g,r.joined[m.sender])}</bdi> · <small lang={target} data-testid="post-round" data-current={m.attempt===r.attempt}>{origin(target,true,r.route,m.attempt===undefined?undefined:m.attempt+1,m.attempt===r.attempt)}</small></div><bdi>{m.text}</bdi></div>):tx('已关麦。仅本次送信的伙伴可见，留言不存档。','Mic off. Only this crew sees these notes. No archive.','已閂咪。淨係今次送信嘅拍檔睇到，留言唔留底。')}
   </div>
  </div>
  <form className="tidal-row" onSubmit={e=>{
    e.preventDefault();deliver()
  }}>
   <input data-testid="post-chat" aria-label={tx('问问同伴…','Ask your crew…','問吓同伴…')} placeholder={tx('问问同伴…','Ask your crew…','問吓同伴…')} maxLength={96} value={line}
    onChange={e=>{setError(false);const text=e.target.value;write(old=>text?{...(old??current),text}:undefined)}} onCompositionStart={()=>{composing.current=true}}
    onCompositionEnd={()=>{composing.current=false}} onBlur={()=>{composing.current=false}}
    onKeyDown={e=>{if(e.key==='Enter'&&(e.nativeEvent.isComposing||composing.current||e.keyCode===229))e.preventDefault()}}/>
   <button data-testid="post-send" disabled={earlier}>{tx('发送','Send','傳送')}</button>
  </form>
  {earlier&&<DraftReview kind="post" menu={ui} origin={origin(ui,true,r.route,draft.attempt+1,false)}
    sendOriginal={originalAllowed?()=>deliver(true):undefined}
    edit={()=>{if(!composing.current)write({...current,text:line})}}
    clear={()=>{if(!composing.current){write(undefined);setError(false)}}}/>}
  {error&&<small>{tx('只发纯文字','Plain text only','只限純文字')}</small>}
  </div>
  {visible&&<div className="tidal-coach" data-practice-scene="tidal-post" data-intent="clarify" data-target={target}><CasePet/></div>}
 </div>
}

export function PostOffice(props:Props){
 const {g,ui,s,target}=props
 const tx=translate(ui),learn=translate(target),l=lang(target)
 const dialog=useRef<HTMLDialogElement>(null)
 const {visible,open}=props
 const post=g.post,r=post?.round
 const mine=r?.joined.includes(g.me)
 const [index,setIndex]=useState(0)
 const [book,setBook]=useState<Page>()
 const shelf=useShelf(g)
 const frameRequest=useRef<RailId|undefined>(undefined)
 const frame=(id:RailId)=>{frameRequest.current=id;open(false)}
 const select=(page?:Page)=>{if(page)shelf.remember(page);setBook(page)}
 useEffect(()=>{if(!visible||r)select(undefined)},[visible,r?.id])
 useEffect(()=>{if(dialog.current)dialog.current.scrollTop=0},[visible,book?.item,book?.series,r?.id,r?.stage])
 const [stopping,confirm]=useState(false)
 const last=useRef<string|undefined>(undefined)
 const [ended,notice]=useState(false)
 useEffect(()=>{
   if(visible&&last.current&&!r)notice(!post?.cards.some(c=>c.id===last.current))
   if(!visible||r)notice(false)
   last.current=r?.id
 },[visible,r?.id,post?.cards[0]?.id])
 useEffect(()=>{setIndex(0);confirm(false)},[r?.id,post?.cards[0]?.id,visible])
 useEffect(()=>{
   if(visible){dialog.current?.showModal();return}
   dialog.current?.close()
   // Return through the existing palette; only its versioned confirm can send.
   const id=frameRequest.current
   frameRequest.current=undefined
   if(id){
     const button=document.querySelector<HTMLButtonElement>('[data-testid="place-'+id+'"]')
     if(button?.getAttribute('aria-pressed')==='true')document.querySelector<HTMLElement>('.rail-action')?.scrollIntoView({block:'center'})
     else button?.click()
   }
 },[visible])
 const title=tx('潮汐邮局','Tide Post','潮汐郵局')
 const route=(k:Coast)=>k?learn('月光花市','Moonlit Market','月光花墟'):learn('灯塔小港','Lantern Bay','燈塔小港')
 const card=post?.cards[index]
 const prize=card&&keepsake(card.route,card.reverse)
 const collection=tx('收藏册','Collection','收藏冊')
 const selectBook=()=>{
   s.interrupt('background')
   select(shelf.open())
   open(true)
 }
 const available=g.players.filter(p=>p.online).length
 const invite=()=>s.send({type:'post',op:'invite'})
 return <>
  <button type="button" className="tidal-entry" data-testid="post" aria-pressed={!!r} onClick={()=>{s.interrupt('background');open(true)}}>
   <Icon index={r?1:0}/> {r&&!mine?tx('一起拆信','Open together','一齊拆信'):title}{r?' · '+r.joined.length:''}
  </button>
  {g.gallery&&!r&&<button type="button" className="tidal-entry relic-entry" data-testid="collection" title={collection} aria-label={collection} onClick={selectBook}>
   <svg width="22" height="20" viewBox="0 0 11 10" shapeRendering="crispEdges" aria-hidden>
    <path fill="#171426" d="M1 0h9v10H1z"/><path fill="#fff0c1" d="M2 2h7v7H2z"/>
    <path fill="#76d9bd" d="M2 1h7v7H2z"/><path fill="#366277" d="M3 1h1v7H3zm3 1h1v1h1v1H7v1H6V4H5V3h1z"/>
    <path fill="#ffad67" d="M6 7h2v3H6z"/>
   </svg><span>{collection}</span>
  </button>}
  <dialog className="tidal" ref={dialog} aria-label={book?collection:title} onCancel={e=>{e.preventDefault();open(false)}}>
   <div className="tidal-row tidal-head">
    {!book&&r?.note&&<Leg reverse={!!r.chosen&&reverseTrip(r.chosen)} ui={ui}/>}
    {book?<PostHeading night={book.item==='gardenia'||book.item==='chime'}>{collection}</PostHeading>:!r&&card&&prize&&g.gallery?
     <button className="relic-reward" data-testid="post-reward" onClick={()=>select({item:prize,stamp:card.id})}>
       <Mini item={prize}/> <span>{collection} · <bdi lang={target}>{pieceName(prize,learn)}</bdi></span> ›
     </button>:<PostHeading night={(r?.route??card?.route)===1}>{r?.note?route(r.route):title}</PostHeading>}
    {g.cases&&<CaseEntry menu={ui} id="cases-post" voting={!!g.cases.vote}/>}
    {mine&&r&&<button data-testid="post-stop" onClick={()=>{
      if(stopping){s.send({type:'post',op:'stop',id:r.id});open(false)}
      else confirm(true)
    }}>{stopping?r.stage==='invite'&&r.leader!==g.me?tx('确认退出','Leave?','確定退出？'):tx('确认结束','End for all?','確定結束？'):tx('退出','Quit','退出')}</button>}
    {stopping&&r&&<button data-testid="post-continue" onClick={()=>confirm(false)}>{tx('取消','Cancel','取消')}</button>}
    <button data-testid="post-back" onClick={()=>open(false)}>{tx('回家','Back','返屋企')}</button>
   </div>
   {visible&&!book&&!r?.note&&<PostGuide g={g} menu={ui} target={target} card={card}/>}
   {ended&&<small role="status">{tx('信已收起，可能有人离开或已超时。可以重新邀请。','The letter closed after an exit or timeout. Invite again to restart.','有人離開或者過咗鐘，封信收起咗。可以再約。')}</small>}
   {s.error&&<small role="alert">{s.error}</small>}
   {book&&!r&&g.gallery?<Book {...{g,s,tx,learn,target,route,select,ui,frame}} gifts={gifts[l]} page={book} read={i=>{setIndex(i);select(undefined)}}/>:
   r?.note?<Crossing key={JSON.stringify([g.code,g.channel,r.id,g.me,r.joined])} r={r} {...props}/>:r?<section>
    <Postmark route={r.route}/>
    {r.chosen||mine&&r.joined.length>=2?<div className="relic-proposal" lang={target} data-testid="post-proposal">
     <Leg ui={ui} reverse={!!r.chosen&&reverseTrip(r.chosen)}/> <strong>{route(r.route)}</strong>
     {g.gallery?.unlocked.includes(r.chosen??keepsake(r.route))&&<p><Mini item={r.chosen??keepsake(r.route)}/>{learn('送达后带回','Bring home','送到就帶返嚟')} · {pieceName(r.chosen??keepsake(r.route),learn)}</p>}
     {r.chosen&&<p>{reverseTrip(r.chosen)
       ?learn('返程罗盘 · 改说地标在礼物的哪一边。','Return compass · Describe the landmark relative to the gift.','回程羅盤 · 掉轉講地標喺禮物邊一邊。')
       :learn('去程地图 · 说说礼物在地标的哪一边。','Outward map · Describe the gift relative to the landmark.','去程地圖 · 講吓禮物喺地標邊一邊。')}</p>}
    </div>:<p lang={target}>{learn('退潮了。帮小港的夜班人把礼物送到窗前吧。','The tide is out. Leave a gift at each night worker’s window.','退潮喇。幫小港返夜更嘅人送份禮物到窗邊啦。')}</p>}
    <p>{r.joined.map(id=>partyName(g,id,g.players.find(p=>p.id===id)?.name)).join(' + ')} · {r.joined.length}/4</p>
    {g.me===r.leader?<button className="primary" data-testid="post-open" disabled={r.joined.length<2} onClick={()=>s.send({type:'post',op:'open',id:r.id})}>{tx('与已同意的人拆信','Open with those who joined','同應承咗嘅人拆信')}</button>:mine?
      <p>{tx('等发信人拆信','Waiting for the sender','等寄信人拆信')}</p>:<div className="tidal-row">
       <button className="primary" data-testid="post-join" onClick={()=>s.send({type:'post',op:'join',id:r.id})}>{tx('我来送','Count me in','我嚟送')}</button>
       <button data-testid="post-decline" onClick={()=>{s.send({type:'post',op:'decline',id:r.id});open(false)}}>{tx('这次不了','Not this time','今次唔喇')}</button>
      </div>}
    <small>{tx('邀请保留两分钟，拆信后有十五分钟。','Invite lasts 2 min. Delivery lasts 15 min.','邀請留兩分鐘，拆信後有十五分鐘。')}</small>
   </section>:<>
    {card&&<section className="tidal-card" key={card.id} data-testid="post-album">
      <TidePrint route={card.route} lang={target} stamp={<Postmark route={card.route}/>}
        heading={<strong lang={target}><Leg reverse={card.reverse} ui={ui}/> {route(card.route)}　✓</strong>}
        label={tx('明信片','Postcard','明信片')}
        description={card.route
          ?learn('月牙下，两位旅伴坐在栈桥上，望着花市的灯火。','Two travellers sit on the pier under a crescent moon, facing the flower market lights.','月牙下，兩位旅伴坐喺棧橋上，望住花墟嘅燈火。')
          :learn('夕阳下，两位旅伴坐在栈桥上，远处灯塔亮起。','Two travellers sit on the pier at sunset as the lighthouse comes on.','日落嗰陣，兩位旅伴坐喺棧橋上，遠處嘅燈塔着咗。')}/>
      <p lang={target}>{card.reverse?tale(keepsake(card.route,true),learn):card.route?learn('花摊留了一小把栀子，香气一路跟到了家。','A few gardenias from the stall scented our walk home.','花檔留低幾朵梔子花，一路香到返屋企。'):learn('守塔人亮了两次灯。第二次，是在跟我们道晚安。','The keeper flashed twice. The second light meant good night.','守塔人閃咗兩次燈。第二次係同我哋講早唞。')}</p>
      <div className="tidal-drops">{card.drops.map((dest,i)=><div key={i}><Icon index={i}/> {i===card.mine?tx('我','Me','我'):tx('同伴','Partner','同伴')} · <span lang={target}>{gifts[l][i]} → {places[l][dest]}</span></div>)}</div>
      {post!.cards.length>1&&<button className="tidal-turn" onClick={()=>setIndex((index+1)%post!.cards.length)}>{tx('翻页','Turn page','揭下一頁')} {index+1}/{post!.cards.length}</button>}
      {!card.archived&&<><p>{card.next===undefined?tx('下次一起去','Next time together','下次一齊去'):tx('约好了','See you there','約好咗')} · {card.votes}/{card.drops.length}</p>
      {card.next===undefined&&card.votes===card.drops.length&&<small role="status">{tx('想去的地方不同，还可以改选。','Different stops. You can change your pick.','想去嘅地方唔同，仲可以改。')}</small>}
      <div className="tidal-row">{([0,1] as const).map(k=><button key={k} data-testid={'post-plan-'+k} disabled={card.next!==undefined} aria-pressed={(card.next??card.vote)===k} onClick={()=>s.send({type:'post',op:'plan',route:k,id:card.id})}>{card.next===k?'✓ ':''}{route(k)}</button>)}</div></>}
    </section>}
    {post?.busy?<p>{tx('有一封信正在投递','A delivery is in progress','有人送緊信')}</p>:<>
    {!card&&<p lang={target}>{learn('灯塔寄来一封信，要两个人一起拆。','A letter from the lighthouse takes two to open.','燈塔寄咗封信嚟，要兩個人一齊拆。')}</p>}
    <small>{tx('家园保留最近四枚邮戳，仅同行者能翻看。','Last four stamps per home. Only participants can look inside.','屋企留低最近四個郵戳，淨係同行嘅人睇到。')}</small>
    {g.hostId===g.me?<button data-testid="post-invite" className="primary" disabled={available<2||!!g.party} onClick={invite}>{tx('邀请家人拆信','Invite housemates','邀請屋企人拆信')} · {available}/4</button>:<small>{tx('请房主发起邀约','Ask the host to invite you','請屋主發出邀請')}</small>}
    {available<2&&<p>{tx('把房间码发给语伴','Share your room code','將房號畀語伴')} · {g.code}</p>}
    </>}
   </>}
   {visible&&<PostTide night={book?book.item==='gardenia'||book.item==='chime':(r?.route??card?.route)===1}/>}
  </dialog>
 </>
}
