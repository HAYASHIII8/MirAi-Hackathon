import type {Coast} from './post.ts'

export const exhibits=['beacon','gardenia','bottle','chime'] as const
export type Exhibit=typeof exhibits[number]
export type Gallery={
  unlocked:Exhibit[]
  featured:Exhibit|null
  version:string
  wall?:Coast
}
export const coastOf=(item:Exhibit):Coast=>item==='beacon'||item==='bottle'?0:1
export const reverseTrip=(item:Exhibit)=>item==='bottle'||item==='chime'
export const keepsake=(route:Coast,reverse=false)=>exhibits[route+(reverse?2:0)]
