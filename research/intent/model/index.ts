import {encode} from './encode.ts'
import {bias,labels,weights,scale,cut} from './weights.ts'
import {reject,type Suggestion} from './guard.ts'
export {keywordIntent} from './keyword.ts'
export type {Intent,Suggestion} from './guard.ts'
export {frames,type PracticeLanguage} from './frames.ts'

// Call synchronously on the player's explicit request only. No persistence, I/O or telemetry.
export function inferIntent(text:string):Suggestion{
 const sample=encode(text)
 if(!sample)return reject()
 const {X,rich}=sample
 let lex=0,semantic=0,total=0,support=false
 for(const [k,w] of X){
  const v=weights[k]
  if(k[0]==='!'){if(v)semantic+=w*w;continue}
  total+=w*w
  if(!v)continue
  lex+=w*w
  if(k[0]==='b'||k[0]==='w')support=true
 }
 if(!total||!lex||lex/total<(rich ? .06 : .21)||!rich&&!support)return reject()
 const z:number[]=bias.slice()
 for(const [k,w] of X){
  const v=weights[k]
  if(!v)continue
  const x=k[0]==='!'?scale*w/Math.sqrt(semantic):w/Math.sqrt(lex)
  for(let i=0;i<v.length;i++)z[i]+=v[i]*x
 }
 const peak=Math.max(...z),intent=labels[z.indexOf(peak)]
 const score=1/z.reduce((sum,n)=>sum+Math.exp((n-peak)/1000),0)
 if(intent==='null'||score<(rich ? cut : .79))return reject()
 return {intent,score}
}
