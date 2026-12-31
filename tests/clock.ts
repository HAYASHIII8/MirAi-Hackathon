import {chapters} from '../content/chapters.ts'

// Derive the time from the schedule instead of maintaining solution lists.
export function scheduled(n:1|2,separator=''){
 const {start,delay}=chapters[n]
 const date=new Date((start+delay)*60000)
 return date.toISOString().slice(11,16).replace(':',separator)
}