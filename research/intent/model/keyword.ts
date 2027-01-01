import {clean,reject,type Suggestion} from './guard.ts'
import {cues} from './cues.ts'
export function keywordIntent(text:string):Suggestion{
 const t=clean(text)
 if(!t)return reject()
 const {all,priority,conflict}=cues(t)
 if(conflict)return reject()
 const intent=priority??(all.time?'time':all.place?'place':null)
 return intent?{intent,score:1}:reject()
}
