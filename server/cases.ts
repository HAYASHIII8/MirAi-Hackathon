import {randomUUID} from 'node:crypto'
import type {CaseAction,CaseView,LogEntry,Selection} from '../shared/cases.ts'
import {firstPlan} from '../shared/cases.ts'
import type {Mode} from '../shared/index.ts'
import {exhibits,keepsake} from '../shared/gallery.ts'
import {check} from './guard.ts'
import {blocked} from './social.ts'
import {phase,projection,reseat,start} from './adventure.ts'
import {gallery} from './gallery.ts'
import {letter,post,type Letter} from './post.ts'
import {drawRelay} from './relay.ts'
import {canGroup,type Member,type Home,type Run} from './model.ts'
import type {Parties} from './party.ts'
import {describe,freshEpoch,keyOf,page,park,pending,rotate,routeOf,same,take,type Save} from './caseLog.ts'

type Round={stamp:string;tickets:WeakMap<object,string>;reason?:CaseView['reason'];vote?:CaseView['vote']}
type Seat={active?:Run;mail?:Letter;team:string[];online:string[];round:Round}
const binding=(h:Home,id:string)=>h.runs[h.current[id]]
export function plannedMode(h:Home):Mode{
  return h.departure?.mode??h.members.map(id=>binding(h,id)).find(r=>r&&!r.practice)?.mode??'quick'
}
function forDisplay({active,mail,team}:Seat){
  // A single player waiting through reconnect still sees their actual
  // crew’s checkpoints. No one can propose until two are present.
  return team.length<2?(active?.team??mail?.team??team):team
}
function nextStory(h:Home,team:string[]){
  const cleared=page(h,team)?.main??[]
  for(let n=0;n<12;n++)if(!cleared.includes('story:'+n))return 'story:'+n
}
function summary(h:Home,team:string[],mode:Mode){
  const candidate=pending(h,team,mode)?.run??[...team.map(q=>binding(h,q)),...Object.values(h.runs)].find(r=>r&&!r.practice&&r.mode===mode&&same(r.team,team))
  return {mode,id:h.departure?.id??firstPlan,stage:candidate?.story?.step===12?undefined:
    candidate?mode+':'+(candidate.story?.step??candidate.chapter):mode+':'+(mode==='story'?0:1)}
}

// Only snapshots of the exact original crew are eligible, even with equal
// display names. A reconnect can never cast a ballot on an old connection.
export class Cases{
  private rounds=new WeakMap<Home,Round>()
  private parties:Parties
  private player:(id:string)=>Member
  private present:(h:Home,id:string)=>boolean
  constructor(parties:Parties,player:Cases['player'],present:Cases['present']){
    this.parties=parties;this.player=player;this.present=present
  }
  reset(h:Home,reason?:CaseView['reason']){
    const old=this.rounds.get(h)
    this.rounds.set(h,{stamp:'',tickets:new WeakMap(),reason:reason??(old?.vote?'changed':undefined)})
  }
  private seat(h:Home):Seat{
    const active=this.parties.active(h),mail=letter(h)
    const online=h.members.filter(id=>this.present(h,id))
    const going=online.filter(id=>h.prepared.includes(id))
    const team=active?active.team.filter(id=>this.parties.inRun(h,active,id)):
      mail?mail.team.filter(id=>online.includes(id)):
      going.length>=2&&going.includes(this.parties.host(h))?going:online
    const stamp=JSON.stringify([h.members,online,team,team.map(id=>this.player(id).profile.target),
      canGroup(team.map(this.player)),h.prepared,h.departure?.id,
      active&&[active.team,active.visit,active.mode,active.chapter,active.story?.step,
        active.phase,active.revision,active.ready,active.inspected,active.story?.activated,
        active.failed,Object.keys(active.seals??{}),Object.keys(active.picks??{})],
      mail&&[mail.id,mail.team,mail.attempt,mail.parcels.length,Object.keys(mail.placed)]])
    let round=this.rounds.get(h)
    if(!round||round.stamp!==stamp){
      round={stamp,tickets:new WeakMap(),reason:round?.vote?'changed':round?.stamp?undefined:round?.reason}
      this.rounds.set(h,round)
    }
    return {active,mail,team,online,round}
  }
  private available(h:Home,seat:Seat){
    const {active,mail}=seat,team=forDisplay(seat)
    const current=active?keyOf(active):mail?.parcels.length?routeOf(mail):undefined
    const saved=page(h,team)
    const stops:Record<string,LogEntry>={}
    const entry=(id:string)=>stops[id]??={}
    for(const stage of saved?.done??[])entry(stage).done=true
    const slots:Record<string,Save[]>={}
    for(const [stage,values] of Object.entries(saved?.saved??{})){
      slots[stage]=values.filter(s=>!('mail' in s&&s.mail.id===mail?.id))
      const [first,second]=slots[stage]
      if(first)entry(stage).stop=describe(first)
      if(second)entry(stage).previous=describe(second)
    }
    if(current){
      const e=entry(current)
      e.current=true
      e.practice=active?.practice
      if(active?.phase!=='solved'){
        e.previous=e.stop
        e.stop=describe(active?{run:active}:{mail:mail!})
      }
    }
    const restricted:string[]=[]
    if(!team.includes(this.parties.host(h)))restricted.push('post:0','post:1','post:2','post:3')
    else for(const i of [0,1] as const)if(!gallery(h).unlocked.includes(keepsake(i)))restricted.push('post:'+(i+2))
    return {stops,current,slots,restricted}
  }
  view(h:Home,p:Member,peer:object):CaseView{
    const seat=this.seat(h)
    const {active,mail,online,team,round}=seat
    if(!round.tickets.has(peer))round.tickets.set(peer,randomUUID())
    const mine=team.includes(p.id)
    const {stops,current,restricted}=mine?this.available(h,seat):{stops:{},current:undefined,restricted:[]}
    // A returning player may see their own completion/paused markers before
    // their crew gets online. Never list the old crew or private save details.
    const other:NonNullable<CaseView['other']>={}
    const display=forDisplay(seat)
    for(const old of h.caseLog?.pages??[])if(old.team.includes(p.id)&&!same(old.team,display)){
      for(const stage of old.done)(other[stage]??={}).done=true
      for(const [stage,items] of Object.entries(old.saved))if(items.length)(other[stage]??={}).paused=true
    }
    const mode=plannedMode(h)
    const travellers=active?.team??mail?.team??[]
    // Never reveal another room's roster or its private archive through this projection.
    const visible=binding(h,p.id)&&binding(h,p.id).phase!=='home'?active?.team??[]:h.members
    // Home summaries already contain resident names. A traveller gets no
    // new contact IDs, locations or private profile fields for stayers.
    const atHome=online.filter(id=>!travellers.includes(id)&&!visible.includes(id)&&!blocked(p,this.player(id))).map(id=>{
      const name=this.player(id).profile.name
      if(!h.members.some(q=>q!==id&&this.player(q).profile.name===name))return name
      let n=4
      while(n<id.length&&h.members.some(q=>q!==id&&q.startsWith(id.slice(0,n))))n++
      return name+' #'+id.slice(0,n)
    })
    return {ticket:round.tickets.get(peer)!,epoch:p.caseEpoch,
      current,other:Object.keys(other).length?other:undefined,team:team.filter(id=>visible.includes(id)),
      away:visible.filter(id=>!online.includes(id)),
      staying:visible.filter(id=>online.includes(id)&&!travellers.includes(id)),
      homeCount:online.filter(id=>!travellers.includes(id)).length,
      atHome:atHome.length?atHome:undefined,
      travelling:travellers.filter(id=>visible.includes(id)&&online.includes(id)),
      plan:mine?summary(h,team,mode):{mode,id:h.departure?.id??firstPlan},
      main:mine?page(h,display)?.main?.length??0:0,
      nextStory:mine?nextStory(h,display):undefined,
      stops,restricted,vote:mine?round.vote:undefined,reason:mine?round.reason:undefined,
      pendingMail:!!mail&&!mail.parcels.length,canPlan:!active&&!mail&&!round.vote}
  }
  private choice(h:Home,seat:Seat,pick:Selection){
    const {stage,way}=pick
    const {current,slots,stops,restricted}=this.available(h,seat)
    const entry=stops[stage]
    check(!restricted.includes(stage),'INVALID_ITEM')
    check(way!=='begin'||!entry?.done&&!entry?.stop,'DEPARTURE_CHANGED')
    if(way==='begin'||way==='again')return
    check(way==='previous'?entry?.previous:entry?.stop&&(current!==stage||seat.active?.phase==='solved'),'DEPARTURE_CHANGED')
    const pos=way==='continue'||current===stage&&seat.active?.phase!=='solved'?0:1
    const chosen=slots[stage]?.[pos]
    check(chosen,'DEPARTURE_CHANGED')
    return chosen
  }
  act(h:Home,p:Member,peer:object,msg:CaseAction){
    const seat=this.seat(h)
    const {active,mail,team,round}=seat
    check(round.tickets.get(peer)===msg.ticket,'DEPARTURE_CHANGED')
    if(msg.op==='plan'){
      check(!active&&!mail&&!round.vote,'IN_PROGRESS')
      h.departure={mode:msg.mode,id:randomUUID()}
      h.prepared=[]
      this.reset(h)
      return
    }
    check(team.includes(p.id),'UNAUTHORIZED')
    check(team.length>=2,'NEED_PLAYERS')
    check(!mail||mail.parcels.length,'POST_BUSY')
    const people=team.map(this.player)
    check(canGroup(people),'INCOMPATIBLE_TEAM')
    if(msg.op==='offer'){
      check(!round.vote,'DEPARTURE_CHANGED')
      this.choice(h,seat,msg)
      round.vote={stage:msg.stage,way:msg.way,id:randomUUID(),yes:[p.id]}
      round.reason=undefined
      return
    }
    const vote=round.vote
    check(vote&&vote.id===msg.vote,'DEPARTURE_CHANGED')
    if(msg.op==='no'){this.reset(h,'cancelled');return}
    check(!vote.yes.includes(p.id),'DEPARTURE_CHANGED')
    if(vote.yes.length+1<team.length){vote.yes.push(p.id);return}
    const slot=this.choice(h,seat,vote)
    this.enter(h,seat,vote,people,slot)
    this.rounds.delete(h)
    return team
  }
  private enter(h:Home,seat:Seat,pick:Selection,people:Member[],slot?:Save){
    const {active,mail,team}=seat
    const [kind,index]=pick.stage.split(':'),n=Number(index)
    const host=this.parties.host(h)
    let next:Run|undefined,delivery:Letter|undefined
    // Validate on a scratch home first. Invalid targets never unseat the current party.
    if(kind==='post'){
      if(slot&&'mail' in slot){
        delivery=structuredClone(slot.mail)
        delivery.id=randomUUID()
        delivery.expires=Date.now()+900000
        if(delivery.relay)delivery.relay.batch=drawRelay(0).batch
      }else{
        const scratch:Home={...h,letter:undefined,caseLog:undefined,gallery:structuredClone(gallery(h))}
        const leader=this.player(host)
        post(scratch,leader,{type:'post',op:'invite',item:exhibits[n],version:scratch.gallery!.version},host,people)
        const id=scratch.letter!.id
        for(const q of people)if(q!==leader)post(scratch,q,{type:'post',op:'join',id},host,people)
        post(scratch,leader,{type:'post',op:'open',id},host,people)
        delivery=scratch.letter
      }
    }else{
      if(slot&&'run' in slot){
        next=structuredClone(slot.run)
        this.validate(next)
      }else{
        const scratch:Home={...h,runs:{},current:{}}
        const practice=kind==='story'&&(pick.stage!==nextStory(h,team)||pick.way==='again')
        const key=start(scratch,people,kind as Mode,{chapter:kind==='story'?1+Math.floor(n/3):n,step:n,practice})
        next=scratch.runs[key]
      }
      rotate(next)
      if(active?.readyOnly||seat.online.length>team.length)next.readyOnly=true
    }
    if(slot)take(h,team,pick.stage,slot)
    if(active){
      park(h,{run:active})
      const key=h.current[team[0]]
      for(const q of active.team)if(h.current[q]===key)delete h.current[q]
      if(active.phase==='solved'&&!active.practice){
        active.chapter=Math.min(active.story?4:2,active.chapter+1)
        phase(active,'home')
      }else delete h.runs[key]
    }
    if(mail)park(h,{mail})
    delete h.letter
    h.prepared=[]
    if(next){
      // A direct departure at a chapter boundary supersedes the empty
      // home cursor for that chapter. Carry the crew's private reviews.
      if(!next.practice&&next.story)for(const [key,prior] of Object.entries(h.runs)){
        if(prior.phase!=='home'||prior.practice||!same(prior.team,team)||prior.story?.step!==next.story.step)continue
        next.review={...prior.review,...next.review}
        next.reviewLang={...prior.reviewLang,...next.reviewLang}
        delete h.runs[key]
      }
      const key=next.visit!
      h.runs[key]=next
      h.departure={id:randomUUID(),mode:next.mode}
      for(const q of team)h.current[q]=key
    }
    if(delivery){
      delivery.selected=true
      h.letter=delivery
      park(h,{mail:delivery})
      if(h.gallery)h.gallery.version=randomUUID()
    }
    this.parties.watchPost(h)
    // Include residents who can board. A delayed join from the previous
    // case cannot silently add them to the replacement group.
    for(const id of seat.online)freshEpoch(this.player(id))
  }
  private validate(run:Run){
    const people=run.team.map(this.player)
    const recorded=run.story?.team??run.dynamic?.input.players
    if(recorded?.some(v=>this.player(v.id).profile.target!==v.target)){
      reseat(run,people,'joined')
      phase(run,'station')
      if(run.story)run.story.activated=[]
    }
    for(const p of people)projection(run,p)
  }
  resume(h:Home,people:Member[],mode:Mode){
    const team=people.map(q=>q.id)
    const record=pending(h,team,mode)
    if(!record)return
    const run=structuredClone(record.run)
    this.validate(run)
    rotate(run)
    take(h,team,keyOf(run),record)
    const key=run.visit!
    h.runs[key]=run
    return key
  }
}
