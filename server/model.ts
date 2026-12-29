import { blocked } from './social.ts';
import { randomInt } from 'node:crypto';
import { ROOMS, type Mode, type Phase, type Placement, type Position, type Profile, type RoomId } from '../shared/index.ts';
import type { Checkpoint as Story } from '../content/campaign.ts';
import type { GeneratedCase } from '../content/dynamic.ts';

export interface Member extends Position {
  preferences?: import('../shared/index.ts').Preferences;
  friends?: string[];
  requests?: string[];
  blocked?: string[];
  invites?: {from:string;code:string}[];
  reports?: {to:string;at:number}[];
  id: string;
  digest: string;
  profile: Profile;
  code: string | null;
}

export interface Home {
  code: string;
  members: string[];
  prepared: string[];
  gifts: string[];
  memories?: Record<string,{at:number; team:{id:string;name:string}[]; ending?:'garden'|'station'}>;
  placements: Placement[];
  runs: Record<string,Run>;
  current: Record<string,string>;
}

export interface Run {
  team: string[];
  mode: Mode;
  chapter: number;
  phase: Exclude<Phase, 'lobby'>;
  ready: string[];
  rooms: Record<string, RoomId>;
  inspected: Record<string,string[]>;
  story?: Story;
  dynamic?: GeneratedCase;
  hints: Record<string,number>;
  hintSteps?: Record<string,number>;
  review: Record<string,string>;
}

export function partition(team: Member[]) {
  const groups = new Map<string, string[]>();
  for (const {id, profile} of team) {
    const key = profile.country + '/' + profile.target;
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key)!.push(id);
  }
  const areas = [...groups.values()];
  if (areas.length === 1) areas.push(areas[0].splice(Math.ceil(team.length / 2)));
  const assignments: Run['rooms'] = {};
  areas.forEach((group,i) => group.forEach(id => { assignments[id] = ROOMS[i]; }));
  return assignments;
}

export function compatible(team: Member[]) {
  return new Set(team.map(p => p.profile.country)).size <= 3;
}

export function canGroup(team:Member[]) {
  return team.length <= 4 && compatible(team) && team.every((p,i) =>
    team.slice(0,i).every(q=>!blocked(p,q)));
}

// A newly queued member must be in this draw. At most three partners
// are needed. Reject a partial combination as soon as any pair conflicts.
export function draw(pool: Member[], size: number, joining: Member): Member[] | undefined {
  const candidates = pool.filter(q=>q!==joining && !blocked(joining,q));
  for (let i = candidates.length-1; i>0; i--) {
    const j = randomInt(i+1);
    [candidates[i],candidates[j]] = [candidates[j],candidates[i]];
  }
  // Prefer voluntarily published common interests, preserving the random
  // order for ties. Language only affects partitioning, never eligibility.
  const common = (m:Member) => (['interest','intent','skill'] as const).filter(k =>
    joining.preferences?.[k] && joining.preferences[k]===m.preferences?.[k]).length;
  candidates.sort((a,b)=>common(b)-common(a));
  function pick(from:number,team:Member[]):Member[]|undefined {
    if (team.length === size) return team;
    for (let i=from; i<=candidates.length-(size-team.length);i++) {
      const next = [...team,candidates[i]];
      if (!canGroup(next)) continue;
      const found = pick(i+1,next);
      if (found) return found;
    }
  }
  return pick(0,[joining]);
}

export function newCode() {
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  return Array.from({length:6}, () => alphabet[randomInt(alphabet.length)]).join('');
}
