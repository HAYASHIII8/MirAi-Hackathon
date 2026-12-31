import {clear,route,open,approach,floor,wire,nearest,gap,obstacles,anchor,type Face} from '../shared/path.ts'
import {piece} from '../shared/decor.ts'
import {galleryView} from './gallery.ts'
import {Cases,plannedMode} from './cases.ts'
import {complete,freshEpoch,keyOf,migrate,park,rotate} from './caseLog.ts'
import {caseScoped,firstPlan} from '../shared/cases.ts'
import { Live } from './live.ts'
import type { Flow } from './flow.ts';
import type { History } from './history.ts';
import { createHash, randomBytes, randomUUID } from 'node:crypto';
import {letter,post,postView,stepAway} from './post.ts'
import { Parties } from './party.ts';
import { Living } from './living.ts';
import { type ClientMessage, type GameState, type ServerMessage } from '../shared/index.ts';
import {drawRelay} from './relay.ts'
import {deal} from './witness.ts'
import { recap } from './records.ts';
import { canRegroup, hasClues, recoverVotes, start, phase, reseat, activate, solve, reward, projection } from './adventure.ts';
import { social, socialView, blocked } from './social.ts';
import {message as eastMessage} from '../content/east.ts'
import {yue} from '../content/yue.ts'
import {LANGUAGES,type Language} from '../shared/index.ts'
import { getCatHint, getNextGuide } from '../ai/index.ts';
import { check, Rejection } from './guard.ts';
import { canGroup, compatible, draw, newCode, type Run, type Home, type Member } from './model.ts';

// R1 could have persisted a label guessed from a later profile. An equal
// tag by itself is insufficient. Keep the original bytes in the checkpoint,
// but only publish text in the closed set emitted by our guide for this tag.
// A template update may hide an older guide until it is explicitly audited.
const guides=new Map<Language,Set<string>>()
function readableGuide(lang:Language,text:unknown):text is string {
  if(!LANGUAGES.includes(lang)||typeof text!=='string')return false
  if(!guides.has(lang)){
    const catalog=new Set<string>()
    for(let level=0;level<=3;level++){
      catalog.add(getNextGuide(lang,level))
      for(let step=0;step<12;step++)catalog.add(getNextGuide(lang,level,step))
    }
    guides.set(lang,catalog)
  }
  return guides.get(lang)!.has(text)
}

export interface Peer {
  member?: Member;
  delta?: boolean;
  snapshotNo?:number
  motion?:{revision?:number;last:number;credit:number;halt:boolean;scope:string;walk:number;serial:number;facing?:Face};
  flow:Flow;
  send: (message: ServerMessage) => void;
  close: () => void;
}

function hash(token: string) {
  return createHash('sha256').update(token).digest('hex');
}
// Old run keys contain original member IDs. Keep those SQLite keys internal.
function publicChannel(room:string){return hash(room)}
function include(ids: string[], id: string) {
  if (!ids.includes(id)) ids.push(id);
}
const spawn = {x:50,y:72};

export interface GameStore {
  homes: Map<string, Home>;
  members: Map<string, Member>;
  commit(): void;
}

export class Game {
  private db: GameStore;
  private serial=0
  private clock:()=>number=()=>performance.now()
  // Scene and order counters live only on the current connection. They carry
  // no answer tickets or private evidence and are never stored in the save.
  private prepare(peer:Peer,p:Member,h?:Home,r?:Run){
    const phase=r?.phase??(h?'home':'lobby')
    const scope=JSON.stringify([p.code,phase,h&&this.channel(h,p.id),r?.chapter,r?.story?.step,phase==='split'?r?.rooms[p.id]:null])
    if(peer.motion?.scope===scope){
      if(peer.motion.revision!==r?.revision){peer.motion.revision=r?.revision;peer.motion.walk=randomBytes(6).readUIntBE(0,6)||1;peer.motion.halt=true}
      return
    }
    peer.motion={scope,revision:r?.revision,walk:randomBytes(6).readUIntBE(0,6)||1,serial:++this.serial,last:this.clock(),credit:1,halt:true}
    const walls=obstacles(phase,h?.placements??[])
    const occupied=[...this.online.values()].filter(q=>q!==peer&&q.motion?.scope===scope&&q.member?.code===p.code)
    const busy=(a:Member|{x:number;y:number})=>occupied.some(q=>gap(floor(q.member!),floor(a))<36)
    // Establish distinct entry points once. Never rearrange a walking player.
    const start=wire(nearest(floor(p),walls))
    const alt=peer.delta&&busy(start)&&[30,70,10,90,50].flatMap(x=>[72,18].map(y=>wire(nearest(floor({x,y}),walls)))).find(q=>!busy(q))
    if(alt||gap(p,start)>.0001)Object.assign(p,alt||start)
  }
  private online = new Map<string,Peer>();
  private live=new Live()
  private living=new Living()
  private parties=new Parties(id=>this.player(id),(h,id)=>this.present(h,id),(h,save)=>{
    if(save)this.db.commit()
    this.publish(h.code)
  })
  private queue = new Map<string,number>();
  private cases=new Cases(this.parties,id=>this.player(id),(h,id)=>this.present(h,id))
  private history: History;

  constructor(db: GameStore, history:History,privateClock?:()=>number) { this.history=history; this.db = db;
    if(privateClock)this.clock=privateClock;
    for(const h of this.db.homes.values()){
      migrate(h)
      for(const run of Object.values(h.runs??{}))if(run.story&&!run.signals){
        deal(run)
        if(run.phase==='split'||run.phase==='reunion'){
          phase(run,'split')
          run.story.activated=[]
          run.revision=(run.revision??0)+1
        }
      }
      // Legacy private prose has no reliable language when its tag is missing.
      // Never copy today's profile target into historical metadata.
      for(const run of Object.values(h.runs??{})){
        if(!run.reviewLang||typeof run.reviewLang!=='object'||Array.isArray(run.reviewLang))run.reviewLang={}
        run.review??={}
        recoverVotes(run)
        if(run.story&&!run.relay&&run.phase==='split'){
          delete run.picks
          run.relay=drawRelay(run.team.length)
          run.revision=(run.revision??0)+1
        }
      }
      if(h.letter?.parcels.length&&!h.letter.relay){
        const r=h.letter
        r.placed={}
        r.attempt++
        r.relay=drawRelay(r.team.length,r.attempt+1)
      }
      if(h.letter?.parcels.length)park(h,{mail:h.letter})
      // Prior saves contain only zh/en. Preserve all evidence and canonical validation.
      for(const run of Object.values(h.runs??{})) for(const e of run.dynamic?.evidence??[]){
        if(!e.text.ja||!e.text.ko){const [ja,ko]=eastMessage(e.text.zh); e.text.ja??=ja; e.text.ko??=ko}
        if(!('yue' in (e.text as object))) e.text.yue=yue(e.text.zh)
      }
    }
  }

  dispose(){this.parties.dispose()}
  private player(id: string) { return this.db.members.get(id)!; }
  private run(h:Home,id:string) { return h.runs[h.current[id]]; }
  private channel(h:Home,id:string) {
    const r = this.run(h,id);
    const mail=letter(h)
    if(mail?.parcels.length&&mail.team.includes(id)&&mail.selected)return h.code+'/mail-'+mail.id
    if(r?.visit&&r.phase!=='home')return h.code+'/'+r.visit
    return h.code + '/' + (r && r.phase!=='home' ? h.current[id] : 'home');
  }
  private present(h:Home,id:string) { return this.online.has(id) && this.player(id).code === h.code; }
  // Offers are ephemeral. Never accept a caller-supplied list of travellers.
  private offers=new WeakMap<Home,{roster:string;id:string}>()
  private readyOffer(h:Home){
    const online=h.members.filter(id=>this.present(h,id))
    const going=online.filter(id=>h.prepared.includes(id))
    if(going.length<2||going.length===online.length||!going.includes(this.parties.host(h))||
      letter(h)||this.parties.active(h)||!canGroup(online.map(id=>this.player(id)))){
      this.offers.delete(h)
      return
    }
    const roster=JSON.stringify([online,going])
    const last=this.offers.get(h)
    if(last?.roster===roster)return last.id
    const id=randomUUID()
    this.offers.set(h,{roster,id})
    return id
  }
  private participants(h: Home,id:string) {
    const r = this.run(h,id);
    return r && r.phase !== 'home' ? r.team : h.members;
  }

  expireVoices(){
    for(const code of new Set(this.history.expire().map(room=>room.split('/')[0])))this.publish(code)
  }
  private recipients(h:Home,p:Member){
    const channel=this.channel(h,p.id)
    return this.participants(h,p.id).filter(id=>id!==p.id&&!blocked(p,this.player(id))&&this.channel(h,id)===channel)
  }
  private sound(h:Home,p:Member){
    const members=this.recipients(h,p).map(id=>({id,peer:this.present(h,id)?this.online.get(id):undefined}))
    return this.live.resolve(this.online.get(p.id)!,this.channel(h,p.id),members)
  }

  private practiceLocked(p:Member) {
    // A suspended team can keep a run even if a different team is currently in the home.
    return this.queue.has(p.id) || [...this.db.homes.values()].some(home=>
      !!letter(home)?.team.includes(p.id)||home.members.includes(p.id) && Object.values(home.runs).some(r=>r.phase!=='home' && r.team.includes(p.id)));
  }

  // Per live connection, never in the checkpoint. A takeover, restart or
  // roster change cannot reuse an old packet. Already accepted seals persist.
  private ballots=new WeakMap<Run,{phase:Run['phase'];revision:number;step?:number;tickets:WeakMap<Peer,string>}>()
  private roundTicket(run:Run,peer:Peer,issue=false){
    const revision=run.revision??0,step=run.story?.step
    let ballot=this.ballots.get(run)
    if(!ballot||ballot.phase!==run.phase||ballot.revision!==revision||ballot.step!==step){
      if(!issue)return
      ballot={phase:run.phase,revision,step,tickets:new WeakMap()}
      this.ballots.set(run,ballot)
    }
    let ticket=ballot.tickets.get(peer)
    if(!ticket&&issue){
      ticket=randomBytes(16).toString('hex')
      ballot.tickets.set(peer,ticket)
    }
    return ticket
  }

  // An absent investigator can park a separate campaign. Once the remaining
  // crew have inspected their items, reconcile without needing a hidden vote.
  private reconcileClues(h:Home,r:Run){
    if(r.phase!=='split')return
    const here=r.team.filter(id=>this.parties.inRun(h,r,id))
    if(here.length>=2&&here.length<r.team.length&&here.every(id=>hasClues(r,id)))this.parties.prune(h,r)
  }

  private view(p:Member):GameState {
    const h = p.code ? this.db.homes.get(p.code) : undefined;
    const run = h && this.run(h,p.id);
    const conn=this.online.get(p.id)!
    this.prepare(conn,p,h,run)
    const visibleScene=projection(run,p)
    if(visibleScene.scene&&run){
      const inspected=run.inspected[p.id]??[]
      if(visibleScene.story&&!inspected.includes('switch')&&!visibleScene.story.relayOnly){
        const ribbon=visibleScene.story.ribbon
        visibleScene.story={...visibleScene.story,ribbon:ribbon?{round:ribbon.round,batch:ribbon.batch}:undefined}
      }
      visibleScene.scene={...visibleScene.scene,items:visibleScene.scene.items.map(o=>
        inspected.includes(o.id)||visibleScene.story?.relayOnly&&o.id==='switch'?o:{...o,text:''})}
    }
    if(!h)this.live.leave(this.online.get(p.id)!)
    const room = run?.phase === 'split' ? run.rooms[p.id] : null;
    const visible = h ? this.participants(h,p.id).filter(id=>!room || run?.rooms[id]===room)
      : [...this.online.keys()].filter(id=>!this.player(id).code && !blocked(p,this.player(id)));
    const homes = [...this.db.homes.values()].filter(home=>home.members.includes(p.id)||home.standby?.includes(p.id)).map(home=>{
      const save = this.run(home,p.id);
      const standby=home.standby?.includes(p.id)
      return {code:home.code,standby,names:standby?[]:home.members.map(id=>this.player(id).profile.name),
        chapter:save?.chapter ?? 1,phase:save?.phase ?? 'home' as const};
    });
    const party=h&&(run&&run.phase!=='home'?run:this.parties.active(h))
    return {
      cases:h?this.cases.view(h,p,this.online.get(p.id)!):undefined,
      investigating:run&&run.team.includes(p.id)&&this.parties.inRun(h!,run,p.id)?
       run.phase==='station'?run.team.filter(id=>!run.inspected[id]?.includes('sign')):
       run.phase==='split'?run.team.filter(id=>!hasClues(run,id)||run.story&&!run.story.activated.includes(id)&&run.picks?.[id]===undefined):undefined:undefined,
      snapshotNo:conn.delta?(conn.snapshotNo=(conn.snapshotNo??0)+1):undefined,
      voteRound:h&&run&&canRegroup(run)&&run.team.includes(p.id)&&this.parties.inRun(h,run,p.id)
        ?this.roundTicket(run,this.online.get(p.id)!,true):undefined,
      answerRound:h&&run?.phase==='reunion'&&run.team.includes(p.id)&&this.parties.inRun(h,run,p.id)
        ?this.roundTicket(run,this.online.get(p.id)!,true):undefined,
      gallery:h&&(!run||run.phase==='home')?galleryView(h):undefined,
      post:h&&(!run||run.phase==='home')?postView(h,p.id):undefined,
      releasable:h?this.parties.releasable(h,p.id).map(id=>({id,name:this.player(id).profile.name})):undefined,
      recap:run?.phase==='split'||run?.phase==='reunion'
        ? run.story?run.practice?[]:recap(run.story.step,p.profile.target):[projection({...run,phase:'station'},p).scene!.task]
        :undefined,
      squad:run?.phase==='split'?run.team.map(id=>{
        const {name,country,target}=this.player(id).profile
        return {id,name,country,target}
      }):undefined,
      personalNote:run?.phase==='reunion'&&run.team.length>=2?projection({...run,phase:'split'},p).scene?.items[0]?.text:undefined,
      decor:h&&(!run||run.phase==='home')?{version:h.layoutVersion??0,undo:!!h.undo?.[p.id]}:undefined,
      poses:h&&(!run||run.phase==='home')?this.living.poses.filter(a=>h.members.includes(a.actor)&&this.present(h,a.actor)&&(a.accepted||a.actor===p.id||a.partner===p.id||a.item)):[],
      party:h&&party?this.parties.view(h,party):undefined,
      practiceLocked:this.practiceLocked(p), me:p.id, code:p.code, phase:run?.phase ?? (h ? 'home':'lobby'), matching:this.queue.has(p.id),
      social:socialView(p,this.db.members,this.db.homes,id=>this.online.has(id)),
      homes, mode:run?.mode, review:run?.team.includes(p.id)&&run.reviewLang?.[p.id]===p.profile.target&&readableGuide(p.profile.target,run.review[p.id])?run.review[p.id]:undefined, ...visibleScene,walk:conn.motion?.walk,
      hostId:h?this.parties.host(h):null,
      chapter:run?.chapter ?? 1,room,
      players:visible.map(id=>{
        const q = this.player(id);
        const other = h && this.run(h,id);
        const same = !h || (this.present(h,id) &&
          (run === other || (run?.phase ?? 'home')==='home' && (other?.phase ?? 'home')==='home'));
        const motion=same?this.online.get(id)?.motion:undefined
        return {...q.profile,id,serial:motion?.serial,facing:motion?.facing,x:same?q.x:50,y:same?q.y:72,online:same,preferences:q.preferences};
      }),
      discovered:run?.phase==='station'?run.team.filter(id=>run.inspected[id]?.includes('sign')).length:undefined,
      prepared:h?.prepared ?? [], ready:run?.ready ?? [], inspected:run?.inspected[p.id] ?? [],
      hearing:h?this.sound(h,p).view:undefined,
      channel:h?publicChannel(this.channel(h,p.id)):undefined,
      readyOffer:h&&this.parties.host(h)===p.id?this.readyOffer(h):undefined,
      roster:h?this.participants(h,p.id).map(id=>({...this.player(id).profile,id,online:this.present(h,id)&&this.channel(h,id)===this.channel(h,p.id)})):undefined,
      messages:h ? this.history.list(this.channel(h,p.id),p.id).filter(m=>!blocked(p,this.player(m.from))) : [],
      souvenirs:h?.gifts.map(id=>{
        const gift = reward(id,p.profile.target);
        const m = h.memories?.[id];
        const self=m?.team.find(q=>q.id===p.id)
        if (!m||!self) return gift;
        const en = p.profile.target === 'en';
        const yue = p.profile.target==='yue';
        const memory = p.profile.target==='ja' ? (m.ending==='garden'?'庭に返事が届いた。':m.ending==='station'?'駅に返事が届いた。':'一緒に謎を解いた。')
          : p.profile.target==='ko' ? (m.ending==='garden'?'정원에 답장이 왔어요.':m.ending==='station'?'역에 답장이 왔어요.':'함께 수수께끼를 풀었어요.')
          : m.ending === 'garden' ? (en?'A letter reached the garden.':yue?'封回信送咗去花園。':'回信送到了花园。')
          : m.ending === 'station' ? (en?'A letter reached the station.':yue?'封回信送咗去車站。':'回信送到了车站。')
          : en ? 'We solved the mystery together.':yue?'我哋一齊解開咗個謎。':'我们一起解开了谜题。';
        return {...gift,signed:!!self.name,earnedAt:m.at,partners:m.team.filter(q=>q.id!==p.id&&q.name&&
          this.db.members.has(q.id)&&!blocked(p,this.player(q.id))).map(q=>q.name),memory};
      }) ?? [], placements:h?.placements ?? []
    };
  }

  private notify(id:string) {
    const peer = this.online.get(id);
    if (peer) peer.send({type:'state',state:this.view(this.player(id))});
  }
  private publish(code: string | null, ids?: string[]) {
    for(const [id,peer] of this.online){
      const p=this.player(id),h=p.code?this.db.homes.get(p.code):undefined
      if(p.code===code&&(!ids||ids.includes(id)))this.prepare(peer,p,h,h&&this.run(h,id))
    }
    for (const [id,peer] of this.online) {
      const p = this.player(id);
      if (p.code === code && (!ids || ids.includes(id))) peer.send({type:'state',state:this.view(p)});
    }
  }

  private hello(peer: Peer, msg: Extract<ClientMessage,{type:'hello'}>) {
    check(!peer.member,'ALREADY_CONNECTED');
    const token = msg.token ?? randomBytes(32).toString('base64url');
    const digest = hash(token);
    let p = [...this.db.members.values()].find(m => m.digest === digest);
    if (msg.token) check(p,'INVALID_TOKEN');
    if (!p) {
      p = {id:randomUUID(),digest,profile:msg.profile,code:null,...spawn};
      this.db.members.set(p.id,p);
      try{this.db.commit()}catch(error){this.db.members.delete(p.id);throw error}
    }
    const previous = this.online.get(p.id);
    if(p.code)this.cases.reset(this.db.homes.get(p.code)!)
    if(p.code)this.offers.delete(this.db.homes.get(p.code)!)
    this.online.set(p.id,peer);
    this.parties.resume(p.id,p.code?this.db.homes.get(p.code):undefined)
    peer.member = p;
    peer.delta=msg.delta;
    previous?.close();
    if(p.code){
      const h=this.db.homes.get(p.code)!
      const r=this.run(h,p.id)
      if(r)this.reconcileClues(h,r)
    }
    peer.send({type:'welcome',token,id:p.id});
    this.publish(p.code);
    for (const id of p.friends ?? []) this.notify(id);
  }

  disconnect(peer: Peer) {
    const p = peer.member;
    if (!p || this.online.get(p.id) !== peer) return;
    this.live.leave(peer)
    this.online.delete(p.id);
    this.living.clear(p.id)
    if(p.code){
      const h=this.db.homes.get(p.code)!
      this.cases.reset(h)
      this.offers.delete(h)
      this.parties.reserve(h,p.id)
    }
    this.queue.delete(p.id);
    this.publish(p.code);
    for (const id of p.friends ?? []) this.notify(id);
  }


  private create(team: Member[]) {
    check(canGroup(team) && team.every(m=>!m.code) && new Set(team).size===team.length,'INCOMPATIBLE_TEAM');
    let code = newCode();
    while (this.db.homes.has(code)) code = newCode();
    const h: Home = {code,members:team.map(m=>m.id),gifts:[],placements:[],prepared:[],runs:{},current:{}};
    this.db.homes.set(code,h);
    const before=team.map(({x,y,code})=>({x,y,code}))
    for(const p of team)Object.assign(p,spawn,{code})
    try{this.db.commit()}catch(error){
      this.db.homes.delete(code)
      team.forEach((p,i)=>Object.assign(p,before[i]))
      throw error
    }
    for(const p of team)this.queue.delete(p.id)
    this.publish(null)
    this.publish(code)
  }

  private enter(h:Home,p:Member) {
    if (!h.members.includes(p.id)) {
      check(h.members.length < 4,'HOME_FULL');
      check(compatible([...h.members.map(id=>this.player(id)),p]),'COUNTRY_LIMIT');
      check(h.members.every(id=>!blocked(p,this.player(id))),'INVALID_CODE');
      h.members.push(p.id);
      h.standby=h.standby?.filter(id=>id!==p.id)
    }
    p.invites = p.invites?.filter(i=>i.code!==h.code);
    this.queue.delete(p.id);
    Object.assign(p,spawn,{code:h.code});
    this.parties.reserveMissing(h)
  }

  private leave(h:Home,p:Member) {
    stepAway(h,p.id)
    this.living.clear(p.id)
    this.parties.detach(h,p.id)
    delete h.current[p.id]
    if(h.undo)delete h.undo[p.id]
    h.members = h.members.filter(id=>id!==p.id);
    h.prepared = h.prepared.filter(id=>id!==p.id);
    for (const [key,run] of Object.entries(h.runs)) if (run.team.includes(p.id)) {
      reseat(run,run.team.filter(id=>id!==p.id).map(id=>this.player(id)))
      if(run.team.length)continue
      delete h.runs[key];
    }
    if (!h.members.length) this.db.homes.delete(h.code);
    this.history.leave(h.code,p.id,!h.members.length,Object.keys(h.runs));
    Object.assign(p,spawn,{code:null});
  }

  private communicate(p: Member,h: Home,msg: Extract<ClientMessage,{type:'chat'|'voice'|'mic'}>) {
    const channel = this.channel(h,p.id);
    if(msg.type==='mic')return this.sound(h,p).send(msg.audio,msg.grant,msg.request)
    const group=this.recipients(h,p)
    const audience=[p.id,...group]
    // Legacy voice frames cannot bypass live consent or enter history silently.
    if(msg.type==='voice')check(msg.nonce,'VOICE_CONFIRM_REQUIRED')
    const {nonce}=msg;
    check(!nonce||msg.channel===publicChannel(channel),'CHANNEL_CHANGED');
    const ack=()=>{if(nonce)this.online.get(p.id)?.send({type:'ack',nonce})};
    if(nonce&&this.history.seen(channel,p.id,nonce)){
      ack();
      return this.notify(p.id);
    }
    if(msg.type==='voice'||(msg.recipients&&!msg.to))check(msg.recipients&&msg.recipients.length===group.length&&
      group.every(id=>msg.recipients!.includes(id)),'AUDIENCE_CHANGED')
    const to=msg.type==='chat'?msg.to:undefined;
    check(!to || (to !== p.id && audience.includes(to)),'INVALID_RECIPIENT');
    const recipients = to ? [p.id,to] : audience;
    const id=randomUUID();
    const entry={id,from:p.id,name:p.profile.name,to,at:Date.now(),...(msg.topic?{topic:msg.topic}:{}),
      ...(msg.type==='chat'?{text:msg.text}:{text:'',voice:msg.audio.length})};
    const expired=this.history.append(channel,recipients,entry,nonce??id,msg.type==='voice'?msg.audio:'');
    ack();
    // Only deliver additions/removals to their respective original audiences.
    // Full history is restored by state snapshots on reconnect or channel change.
    for(const uid of new Set([...recipients,...(expired?.audience??[])])){
      const target=this.online.get(uid);
      if(!target||!this.present(h,uid)||this.channel(h,uid)!==channel)continue;
      if(target.delta){
        target.send({type:'timeline',channel:publicChannel(channel),entry:recipients.includes(uid)?entry:undefined,
          expired:expired?.audience.includes(uid)?expired.id:undefined});
      }else{
        this.notify(uid);
      }
    }
  }

  handle(peer: Peer,msg: ClientMessage) {
    // Correlate voice refusals at the game boundary in both transports.
    // Unrelated errors and clients using the original wire shape are unchanged.
    if((msg.type==='listen'||msg.type==='openMic'||msg.type==='closeMic'||msg.type==='mic')&&msg.request!==undefined){
      try{return this.dispatch(peer,msg)}catch(error){
        if(!(error instanceof Rejection))throw error
        return peer.send({type:'error',code:error.message,message:error.message,voiceCommand:msg.type,request:msg.request})
      }
    }
    return this.dispatch(peer,msg)
  }
  private dispatch(peer: Peer,msg: ClientMessage) {
    if (msg.type === 'hello') return this.hello(peer,msg);
    const p = peer.member;
    check(p && this.online.get(p.id) === peer,'UNAUTHORIZED');
    if(msg.type==='read')return peer.flow.receive(msg.mark);
    if(msg.type==='ping')return peer.send({type:'pong'});
    const old = p.code;
    const h = old ? this.db.homes.get(old) : undefined;

    const run = h && this.run(h,p.id);
    if(h&&caseScoped(msg.type))check((msg as {caseEpoch?:string}).caseEpoch===p.caseEpoch,'STALE_STEP')
    if(h&&p.caseEpoch&&msg.type==='chat')check(msg.nonce,'CHANNEL_CHANGED')
    if((msg.type==='move'||msg.type==='inspect'||msg.type==='use')&&msg.walk!==undefined){
      this.prepare(peer,p,h,run)
      if(msg.walk!==peer.motion?.walk)return this.notify(p.id)
    }
    if(msg.type==='closeMic'){if(h)this.sound(h,p).close(msg.scope,msg.request);return}
    if(msg.type==='myVoice')return peer.send({type:'myVoice',...this.history.mine(p.id,msg.offset)})
    if(msg.type==='recall'){
      // A delete is owner-only, independent of membership. Never expose the old
      // channel, recipients or PCM to an author who no longer has read access.
      const room=this.history.owned(msg.id,p.id)
      if(typeof room!=='string'){
        const visible=h&&this.history.list(this.channel(h,p.id),p.id).some(m=>m.id===msg.id&&m.voice&&!blocked(p,this.player(m.from)))
        throw new Rejection(visible?'UNAUTHORIZED':'UNAVAILABLE')
      }
      this.history.recall(room,msg.id,p.id)
      peer.send({type:'ack',nonce:msg.id})
      return this.publish(room.split('/')[0])
    }
    if (msg.type === 'move') {
      this.prepare(peer,p,h,run)
      const motion=peer.motion!
      const from=floor(p),to=floor(msg),distance=gap(from,to)
      if(h&&distance>1e-6){
        const stamp=this.clock(),walls=obstacles(run?.phase??'home',h.placements)
        const credit=Math.min(34,motion.credit+Math.max(0,stamp-motion.last)*.056)
        // Only short swept steps are admitted. Waiting does not buy a teleport.
        let cost=distance
        if(distance<=12&&!clear(from,to,walls)){
          // One stream sample can span a turn. Charge the entire valid
          // detour; a straight chord through the corner is never the path.
          const via=route(from,to,walls)
          cost=via.length&&gap(via.at(-1)!,to)<.001
            ?via.reduce((n,q,i)=>n+gap(via[i-1]??from,q),0):Infinity
        }
        if(msg.walk!==motion.walk||cost>12||cost>credit+.001||
           (!open(to,walls)&&open(from,walls))){
          // Correct the local traveller from a fresh generation, never commit the rejected target.
          motion.walk=randomBytes(6).readUIntBE(0,6)||1
          motion.halt=true
          this.notify(p.id)
          throw new Rejection('TOO_FAR')
        }
        motion.credit=Math.max(0,credit-cost)
        motion.last=stamp
      }
      motion.halt=msg.halt===true||distance<1e-6&&motion.halt
      const posed=this.living.poses.some(a=>a.actor===p.id||a.partner===p.id)
      if(posed)this.living.clear(p.id)
      p.x = msg.x; p.y = msg.y;
      if(peer.motion){peer.motion.serial=++this.serial;peer.motion.facing=msg.facing}
      if(posed)return this.publish(old);
      for(const [id,target] of this.online){
        const q=this.player(id);
        if(q.code!==old||blocked(p,q)||h&&this.channel(h,id)!==this.channel(h,p.id))continue;
        if(run?.phase==='split'&&run.rooms[id]!==run.rooms[p.id])continue;
        if(target.delta)target.send({type:'position',id:p.id,x:p.x,y:p.y,facing:peer.motion?.facing,serial:peer.motion?.serial});
        else this.notify(id);
      }
      return;
    }
    if (msg.type === 'dress') {
      check(msg.profile.country===p.profile.country && msg.profile.name===p.profile.name);
      if(msg.profile.target!==p.profile.target){
        check(!this.practiceLocked(p),'IN_PROGRESS');
        if(h) h.prepared=h.prepared.filter(id=>id!==p.id);
      }
      p.profile=msg.profile;
    } else if (msg.type === 'preferences') {
      p.preferences = msg.preferences;
    } else if (msg.type === 'social') {
      const q = this.db.members.get(msg.to);
      check(q,'INVALID_RECIPIENT');
      const visible = h ? h.members.includes(q.id) : !q.code && this.online.has(q.id);
      social(p,q,h,visible,msg.action);
      if(msg.action==='block'){this.living.clear(p.id);if(h){stepAway(h,p.id);this.publish(h.code)}}
      this.db.commit();
      this.notify(p.id);
      if (msg.action!=='report') this.notify(q.id);
      return;
    } else if (msg.type === 'switchHome') {
      if (msg.code) {
        const next = this.db.homes.get(msg.code);
        check(next && (next.members.includes(p.id)||next.standby?.includes(p.id)),'NOT_MEMBER');
        this.enter(next,p);
      } else Object.assign(p,spawn,{code:null});
      this.living.clear(p.id)
      if(h&&p.code!==old){
        stepAway(h,p.id)
        if(run?.readyOnly)this.parties.detach(h,p.id,run,true)
        else if(run&&(run.phase==='station'||run.ready.length||run.phase==='reunion'||Object.keys(run.picks??{}).length)&&
          run.team.some(id=>this.parties.inRun(h,run,id)))this.parties.detach(h,p.id)
        else if(run)this.reconcileClues(h,run)
      }
      if (h) h.prepared = h.prepared.filter(id=>id!==p.id);
    } else if (!h) {
      switch (msg.type) {
        case 'create': return this.create([p]);
        case 'join': {
          const home = this.db.homes.get(msg.code);
          check(home,'INVALID_CODE');
          this.enter(home,p);
          break;
        }
        case 'cancelMatch':
          this.queue.delete(p.id);
          return this.publish(null,[p.id]);
        case 'match': {
          const size = msg.size ?? 2;
          this.queue.set(p.id,size);
          const pool = [...this.queue].filter(([,n]) => n === size).map(([id]) => this.player(id));
          const team = draw(pool,size,p);
          if (!team) return this.publish(null,[p.id]);
          return this.create(team);
        }
        default: throw new Rejection('NOT_IN_HOME');
      }
    } else {
      const atHome = !run || run.phase==='home';
      if(run&&(msg.type==='activate'||msg.type==='reunite'||msg.type==='answer')){
        check((msg.revision??0)===(run.revision??0),'STALE_STEP')
      }
      const posting=letter(h)
      if(msg.type==='ready'||msg.type==='start'){
        check(msg.plan===h.departure?.id||!h.departure&&msg.plan===firstPlan,'DEPARTURE_CHANGED')
        if(msg.type==='start'&&h.departure)check(msg.mode===h.departure.mode&&!this.parties.active(h),'DEPARTURE_CHANGED')
      }
      if(posting){
        check(msg.type!=='start'&&msg.type!=='board','POST_BUSY')
        if(posting.team.includes(p.id))check(!['ready','gesture','acceptPose','use'].includes(msg.type),'POST_BUSY')
        if(msg.type==='gesture')check(!posting.team.includes(msg.to),'POST_BUSY')
      }
      switch (msg.type) {
        case 'case':{
          const going=this.cases.act(h,p,peer,msg)
          if(going){
            this.offers.delete(h)
            for(const id of going){this.living.clear(id);Object.assign(this.player(id),spawn)}
          }
          break
        }
        case 'post':{
          const shelf=msg.op==='exhibit'||msg.op==='forget'
          check(atHome&&(shelf||!this.parties.active(h)),'IN_PROGRESS')
          const people=h.members.filter(id=>this.present(h,id)).map(id=>this.player(id))
          if(!posting&&!shelf&&msg.op!=='invite'&&msg.op!=='plan')this.publish(h.code)
          post(h,p,msg,this.parties.host(h),people)
          if(msg.op==='invite'||msg.op==='join'){
            this.living.clear(p.id)
            h.prepared=h.prepared.filter(id=>id!==p.id)
          }
          if(msg.op!=='say')this.parties.watchPost(h)
          if(msg.op==='say')return this.publish(h.code,posting?.team)
          break
        }
        case 'checkText':{
          const room=this.channel(h,p.id)
          check(msg.channel===publicChannel(room),'CHANNEL_CHANGED')
          const confirmed=msg.nonces.filter(n=>this.history.seen(room,p.id,n))
          return peer.send({type:'textReceipts',channel:msg.channel,confirmed})
        }
        case 'listen':
          this.sound(h,p).listen(msg.on,msg.scope,msg.request)
          return this.publish(h.code)
        case 'openMic':return this.sound(h,p).open(msg.scope,msg.request)
        case 'removeSignature':{
          const signer=h.memories?.[msg.id]?.team?.find(q=>q.id===p.id)
          check(signer,'UNAVAILABLE')
          signer.name=''
          break
        }
        case 'replay': {
          const row=this.history.audio(this.channel(h,p.id),msg.id,p.id)
          check(typeof row?.sender==='string'&&!blocked(p,this.player(row.sender))&&
            typeof row.pcm==='string'&&row.pcm,'UNAVAILABLE')
          return peer.send({type:'voice',id:msg.id,from:row.sender,audio:row.pcm})
        }
        case 'leave': this.leave(h,p); break;
        case 'chat': case 'voice': case 'mic': return this.communicate(p,h,msg);
        case 'ready':
          check(atHome||run.phase==='split'&&!run.ready.length,'WRONG_PHASE');
          if(msg.plan===firstPlan&&!h.departure)h.departure={mode:plannedMode(h),id:firstPlan}
          if (msg.ready) include(h.prepared,p.id);
          else h.prepared = h.prepared.filter(id=>id!==p.id);
          break;
        case 'freeSeat': {
          this.parties.freeSeat(h,p.id,msg.id)
          break
        }
        case 'board': {
          check(atHome,'WRONG_PHASE')
          this.parties.board(h,p)
          if(this.run(h,p.id)?.visit)freshEpoch(p)
          this.living.clear(p.id)
          Object.assign(p,spawn)
          break
        }
        case 'retreat':
          check(run&&!atHome&&run.phase!=='solved','WRONG_PHASE')
          this.parties.detach(h,p.id,run,true)
          Object.assign(p,spawn)
          break
        case 'use':case 'gesture':case 'release':case 'acceptPose':case 'undo':case 'place':
          check(atHome,'WRONG_PHASE');
          if(msg.type==='use'){
            check(msg.walk===peer.motion?.walk&&peer.motion?.halt,'TOO_FAR')
            const o=h.placements.find(u=>piece(u)===msg.item)
            check(o&&gap(floor(p),nearest(anchor(o),obstacles('home',h.placements)))<=12.01,'TOO_FAR')
          }
          this.living.handle(h,p,msg,id=>h.members.includes(id)&&this.present(h,id)&&(this.run(h,id)?.phase??'home')==='home'?this.player(id):undefined)
          break;
        case 'start': {
          const current=this.parties.active(h)
          check(!current?.readyOnly,'IN_PROGRESS')
          const partial=msg.readyOffer!==undefined
          if(partial){
            check(atHome&&!current,'IN_PROGRESS')
            check(this.parties.host(h)===p.id&&this.readyOffer(h)===msg.readyOffer,'DEPARTURE_CHANGED')
          }
          const team = h.members.filter(id=>this.present(h,id)&&(!partial||h.prepared.includes(id))).map(id=>this.player(id));
          check(canGroup(team),'INCOMPATIBLE_TEAM');
          check(atHome || run.team.some(id=>!this.present(h,id)) || team.some(m=>!run.team.includes(m.id)),'WRONG_PHASE');
          // New residents board explicitly instead of resetting a live case.
          check(!atHome||!current||h.members.filter(id=>this.present(h,id)&&(this.run(h,id)?.phase??'home')==='home').length>=2,'IN_PROGRESS')
          const parties=[current,...team.map(m=>this.run(h,m.id))]
          check(parties.every(r=>!r||r.phase==='home'||!r.ready.length&&r.phase!=='solved'&&
            r.phase!=='reunion'&&!r.team.some(id=>this.parties.reserved(h,id))),'IN_PROGRESS')
          check(team.length>=2,'NEED_PLAYERS')
          check(team.every(m=>h.prepared.includes(m.id)),'WAIT_READY')
          const key = (!current&&h.departure?this.cases.resume(h,team,msg.mode??'quick'):undefined)??start(h,team,msg.mode ?? 'quick');
          if(h.departure&&!h.runs[key].visit)rotate(h.runs[key])
          if(partial)h.runs[key].readyOnly=true
          this.offers.delete(h)
          for (const m of team) {
            this.living.clear(m.id)
            if(h.departure)freshEpoch(m)
            h.current[m.id]=key;
            Object.assign(m,spawn);
          }
          h.prepared = [];
          break;
        }
        case 'split':
          check(run?.phase==='station','WRONG_PHASE');
          this.parties.prune(h,run)
          check(run.team.length>=2,'NEED_PLAYERS')
          check(run.team.every(id=>run.inspected[id]?.includes('sign')),'WAIT_DISCOVERY')
          phase(run,'split');
          break;
        case 'inspect':
          check(run&&!atHome&&run.team.includes(p.id)&&this.parties.inRun(h,run,p.id),'INVALID_ITEM')
          if(msg.id==='clerk'){
            check(msg.walk===peer.motion?.walk&&peer.motion?.halt&&gap(floor(p),{x:80,y:151})<=14.01,'TOO_FAR')
            return peer.send({type:'clerk',walk:peer.motion.walk})
          }
          {
            const target=projection(run,p).scene?.items.find(i=>i.id===msg.id)
            check(target,'INVALID_ITEM')
            check(msg.walk===peer.motion?.walk&&peer.motion?.halt,'TOO_FAR')
            check([0,1,2,3].some(slot=>gap(floor(p),approach(target,slot))<=12.01),'TOO_FAR')
          }
          include(run.inspected[p.id] ??= [],msg.id);
          this.reconcileClues(h,run)
          break;
        case 'hint': {
          check(run && !atHome,'WRONG_PHASE');
          const hintScene=projection(run,p).scene!
          const seen=run.inspected[p.id]??[]
          const text = !seen.length?hintScene.task:getCatHint({scene:{...hintScene,items:hintScene.items.filter(i=>seen.includes(i.id))},profile:p.profile,level:msg.level,bodyOnly:true,storyStep:run.story?.step});
          if (msg.level >= (run.hints[p.id] ?? 0)) {
            run.hints[p.id] = msg.level;
            if (run.story) (run.hintSteps ??= {})[p.id] = run.story.step;
          }
          this.db.commit();
          return peer.send({type:'hint',text});
        }
        case 'activate':
          check(run,'WRONG_PHASE');
          // A switch to another home can suspend the old squad before its
          // first vote. Reconcile those seats before waiting on all switches.
          this.parties.prune(h,run)
          if((run.revision??0)!==(msg.revision??0))break
          activate(run,p.id,msg.step,msg.button,msg.stamp,msg.batch);
          break;
        case 'reunite':
          check(run?.phase==='split','WRONG_PHASE');
          check(run.inspected[p.id]?.length,'INSPECT_FIRST');
          check(!run.story || run.story.activated.includes(p.id),'ACTIVATE_FIRST');
          check(canRegroup(run),'WAIT_DISCOVERY')
          check(run.team.includes(p.id)&&this.parties.inRun(h,run,p.id),'UNAUTHORIZED')
          check(msg.voteRound!==undefined&&msg.voteRound===this.roundTicket(run,peer),'STALE_STEP')
          this.parties.prune(h,run)
          if(!canRegroup(run)||(run.revision??0)!==(msg.revision??0))break
          include(run.ready,p.id);
          if(run.team.every(id=>run.ready.includes(id)))phase(run,'reunion');
          break;
        case 'answer':
          check(run,'WRONG_PHASE');
          check(run.phase==='reunion','WRONG_PHASE')
          check(run.team.filter(id=>this.parties.inRun(h,run,id)).length>=2,'NEED_PLAYERS')
          check(run.team.includes(p.id)&&this.parties.inRun(h,run,p.id),'UNAUTHORIZED')
          check(msg.revision===(run.revision??0)&&msg.answerRound!==undefined
            &&msg.answerRound===this.roundTicket(run,peer),'STALE_STEP')
          const stage=keyOf(run)
          solve(h,run,p,msg.answer,msg.ending,run.team.map(id=>this.player(id)));
          if((run.phase as Run['phase'])!=='reunion')complete(h,run.team,stage,run.practice)
          // sign clears seals on both a unanimous result and a collective retry.
          if(!run.seals)this.ballots.delete(run)
          break;
        case 'home':
          check(run?.phase==='solved','WRONG_PHASE');
          if(run.practice){
            const key=h.current[p.id]
            for(const q of run.team)if(h.current[q]===key)delete h.current[q]
            delete h.runs[key]
            break
          }
          run.chapter = Math.min(run.story ? 4 : 2,run.chapter+1);
          phase(run,'home');
          break;
        default: throw new Rejection('WRONG_PHASE');
      }
    }
    if(h&&(['retreat','leave','home'].includes(msg.type)||msg.type==='switchHome'&&old!==p.code)){
      for(const q of msg.type==='home'&&run?run.team:[p.id]){
        const actor=this.player(q)
        if(actor.caseEpoch)freshEpoch(actor)
      }
    }
    this.db.commit();
    this.publish(old);
    if (p.code !== old) this.publish(p.code);
  }
}
