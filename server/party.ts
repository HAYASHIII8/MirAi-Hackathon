import {stepAway} from './post.ts'
import {park} from './caseLog.ts'
import type {GameState} from '../shared/index.ts'
import {phase,reseat} from './adventure.ts'
import {check} from './guard.ts'
import {canGroup,type Home,type Member,type Run} from './model.ts'

function include(ids:string[],id:string){
  if(!ids.includes(id))ids.push(id)
}

// Transport and identity belong to Game. These rules depend only on the
// current member and presence callbacks, including after a socket takeover.
export class Parties {
  private player:(id:string)=>Member
  private present:(h:Home,id:string)=>boolean
  private changed:(h:Home,save:boolean)=>void
  constructor(player:Parties['player'],present:Parties['present'],changed:Parties['changed']){
    this.player=player
    this.present=present
    this.changed=changed
  }
  private run(h:Home,id:string){return h.runs[h.current[id]]}
  reserved(h:Home,id:string){
    return this.player(id).code===h.code&&this.grace.has(id)
  }
  resume(id:string,h?:Home){
    clearTimeout(this.grace.get(id))
    this.grace.delete(id)
    this.expired.delete(id)
    if(h){this.reserveMissing(h);this.watchPost(h)}
  }
  private mail=new Map<Home,ReturnType<typeof setTimeout>>()
  watchPost(h:Home){
    clearTimeout(this.mail.get(h))
    this.mail.delete(h)
    const current=h.letter
    if(!current)return
    const timer=setTimeout(()=>{
      this.mail.delete(h)
      if(h.letter!==current)return
      delete h.letter
      this.changed(h,true)
    },Math.max(0,current.expires-Date.now()))
    timer.unref?.()
    this.mail.set(h,timer)
  }
  private grace=new Map<string,ReturnType<typeof setTimeout>>()
  dispose(){
    for(const timer of this.grace.values())clearTimeout(timer)
    this.grace.clear()
    for(const timer of this.mail.values())clearTimeout(timer)
    this.mail.clear()
  }
  private expired=new Set<string>()
  active(h:Home){
    const here=h.members.filter(id=>this.present(h,id))
    const held=h.members.filter(id=>this.reserved(h,id))
    return [...here,...held].map(id=>this.run(h,id)).find(r=>r&&r.phase!=='home')
  }
  host(h:Home){
    return h.members.find(id=>this.present(h,id))??h.members[0]
  }
  releasable(h:Home,id:string){
    // A full home may offer its host a vacant seat only after a real timeout.
    // Keep the disconnected resident's return path and all saved chapters.
    if(h.members.length<4||this.host(h)!==id)return []
    return h.members.filter(q=>this.expired.has(q)&&!this.present(h,q)&&
      this.player(q).code===h.code)
  }
  reserveMissing(h:Home){
    for(const id of h.members){
      if(this.present(h,id)||this.player(id).code!==h.code)continue
      const r=this.run(h,id)
      if(this.expired.has(id)){
        // If everyone went offline together the whole checkpoint was paused.
        if(!h.letter?.team.includes(id)&&(!r||r.phase==='home'||r.phase==='solved'))continue
        this.expired.delete(id)
      }
      this.reserve(h,id)
    }
  }
  inRun(h:Home,r:Run,id:string){
    return this.present(h,id)&&this.run(h,id)===r
  }
  prune(h:Home,r:Run){
    // A traveller can have a separate suspended campaign with another squad.
    // Only prune THIS roster, never their current campaign in another channel.
    for(const id of [...r.team]){
      if(this.inRun(h,r,id)||this.run(h,id)===r&&this.reserved(h,id))continue
      this.detach(h,id,r)
    }
  }
  detach(h:Home,id:string,r=this.run(h,id),retreat=false){
    if(!r||r.phase==='home'||r.phase==='solved')return
    park(h,{run:r})
    const key=Object.keys(h.runs).find(key=>h.runs[key]===r)!
    if(h.current[id]===key)delete h.current[id]
    if(retreat)include(r.returning??=[],id)
    else delete r.returning
    delete r.inspected[id]
    if(r.story)r.story.activated=r.story.activated.filter(q=>q!==id)
    reseat(r,r.team.filter(q=>q!==id).map(q=>this.player(q)),this.expired.has(id)?'expired':'left')
    if(!r.team.length){
      if(r.practice){delete h.runs[key];return}
      // The last voluntary retreat parks completed steps. Reset the current
      // puzzle only, so the same squad can depart together again.
      const returning=h.members.filter(q=>r.returning?.includes(q)&&!h.current[q])
      if(returning.length){
        delete r.returning
        phase(r,'home')
        if(r.story)r.story.activated=[]
        reseat(r,returning.map(q=>this.player(q)))
        for(const q of returning)h.current[q]=key
      }else delete h.runs[key]
    }
  }
  reserve(h:Home,id:string){
    if(this.grace.has(id))return
    const timer=setTimeout(()=>{
      this.grace.delete(id)
      if(this.present(h,id)||!h.members.includes(id))return
      this.expired.add(id)
      const mailed=!!h.letter&&h.members.some(q=>this.present(h,q))
      if(mailed)stepAway(h,id)
      const r=this.run(h,id)
      // When everyone is away keep the saved party intact for the next login.
      if(r&&r.team.some(q=>this.present(h,q)&&this.run(h,q)===r))this.detach(h,id)
      // Once the last early traveller's grace expires, park the checkpoint
      // for the absent squad. Residents at home may then start a fresh trip.
      else if(r?.readyOnly&&h.members.some(q=>this.present(h,q)))this.detach(h,id,r,true)
      const prepared=h.prepared.includes(id)
      h.prepared=h.prepared.filter(q=>q!==id)
      this.changed(h,!!(r||prepared||mailed)&&h.members.some(q=>this.present(h,q)))
    },30000)
    timer.unref?.()
    this.grace.set(id,timer)
  }

  freeSeat(h:Home,actor:string,id:string){
    check(this.releasable(h,actor).includes(id),'SEAT_RESERVED')
    const absent=this.player(id)
    // Also detach a paused run when its last online participant was a
    // spectator. A standby resident must not count toward any live ballot.
    stepAway(h,id)
    this.detach(h,id)
    h.members=h.members.filter(q=>q!==id)
    include(h.standby??=[],id)
    absent.code=null
    this.expired.delete(id)
  }

  board(h:Home,p:Member){
    const r=this.active(h)
    check(r&&(r.phase==='station'||r.phase==='split'||r.phase==='reunion'&&r.team.length===1),'WRONG_PHASE')
    this.prune(h,r)
    const key=Object.keys(h.runs).find(k=>h.runs[k]===r)!
    const team=[...r.team.filter(id=>id!==p.id&&this.run(h,id)===r&&h.members.includes(id)),p.id].map(id=>this.player(id))
    check(team.length>=2,'NEED_PLAYERS')
    check(canGroup(team),'INCOMPATIBLE_TEAM')
    park(h,{run:r})
    delete r.returning
    h.current[p.id]=key
    reseat(r,team,'joined')
    h.prepared=h.prepared.filter(id=>id!==p.id)
  }

  view(h:Home,party:Run):GameState['party']{
    return {
      phase:party.phase,chapter:party.chapter,step:party.story&&party.story.step-Number(!!party.practice&&party.phase==='solved'),size:party.team.length,
      online:party.team.filter(id=>this.inRun(h,party,id)).length,
      grace:party.team.filter(id=>this.run(h,id)===party&&this.reserved(h,id)).length,
      revision:party.revision??0,change:party.change
    }
  }
}
