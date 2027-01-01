import {clean} from './guard.ts'
import {structure} from './structure.ts'
export function encode(text:string){
 const t=clean(text)
 if(!t)return null
 const shape=structure(t,text)
 if(shape.conflict)return null
 const tokens=t.replace(/\d{1,2}:\d\d/g,' clocknum ').replace(/\d+/g,' # ').match(/[a-z]+|[\p{Script=Han}#]/gu)??[]
 const X=new Map<string,number>()
 for(const [i,u] of tokens.entries()){
  if(u.length<2)X.set('u'+u,.75)
  else{
   X.set('w'+u,1.3)
   const word='^'+u+'$'
   for(let j=0;j<word.length-2;j++)X.set('t'+word.slice(j,j+3),.46)
  }
  if(i>0)X.set('b'+tokens[i-1]+'_'+u,1.15)
  if(i>1)X.set('s'+tokens[i-2]+'_'+u,.55)
 }
 for(const k of shape.features)X.set('!'+k,1)
 return {X,rich:shape.rich}
}
