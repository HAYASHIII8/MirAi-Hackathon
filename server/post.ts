import {drawRelay,viewRelay,seal,stampFields,type Relay} from './relay.ts'
import {randomInt,randomUUID} from 'node:crypto'
import type {Coast,PostAction,PostView} from '../shared/post.ts'
import {canGroup,type Home,type Member} from './model.ts'
import {check,object,plain,Rejection} from './guard.ts'
import {coastOf,reverseTrip,type Exhibit} from '../shared/gallery.ts'
import {choose,collect,forgetCard,parseGallery} from './gallery.ts'
import {complete,park,routeOf} from './caseLog.ts'

export type Letter={
  selected?:true
  chosen?:Exhibit
  id:string
  expires:number
  invited:string[]
  team:string[]
  route:Coast
  attempt:number
  parcels:{cell:number;landmark:number;direction:number}[]
  relay?:Relay
  placed:Record<string,number>
}
export type Stamp={
  reverse?:true
  closed?:true
  id:string
  route:Coast
  owners:string[]
  drops:number[]
  votes:Record<string,Coast>
  next?:Coast
}

export function parsePost(raw:Record<string,unknown>):PostAction{
  const type='post',op=raw.op
  if(op==='exhibit'||op==='invite'&&'item' in raw)return parseGallery(raw)
  if(op==='invite'){object(raw,['type','op']);return {type,op}}
  const id=plain(raw.id,64)
  switch(op){
    case 'open':case 'join':case 'decline':case 'stop':case 'forget':
      object(raw,['type','op','id'])
      return {type,op,id}
    case 'plan':
      object(raw,['type','op','id','route'])
      check(raw.route===0||raw.route===1)
      return {type,op,id,route:raw.route}
    case 'say':
      object(raw,['type','op','id','text','attempt'])
      check(raw.attempt===undefined||typeof raw.attempt==='number'&&Number.isSafeInteger(raw.attempt)&&raw.attempt>=0)
      return {type,op,id,text:plain(raw.text,96),...(raw.attempt===undefined?{}:{attempt:raw.attempt})}
    case 'place':{
      object(raw,['type','op','id','cell','attempt','batch','stamp'])
      const {cell,attempt}=raw
      check(typeof cell==='number'&&Number.isInteger(cell)&&cell>=0&&cell<=8)
      check(typeof attempt==='number'&&Number.isSafeInteger(attempt)&&attempt>=0)
      return {type,op,id,cell,attempt,...stampFields({stamp:raw.stamp,batch:raw.batch})}
    }
    default:throw new Rejection('INVALID_INPUT')
  }
}

// For each gift draw a unique stop and a neighbouring landmark. Direction
// names are interpreted in map coordinates, with north at the top.
function parcels(n:number,previous?:Letter['parcels']){
  const cells=Array.from({length:9},(_,i)=>i)
  return Array.from({length:n},(_,i)=>{
    // A tide change reroutes every undelivered parcel, never just its label.
    const options=cells.filter(c=>c!==previous?.[i]?.cell)
    const cell=options[randomInt(options.length)]
    cells.splice(cells.indexOf(cell),1)
    const candidates=[-3,1,3,-1].map((v,direction)=>({landmark:cell-v,direction}))
      .filter(({landmark:l})=>l>=0&&l<9&&(l%3===cell%3||Math.floor(l/3)===Math.floor(cell/3)))
    return {cell,...candidates[randomInt(candidates.length)]}
  })
}

// Short-lived table talk is never part of a Home, checkpoint, or chat history.
const lines=new WeakMap<Letter,{sender:number;text:string;attempt?:number}[]>()
export function letter(h:Home){
  return h.letter&&h.letter.expires>Date.now()?h.letter:undefined
}
export function stepAway(h:Home,id:string){
  const r=letter(h)
  if(!r)return
  if(r.team[0]===id||r.parcels.length&&r.team.includes(id))delete h.letter
  else{
    r.invited=r.invited.filter(q=>q!==id)
    r.team=r.team.filter(q=>q!==id)
    if(r.invited.length<2)delete h.letter
  }
}

const latest=(h:Home,crew:string[])=>h.stamps?.find(s=>!s.closed&&s.owners.length===crew.length&&s.owners.every(id=>crew.includes(id)))
function routeFor(h:Home,r:Letter):Coast{
  if(r.chosen)return coastOf(r.chosen)
  const last=latest(h,r.team)
  return last?.next??(last?.route===0?1:0)
}
export function postView(h:Home,id:string):PostView{
  const r=letter(h)
  const view:PostView={busy:!!r,wall:h.gallery?.wall??h.stamps?.[0]?.route,cards:[]}
  for(const s of h.stamps??[]){
    const mine=s.owners.indexOf(id)
    if(mine<0)continue
    view.cards.push({id:s.id,mine,archived:latest(h,s.owners)!==s,route:s.route,reverse:s.reverse,drops:s.drops,next:s.next,vote:s.votes[id],votes:Object.keys(s.votes).length})
  }
  if(!r||!r.invited.includes(id))return view
  const mine=r.team.indexOf(id)
  if(r.parcels.length&&mine<0)return view
  const reverse=r.chosen&&reverseTrip(r.chosen)
  const hint=r.parcels[(mine+(reverse?r.team.length-1:1))%r.team.length]
  view.round={
    selected:r.selected,
    id:r.id,stage:hint?'map':'invite',leader:r.team[0],joined:r.team,
    chosen:r.chosen,route:hint||mine<0?r.route:routeFor(h,r),attempt:r.attempt,lines:lines.get(r)??[],
    ribbon:hint?viewRelay(r.relay,mine,id):undefined,
    placed:r.team.flatMap((p,i)=>r.placed[p]===undefined?[]:[i]),myCell:r.placed[id],
    note:hint?{landmark:hint.landmark,direction:reverse?(hint.direction+2)%4:hint.direction}:undefined
  }
  return view
}
export function post(h:Home,p:Member,m:PostAction,host:string,people:Member[]){
  const id=p.id
  const r=letter(h)
  const online=people.map(q=>q.id)
  check(h.members.includes(id)&&online.includes(id),'NOT_MEMBER')
  if(m.op==='exhibit')return choose(h,m.item,m.version,'display')
  if(m.op==='forget')return forgetCard(h,id,m.id)
  if(m.op==='invite'){
    check(!r&&id===host,'POST_BUSY')
    check(people.length>=2,'NEED_PLAYERS')
    check(canGroup(people),'INCOMPATIBLE_TEAM')
    if('item' in m)choose(h,m.item,m.version,'pack')
    const chosen='item' in m?m.item:undefined
    h.letter={id:randomUUID(),expires:Date.now()+120000,invited:online,team:[id],
      attempt:0,chosen,route:chosen?coastOf(chosen):0,placed:{},parcels:[]}
    return
  }
  if(m.op==='plan'){
    const s=h.stamps?.find(s=>s.id===m.id)
    check(s&&s.owners.includes(id)&&latest(h,s.owners)===s&&s.next===undefined,'POST_CHANGED')
    s.votes[id]=m.route
    if(s.owners.every(q=>s.votes[q]===m.route))s.next=m.route
    return
  }
  check(r&&r.id===m.id&&r.invited.includes(id),'POST_CHANGED')
  if(m.op==='decline'||m.op==='stop'){
    stepAway(h,id)
    return
  }
  if(m.op==='join'){
    check(!r.parcels.length,'POST_CHANGED')
    if(!r.team.includes(id))r.team.push(id)
    return
  }
  check(r.team.includes(id),'POST_CHANGED')
  if(m.op==='open'){
    check(!r.parcels.length&&r.team[0]===id,'POST_CHANGED')
    check(r.team.length>=2&&r.team.every(q=>online.includes(q)),'NEED_PLAYERS')
    check(canGroup(people.filter(q=>r.team.includes(q.id))),'INCOMPATIBLE_TEAM')
    r.route=routeFor(h,r)
    r.invited=[...r.team]
    r.parcels=parcels(r.team.length)
    r.relay=drawRelay(r.team.length)
    r.expires=Date.now()+900000
    park(h,{mail:r})
    h.prepared=h.prepared.filter(q=>!r.team.includes(q))
    return
  }
  check(r.parcels.length,'POST_CHANGED')
  if(m.op==='say'){
    check(m.attempt===undefined||m.attempt<=r.attempt,'POST_CHANGED')
    lines.set(r,[...(lines.get(r)??[]).slice(-5),{sender:r.team.indexOf(id),text:m.text,...(m.attempt===undefined?{}:{attempt:m.attempt})}])
    return
  }
  check(m.op==='place'&&m.attempt===r.attempt,'POST_CHANGED')
  check(r.team.every(q=>online.includes(q)),'POST_AWAY')
  check(r.placed[id]===undefined||r.placed[id]===m.cell,'POST_CHANGED')
  seal(r.relay,id,m.stamp,m.batch,'POST_CHANGED')
  r.placed[id]=m.cell
  if(!r.team.every(q=>r.placed[q]!==undefined)){park(h,{mail:r});return}
  const back=r.chosen&&reverseTrip(r.chosen)
  const {outgoing,sealed}=r.relay!
  if(!r.team.every((q,i)=>r.placed[q]===r.parcels[i].cell&&sealed[q]===outgoing[(i+(back?1:-1)+r.team.length)%r.team.length])){
    // Keep the trip and its annotated conversation. The tide changes every pending stop.
    r.parcels=parcels(r.team.length,r.parcels)
    r.relay=drawRelay(r.team.length,r.attempt+2)
    r.attempt++
    r.placed={}
    park(h,{mail:r})
    return
  }
  const stamp:Stamp={id:r.id,route:r.route,owners:r.team,drops:r.team.map(q=>r.placed[q]),votes:{}}
  if(r.chosen&&reverseTrip(r.chosen))stamp.reverse=true
  collect(h,stamp)
  complete(h,r.team,routeOf(r))
  const saved=h.caseLog?.pages.find(p=>p.team.length===r.team.length&&p.team.every(q=>r.team.includes(q)))?.saved
  if(saved?.[routeOf(r)])saved[routeOf(r)]=saved[routeOf(r)].filter(s=>'mail' in s&&s.mail.id!==r.id)
  h.stamps=[stamp,...(h.stamps??[])].slice(0,4)
  delete h.letter
}
