import { createHash, randomBytes, randomUUID } from 'node:crypto';
import { FURNITURE, type ChatMessage, type ClientMessage, type GameState, type ServerMessage } from '../shared/index.ts';
import { start, phase, activate, solve, reward, projection } from './adventure.ts';
import { social, socialView, blocked } from './social.ts';
import { getHint } from '../ai/index.ts';
import { Checkpoint } from './checkpoint.ts';
import { check, Rejection } from './guard.ts';
import { canGroup, compatible, draw, newCode, type Home, type Member } from './model.ts';

export interface Peer {
  member?: Member;
  send: (message: ServerMessage) => void;
  close: () => void;
}

function hash(token: string) {
  return createHash('sha256').update(token).digest('hex');
}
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
  private online = new Map<string,Peer>();
  private queue = new Map<string,number>();
  private inbox = new Map<string,ChatMessage[]>();

  constructor(dir: string, db?: GameStore) { this.db = db ?? new Checkpoint(dir); }

  private player(id: string) { return this.db.members.get(id)!; }
  private run(h:Home,id:string) { return h.runs[h.current[id]]; }
  private channel(h:Home,id:string) {
    const r = this.run(h,id);
    return h.code + '/' + (r && r.phase!=='home' ? h.current[id] : 'home');
  }
  private present(h:Home,id:string) { return this.online.has(id) && this.player(id).code === h.code; }
  private participants(h: Home,id:string) {
    const r = this.run(h,id);
    return r && r.phase !== 'home' ? r.team : h.members;
  }

  private view(p:Member):GameState {
    const h = p.code ? this.db.homes.get(p.code) : undefined;
    const run = h && this.run(h,p.id);
    const room = run?.phase === 'split' ? run.rooms[p.id] : null;
    const visible = h ? this.participants(h,p.id).filter(id=>!room || run?.rooms[id]===room)
      : [...this.online.keys()].filter(id=>!this.player(id).code && !blocked(p,this.player(id)));
    const homes = [...this.db.homes.values()].filter(home=>home.members.includes(p.id)).map(home=>{
      const save = this.run(home,p.id);
      return {code:home.code,names:home.members.map(id=>this.player(id).profile.name),
        chapter:save?.chapter ?? 1,phase:save?.phase ?? 'home' as const};
    });
    return {
      me:p.id, code:p.code, phase:run?.phase ?? (h ? 'home':'lobby'), matching:this.queue.has(p.id),
      social:socialView(p,this.db.members,this.db.homes,id=>this.online.has(id)),
      homes, mode:run?.mode, review:run?.review[p.id], ...projection(run,p),
      hostId:h?.members.find(id=>this.present(h,id)) ?? h?.members[0] ?? null,
      chapter:run?.chapter ?? 1,room,
      players:visible.map(id=>{
        const q = this.player(id);
        const other = h && this.run(h,id);
        const same = !h || (this.present(h,id) &&
          (run === other || (run?.phase ?? 'home')==='home' && (other?.phase ?? 'home')==='home'));
        return {...q.profile,id,x:same?q.x:50,y:same?q.y:72,online:same,preferences:q.preferences};
      }),
      prepared:h?.prepared ?? [], ready:run?.ready ?? [], inspected:run?.inspected[p.id] ?? [],
      messages:h ? (this.inbox.get(this.channel(h,p.id)+'/'+p.id) ?? []).filter(m=>!blocked(p,this.player(m.from))) : [],
      souvenirs:h?.gifts.map(id=>{
        const gift = reward(id,p.profile.target);
        const m = h.memories?.[id];
        if (!m) return gift;
        const en = p.profile.target === 'en';
        const memory = m.ending === 'garden' ? (en?'A letter reached the garden.':'回信送到了花园。')
          : m.ending === 'station' ? (en?'A letter reached the station.':'回信送到了车站。')
          : en ? 'We solved the mystery together.':'我们一起解开了谜题。';
        return {...gift,earnedAt:m.at,partners:m.team.filter(q=>q.id!==p.id).map(q=>q.name),memory};
      }) ?? [], placements:h?.placements ?? []
    };
  }

  private notify(id:string) {
    const peer = this.online.get(id);
    if (peer) peer.send({type:'state',state:this.view(this.player(id))});
  }
  private publish(code: string | null, ids?: string[]) {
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
      this.db.commit();
    }
    const previous = this.online.get(p.id);
    this.online.set(p.id,peer);
    peer.member = p;
    previous?.close();
    peer.send({type:'welcome',token,id:p.id});
    this.publish(p.code);
    for (const id of p.friends ?? []) this.notify(id);
  }

  disconnect(peer: Peer) {
    const p = peer.member;
    if (!p || this.online.get(p.id) !== peer) return;
    this.online.delete(p.id);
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
    for (const p of team) {
      this.queue.delete(p.id);
      Object.assign(p,spawn,{code});
    }
  }

  private enter(h:Home,p:Member) {
    if (!h.members.includes(p.id)) {
      check(h.members.every(id=>(this.run(h,id)?.phase ?? 'home')==='home'),'IN_PROGRESS');
      check(h.members.length < 4,'HOME_FULL');
      check(compatible([...h.members.map(id=>this.player(id)),p]),'COUNTRY_LIMIT');
      check(h.members.every(id=>!blocked(p,this.player(id))),'INVALID_CODE');
      h.members.push(p.id);
    }
    p.invites = p.invites?.filter(i=>i.code!==h.code);
    this.queue.delete(p.id);
    Object.assign(p,spawn,{code:h.code});
  }

  private leave(h:Home,p:Member) {
    h.members = h.members.filter(id=>id!==p.id);
    h.prepared = h.prepared.filter(id=>id!==p.id);
    for (const [key,run] of Object.entries(h.runs)) if (run.team.includes(p.id)) {
      for (const id of run.team) if (h.current[id]===key) delete h.current[id];
      delete h.runs[key];
    }
    if (!h.members.length) this.db.homes.delete(h.code);
    for (const key of this.inbox.keys()) {
      if (key.startsWith(h.code+'/') && (key.endsWith('/'+p.id) || key.split('/')[1].includes(p.id))) this.inbox.delete(key);
    }
    Object.assign(p,spawn,{code:null});
  }

  private communicate(p: Member,h: Home,msg: Extract<ClientMessage,{type:'chat'|'voice'|'mic'}>) {
    const channel = this.channel(h,p.id);
    const audience = this.participants(h,p.id).filter(id=>!blocked(p,this.player(id)) &&
      this.channel(h,id)===channel);
    if (msg.type !== 'chat') {
      for (const id of audience) if (p.id!==id && this.present(h,id))
        this.online.get(id)?.send({type:msg.type,from:p.id,audio:msg.audio});
      return;
    }
    const {text,to} = msg;
    check(!to || (to !== p.id && audience.includes(to)),'INVALID_RECIPIENT');
    const recipients = to ? [p.id,to] : audience;
    const entry = {from:p.id,text,to,at:Date.now()};
    for (const id of recipients) {
      const key = channel+'/'+id;
      this.inbox.set(key,[...(this.inbox.get(key) ?? []).slice(-49),entry]);
    }
    this.publish(h.code,recipients);
  }

  handle(peer: Peer,msg: ClientMessage) {
    if (msg.type === 'hello') return this.hello(peer,msg);
    const p = peer.member;
    check(p && this.online.get(p.id) === peer,'UNAUTHORIZED');
    const old = p.code;
    const h = old ? this.db.homes.get(old) : undefined;

    const run = h && this.run(h,p.id);
    if (msg.type === 'move') {
      p.x = msg.x; p.y = msg.y;
      return this.publish(old,run?.phase==='split' ? run.team.filter(id=>run.rooms[id]===run.rooms[p.id]) : undefined);
    }
    if (msg.type === 'preferences') {
      p.preferences = msg.preferences;
    } else if (msg.type === 'social') {
      const q = this.db.members.get(msg.to);
      check(q,'INVALID_RECIPIENT');
      const visible = h ? h.members.includes(q.id) : !q.code && this.online.has(q.id);
      social(p,q,h,visible,msg.action);
      this.db.commit();
      this.notify(p.id);
      if (msg.action!=='report') this.notify(q.id);
      return;
    } else if (msg.type === 'switchHome') {
      if (msg.code) {
        const next = this.db.homes.get(msg.code);
        check(next && next.members.includes(p.id),'NOT_MEMBER');
        this.enter(next,p);
      } else Object.assign(p,spawn,{code:null});
      if (h) h.prepared = h.prepared.filter(id=>id!==p.id);
    } else if (!h) {
      switch (msg.type) {
        case 'create': this.create([p]); break;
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
          this.create(team);
          break;
        }
        default: throw new Rejection('NOT_IN_HOME');
      }
    } else {
      const atHome = !run || run.phase==='home';
      switch (msg.type) {
        case 'leave': this.leave(h,p); break;
        case 'chat': case 'voice': case 'mic': return this.communicate(p,h,msg);
        case 'ready':
          check(atHome,'WRONG_PHASE');
          if (msg.ready) include(h.prepared,p.id);
          else h.prepared = h.prepared.filter(id=>id!==p.id);
          break;
        case 'place':
          check(atHome,'WRONG_PHASE');
          check(FURNITURE.some(id=>id===msg.id) || h.gifts.includes(msg.id),'INVALID_ITEM');
          h.placements = h.placements.filter(item=>item.id!==msg.id);
          h.placements.push({id:msg.id,x:msg.x,y:msg.y});
          break;
        case 'start': {
          const team = h.members.filter(id=>this.present(h,id)).map(id=>this.player(id));
          check(canGroup(team),'INCOMPATIBLE_TEAM');
          check(atHome || run.team.some(id=>!this.present(h,id)) || team.some(m=>!run.team.includes(m.id)),'WRONG_PHASE');
          const key = start(h,team,msg.mode ?? 'quick');
          for (const m of team) {
            h.current[m.id]=key;
            Object.assign(m,spawn);
          }
          h.prepared = [];
          break;
        }
        case 'split':
          check(run?.phase==='station','WRONG_PHASE');
          phase(run,'split');
          break;
        case 'inspect':
          check(run && projection(run,p).scene?.items.some(i=>i.id===msg.id),'INVALID_ITEM');
          include(run.inspected[p.id] ??= [],msg.id);
          break;
        case 'hint': {
          check(run && !atHome,'WRONG_PHASE');
          const text = getHint(projection(run,p).scene!,p.profile,msg.level);
          if (msg.level >= (run.hints[p.id] ?? 0)) {
            run.hints[p.id] = msg.level;
            if (run.story) (run.hintSteps ??= {})[p.id] = run.story.step;
          }
          this.db.commit();
          return peer.send({type:'hint',text});
        }
        case 'activate':
          check(run,'WRONG_PHASE');
          activate(run,p.id,msg.step,msg.button);
          break;
        case 'reunite':
          check(run?.phase==='split','WRONG_PHASE');
          check(run.inspected[p.id]?.length,'INSPECT_FIRST');
          check(!run.story || run.story.activated.includes(p.id),'ACTIVATE_FIRST');
          include(run.ready,p.id);
          if (run.ready.length===run.team.length) phase(run,'reunion');
          break;
        case 'answer':
          check(run,'WRONG_PHASE');
          solve(h,run,p,msg.answer,msg.ending,run.team.map(id=>this.player(id)));
          break;
        case 'home':
          check(run?.phase==='solved','WRONG_PHASE');
          run.chapter = Math.min(run.story ? 4 : 2,run.chapter+1);
          phase(run,'home');
          break;
        default: throw new Rejection('WRONG_PHASE');
      }
    }
    this.db.commit();
    this.publish(old);
    if (p.code !== old) this.publish(p.code);
  }
}
