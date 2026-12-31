import {randomUUID} from 'node:crypto'
import {fits,piece,standBy} from '../shared/decor.ts'
import {FURNITURE,type ClientMessage,type Pose} from '../shared/index.ts'
import type {Member,Home} from './model.ts'
import {check} from './guard.ts'

export class Living {
  poses:Pose[]=[]
  clear(id:string){
    this.poses=this.poses.filter(a=>a.actor!==id&&a.partner!==id)
  }
  handle(h:Home,p:Member,msg:ClientMessage,available:(id:string)=>Member|undefined){
    const mine=this.poses.find(a=>a.actor===p.id||a.partner===p.id)
    const occupied=(item:string)=>this.poses.some(a=>a.item===item&&available(a.actor))
    switch(msg.type){
      case 'place': {
        check(msg.version===undefined||msg.version===(h.layoutVersion??0),'LAYOUT_CHANGED')
        const {id,x,y,slot}=msg
        check(FURNITURE.some(k=>k===id)||(!slot&&h.gifts.includes(id)),'INVALID_ITEM')
        const after={id,x,y,...(slot?{slot}:{})}
        const key=piece(after)
        check(!occupied(key)&&fits(after,h.placements),'NO_SPACE')
        const before=h.placements.find(o=>piece(o)===key)
        for(const [user,u] of Object.entries(h.undo??{})) if(piece(u.after)===key)delete h.undo![user]
        h.undo??={}
        h.undo[p.id]={before,after}
        h.layoutVersion=(h.layoutVersion??0)+1
        h.placements=h.placements.filter(o=>piece(o)!==key).concat(after)
        break
      }
      case 'undo': {
        const u=h.undo?.[p.id]
        check(u&&!occupied(piece(u.after))&&(!u.before||fits(u.before,h.placements,true)),'NO_SPACE')
        h.placements=h.placements.filter(o=>piece(o)!==piece(u.after))
        if(u.before)h.placements.push(u.before)
        delete h.undo![p.id]
        h.layoutVersion=(h.layoutVersion??0)+1
        break
      }
      case 'use': {
        const o=h.placements.find(o=>piece(o)===msg.item)
        check(o&&FURNITURE.some(k=>k===o.id)&&!occupied(msg.item),'INVALID_ITEM')
        this.clear(p.id)
        if(msg.walk===undefined)Object.assign(p,standBy(o))
        this.poses.push({actor:p.id,item:msg.item})
        break
      }
      case 'gesture': {
        const q=available(msg.to)
        check(q&&q!==p&&p.friends?.includes(q.id)&&!mine&&!this.poses.some(a=>a.actor===q.id||a.partner===q.id),'INVALID_RECIPIENT')
        check(Math.hypot(q.x-p.x,q.y-p.y)<=20,'TOO_FAR')
        this.poses.push({actor:p.id,partner:q.id,gesture:msg.gesture,request:randomUUID(),accepted:false})
        break
      }
      case 'acceptPose': {
        check(mine?.partner===p.id&&!mine.accepted&&mine.request===msg.request&&p.friends?.includes(mine.actor),'INVALID_RECIPIENT')
        const q=available(mine.actor)
        check(q&&Math.hypot(q.x-p.x,q.y-p.y)<=20,'TOO_FAR')
        mine.accepted=true
        break
      }
      case 'release':this.clear(p.id);break
    }
  }
}
