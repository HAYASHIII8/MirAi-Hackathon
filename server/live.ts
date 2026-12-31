import {randomUUID} from 'node:crypto'
import type {Peer} from './game.ts'
import type {Hearing} from '../shared/index.ts'
import {check} from './guard.ts'

type Session={channel:string; socket:string; ticket?:string; fingerprint?:string; scope:string; grant?:string
 roster?:string; listenScope:string; ticketScope?:string; lastListen:number; listenRequest?:number; lastMic:number; request?:number}

// All three capabilities are ephemeral. The room snapshot is not a microphone
// permit. Only an explicit openMic can mint a permit for this exact audience.
export class Live {
  private sessions=new WeakMap<Peer,Session>()
  private session(peer:Peer,channel:string){
    let s=this.sessions.get(peer)
    if(!s||s.channel!==channel){
      s={channel,socket:randomUUID(),scope:randomUUID(),listenScope:randomUUID(),lastListen:0,lastMic:0}
      this.sessions.set(peer,s)
    }
    return s
  }
  leave(peer:Peer){this.sessions.delete(peer)}
  resolve(peer:Peer,channel:string,members:{id:string;peer?:Peer}[]){
    const self=this.session(peer,channel)
    const listeners:{id:string;name:string}[]=[]
    const sinks:{peer:Peer;ticket:string}[]=[]
    const signature=members.map(m=>{
      if(!m.peer)return [m.id]
      const s=this.session(m.peer,channel)
      if(s.ticket){
        listeners.push({id:m.id,name:m.peer.member!.profile.name})
        sinks.push({peer:m.peer,ticket:s.ticket})
      }
      return [m.id,s.socket,s.ticket]
    })
    // A seat can opt into playback independently of the other seats' tickets.
    // Roster generations include peer connections, so replacing the same name
    // or reconnecting invalidates an in-flight opt-in. Grants also bind tickets.
    const roster=JSON.stringify(signature.map(([id,socket])=>[id,socket]))
    if(roster!==self.roster){
      self.roster=roster
      self.listenScope=randomUUID()
    }
    const fingerprint=JSON.stringify(signature)
    if(fingerprint!==self.fingerprint){
      self.fingerprint=fingerprint
      self.scope=randomUUID()
      delete self.grant;delete self.request
    }
    const view:Hearing={scope:self.scope,listenScope:self.listenScope,listenRequest:self.listenRequest,ticket:self.ticket,listeners,recipients:members.map(m=>m.id)}
    return {view,
      listen(on:boolean,scope:string,request?:number){
        if(request===undefined){
          // A legacy request still requires the full audience scope.
          if(on)check(scope===self.scope&&!self.lastListen,'AUDIENCE_CHANGED')
        }else{
          check(scope===self.listenScope||!on&&scope===self.ticketScope,'AUDIENCE_CHANGED')
          if(request<=self.lastListen)return
          self.lastListen=request
        }
        if(!on){delete self.ticket;delete self.listenRequest;delete self.ticketScope}
        else{
          if(request!==undefined)self.ticket=randomUUID()
          else self.ticket??=randomUUID()
          self.ticketScope=scope
          self.listenRequest=request
        }
      },
      open(scope:string,request?:number){
        check(scope===self.scope,'AUDIENCE_CHANGED')
        if(request===undefined)check(!self.lastMic,'MIC_CLOSED')
        else{
          if(request<=self.lastMic)return
          self.lastMic=request
          delete self.grant;delete self.request
        }
        check(sinks.length,'NO_LISTENERS')
        self.grant=randomUUID()
        self.request=request
        peer.send({type:'armed',grant:self.grant,scope,...(request===undefined?{}:{request})})
      },
      close(scope?:string,request?:number){
        if(request!==undefined){
          if(self.scope!==scope||request<self.lastMic)return
          // Retain a tombstone even if close overtook open.
          self.lastMic=request
        }
        delete self.grant;delete self.request
      },
      send(audio:string,grant?:string,request?:number){
        check(grant&&self.grant===grant&&self.request===request,'MIC_CLOSED')
        for(const sink of sinks)sink.peer.send({type:'mic',ticket:sink.ticket,audio,from:peer.member!.id})
      }
    }
  }
}
