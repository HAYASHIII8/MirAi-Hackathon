import type { Home, Member } from './model.ts';

export interface Save {
  version: 1;
  homes: Home[];
  members: Member[];
}

// One reader for Node snapshots and pre-SQLite Durable Object saves.
export function restore(save:Save, members:Map<string,Member>, homes:Map<string,Home>){
  if (save.version !== 1) throw new Error('Unsupported MirAi checkpoint version');
  if (!Array.isArray(save.members) || !Array.isArray(save.homes)) throw Error('Invalid checkpoint');
  for (const p of save.members) members.set(p.id,p);
  for (const h of save.homes) {
    if (!h.code || !Array.isArray(h.members) || !h.members.length || h.members.length > 4 ||
        h.members.some(id => !members.has(id))) throw new Error('Invalid home checkpoint');
    if (!h.runs) {
      const old = h as Home & import('./model.ts').Run & {completed:number[]};
      const key = 'quick:' + h.members.join(',');
      const {chapter,phase,ready,rooms,inspected} = old;
      h.runs = {[key]:{team:[...h.members],mode:'quick',chapter,phase,ready,rooms,inspected,hints:{},review:{}}};
      h.current = Object.fromEntries(h.members.map(id => [id,key]));
      h.gifts = old.completed.map(n => n === 1 ? 'ticket' : 'playbill');
    }
    h.prepared ??= [];
    homes.set(h.code,h);
  }
  for (const p of save.members) {
    if (p.code && !homes.get(p.code)?.members.includes(p.id)) throw new Error('Invalid member checkpoint');
  }
}
