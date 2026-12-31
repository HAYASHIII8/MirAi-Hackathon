import type {Exhibit} from './gallery.ts'
export type Coast=0|1
export type PostAction=
  | {type:'post';op:'invite'}
  | {type:'post';op:'invite';item:Exhibit;version:string}
  | {type:'post';op:'exhibit';item:Exhibit|null;version:string}
  | {type:'post';op:'forget';id:string}
  | {type:'post';op:'join'|'decline'|'open'|'stop';id:string}
  | {type:'post';op:'place';id:string;cell:number;attempt:number;stamp?:number;batch?:string}
  | {type:'post';op:'say';id:string;text:string;attempt?:number}
  | {type:'post';op:'plan';id:string;route:Coast}

export type Postcard={
  reverse?:true
  id:string
  route:Coast
  mine:number
  archived:boolean
  drops:number[]
  next?:Coast
  vote?:Coast
  votes:number
}
export type PostView={
  wall?:Coast
  cards:Postcard[]
  busy:boolean
  round?:{
    selected?:true
    chosen?:Exhibit
    id:string
    stage:'invite'|'map'
    leader:string
    joined:string[]
    route:Coast
    attempt:number
    placed:number[]
    myCell?:number
    ribbon?:import('./index.ts').RibbonView
    // Only the recipient's own fragment is sent, never the map solution.
    note?:{landmark:number;direction:number}
    lines:{sender:number;text:string;attempt?:number}[]
  }
}
