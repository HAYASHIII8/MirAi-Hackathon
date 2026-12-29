import { existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import type { Home, Member } from './model.ts';

interface Save {
  version: 1;
  homes: Home[];
  members: Member[];
}

// Persist only game data and token digests. All media, chat and connection
// state live outside these maps. Never silently overwrite a broken save.
export class Checkpoint {
  homes = new Map<string, Home>();
  members = new Map<string, Member>();
  private file: string;

  constructor(dir: string) {
    mkdirSync(dir, {recursive:true,mode:0o700});
    this.file = join(dir,'checkpoint.json');
    if (!existsSync(this.file)) return;
    const save: Save = JSON.parse(readFileSync(this.file,'utf8'));
    if (save.version !== 1) throw new Error('Unsupported MirAi checkpoint version');
    for (const p of save.members) this.members.set(p.id,p);
    for (const h of save.homes) {
      if (!h.members.length || h.members.length > 4 ||
          h.members.some(id => !this.members.has(id))) throw new Error('Invalid home checkpoint');
      if (!h.runs) {
        const old = h as Home & import('./model.ts').Run & {completed:number[]};
        const key = 'quick:' + h.members.join(',');
        const {chapter,phase,ready,rooms,inspected} = old;
        h.runs = {[key]:{team:[...h.members],mode:'quick',chapter,phase,ready,rooms,inspected,hints:{},review:{}}};
        h.current = Object.fromEntries(h.members.map(id => [id,key]));
        h.gifts = old.completed.map(n => n === 1 ? 'ticket' : 'playbill');
      }
      this.homes.set(h.code,h);
    }
    for (const p of save.members) {
      if (p.code && !this.homes.get(p.code)?.members.includes(p.id)) throw new Error('Invalid member checkpoint');
    }
  }

  commit() {
    const snapshot: Save = {version:1,homes:[...this.homes.values()],members:[...this.members.values()]};
    const tmp = this.file + '.tmp';
    writeFileSync(tmp,JSON.stringify(snapshot),{mode:0o600,flush:true});
    renameSync(tmp,this.file);
  }
}
