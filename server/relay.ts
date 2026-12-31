import {randomInt} from 'node:crypto'
import type {RibbonView} from '../shared/index.ts'
import {check} from './guard.ts'

// Numbered by the holder of the private clue, not the player entering it.
// Each edge has a fresh independent motif, drawn with replacement. A public
// batch name is a stale-message guard only. It carries no clue coordinates.
export type Relay={batch:string;round:number;outgoing:number[];sealed:Record<string,number>}
// Opaque consonants keep diagnostic IDs free of natural-language words.
// Read the older A-Z batch format too, so an in-flight seal still validates.
const alphabet='BCDFGHJKLMNPQRSTVWXYZ'
export function drawRelay(size:number,round=1):Relay{
 return {batch:Array.from({length:24},()=>alphabet[randomInt(alphabet.length)]).join(''),
  round,outgoing:Array.from({length:size},()=>randomInt(6)),sealed:{}}
}
export function viewRelay(r:Relay|undefined,index:number,id:string):RibbonView|undefined {
 if(!r||index<0||index>=r.outgoing.length)return
 return {batch:r.batch,round:r.round,outgoing:r.outgoing[index],mine:r.sealed[id]}
}
export function stampFields(raw:{stamp?:unknown;batch?:unknown}){
 const {stamp,batch}=raw
 if(stamp===undefined&&batch===undefined)return {}
 check(typeof batch==='string'&&/^[A-Z]{24}$/.test(batch))
 check(typeof stamp==='number'&&Number.isInteger(stamp)&&stamp>=0&&stamp<6)
 return {stamp,batch}
}
export function seal(r:Relay|undefined,id:string,stamp:number|undefined,batch:string|undefined,code:string){
 check(r&&r.batch===batch&&Number.isInteger(stamp)&&stamp!==undefined&&stamp>=0&&stamp<6,code)
 check(r.sealed[id]===undefined||r.sealed[id]===stamp,code)
 r.sealed[id]=stamp
}
