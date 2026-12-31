import type {Mode,RoomId} from './index.ts'

// Stable public IDs. Never send a puzzle, generator seed or save through the catalogue.
export const caseList = [
  ...[1,2].map(n=>'quick:'+n),
  ...Array.from({length:12},(_,i)=>'story:'+i),
  ...[1,2].map(n=>'dynamic:'+n),
  ...[0,1,2,3].map(n=>'post:'+n)
]
export type PickWay='begin'|'again'|'continue'|'previous'
export type Selection={stage:string;way:PickWay}
export type CaseAction={type:'case';ticket:string} & (
  {op:'plan';mode:Mode} | ({op:'offer'} & Selection) | {op:'yes'|'no';vote:string}
)
export type Stop={
  phase:'station'|'split'|'reunion'|'map'
  size:number
  count:number
  retry?:boolean
  practice?:boolean
  rooms?:[RoomId,number,number][]
  activated?:number
  votes?:number
}
export type LogEntry={practice?:true;done?:true;current?:true;stop?:Stop;previous?:Stop}
export type CaseView={
  ticket:string
  epoch?:string
  current?:string
  team:string[]
  away:string[]
  staying:string[]
  homeCount:number
  atHome?:string[]
  travelling:string[]
  plan:{mode:Mode;id?:string;stage?:string}
  stops:Record<string,LogEntry>
  other?:Record<string,{done?:true;paused?:true}>
  restricted:string[]
  vote?:Selection & {id:string;yes:string[]}
  reason?:'cancelled'|'changed'
  pendingMail?:boolean
  canPlan:boolean
  main:number
  nextStory?:string
}
// Version the initial shared choice on a new client’s very first ready, too.
export const firstPlan='00000000-0000-4000-8000-000000000000'
export const caseScoped=(type:string)=>[
  'inspect','split','activate','reunite','answer','hint','post','ready','start','board',
  'retreat','home','move','switchHome','leave','freeSeat','place','use','gesture','acceptPose','release','undo'
].includes(type)
