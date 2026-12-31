import type {Language} from '../../shared/index.ts'

export const intents=['time','place','clarify'] as const
export const scenes=['train','theatre','post','home','change','tidal'] as const
export type Intent=typeof intents[number]
export type SceneId=typeof scenes[number]
export type Opportunity={scene:SceneId; target:Language; intent:Intent; task?:number}
// Public adapter only. Never pass gifts, private observations or selections.
export const tidalPost=(target:Language):Opportunity=>({scene:'tidal',target,intent:'clarify'})
export type Outcome='seen'|'copied'|'guided'|'solo'|'transfer'
export type Step=0|1|2|3
export type Trial={intent:Intent;scene:SceneId;step:Step;outcome:Outcome;task?:number;review?:Step}
export type Book={quiet:boolean;trials:Trial[]}
export const blank=():Book=>({quiet:false,trials:[]})
const evidence=(t:Trial)=>t.outcome!=='seen'&&t.outcome!=='copied'
export function attempt(book:Book,scene:SceneId,intent:Intent,task?:number){
 const last=book.trials.find(t=>t.intent===intent&&t.scene===scene&&t.task===task)
 if(last?.outcome==='seen')return last
 // Browsing a different prompt cannot unlock a second rating.
 return book.trials.find(t=>t.intent===intent&&t.outcome!=='seen')===last?last:undefined
}

// Soft evidence about support preference, not a language proficiency score.
// A weak symmetric prior and capped history avoid overconfident cold starts.
export function infer(book:Book,intent:Intent){
 let unaided=1,helped=1
 const used=new Set<SceneId>()
 for(const r of book.trials){
  if(r.intent!==intent||!evidence(r)||used.has(r.scene))continue
  used.add(r.scene)
  switch(r.outcome){
   case 'guided': helped+=.65;break
   case 'solo': unaided+=.65;break
   case 'transfer': unaided+=1;break
  }
 }
 const mean=unaided/(unaided+helped)
 const weight=unaided+helped-2
 const path=mean>=.68&&weight>=1.5?'fade':mean<=.39&&weight>=.6?'scaffold':'neutral'
 return {mean,weight,path} as const
}
export function plan(book:Book,intent:Intent,scene:SceneId){
 const last=book.trials.find(t=>t.intent===intent&&t.outcome!=='seen')
 const {path}=infer(book,intent)
 // A different setting always starts with the communicative purpose alone.
 if(last&&last.scene!==scene)return 'revisit'
 return path
}
export function suggest(book:Book,scene:SceneId,preferred:Intent):Intent{
 return scene==='home'?book.trials.find(t=>t.scene!==scene)?.intent??preferred:preferred
}
type Action={kind:'help';step:Step}|{kind:'report';as:'copied'|'guided'|'solo'}
export function update(book:Book,scene:SceneId,intent:Intent,action:Action,task?:number):Book{
 const same=attempt(book,scene,intent,task)
 // One episode per purpose until the player actually practises in another setting.
 if(same&&same.outcome!=='seen'){
  if(action.kind==='report'||(same.review??0)>=action.step)return book
  return {...book,trials:book.trials.map(t=>t===same?{...t,review:action.step}:t)}
 }
 const step=same?.step??0
 let trial:Trial
 if(action.kind==='help'){
  if(action.step<=step)return book
  trial={scene,intent,step:action.step,outcome:'seen'}
 }else{
  if(action.as==='solo'&&step>0)return book
  const prior=book.trials.find(t=>t.intent===intent&&t.scene!==scene&&(t.outcome==='solo'||t.outcome==='transfer'))
  const outcome=action.as==='solo'&&prior?'transfer':action.as
  trial={scene,intent,step,outcome}
 }
 // Keep the newest weighted self-report per scene/purpose even through long
 // runs of views and copies. Collapse stale neutral events for the same pair.
 if(task!==undefined)trial.task=task
 const trials=[trial,...book.trials.filter(t=>t!==same&&
  (t.intent!==intent||t.scene!==scene||t.task!==task||evidence(t)))]
 if(trials.length>18){
  const protectedReports=new Set<string>()
  let discard=-1
  for(const [i,t] of trials.entries()){
   const key=t.intent+'/'+t.scene
   if(evidence(t)&&!protectedReports.has(key))protectedReports.add(key)
   else if(i>0)discard=i
  }
  if(discard<0)return book
  trials.splice(discard,1)
 }
 return {quiet:book.quiet,trials}
}

// A withdrawn report never turns a previously assisted attempt into a solo one.
export function withdraw(book:Book,entry:Trial):Book{
 const trials:Trial[]=[]
 for(const item of [...book.trials].reverse()){
  if(item===entry){
   const step=Math.max(item.step,item.review??0) as Step
   if(step)trials.unshift({...item,step,review:undefined,outcome:'seen'})
  }else if(item.outcome==='transfer'&&!trials.some(t=>t.intent===item.intent&&t.scene!==item.scene&&
    (t.outcome==='solo'||t.outcome==='transfer')))trials.unshift({...item,outcome:'solo'})
  else trials.unshift(item)
 }
 return {...book,trials}
}

export function decode(raw:string|null):Book{
 try{
  const data=JSON.parse(raw??'null')
  if(!Array.isArray(data?.trials))return blank()
  const trials:Trial[]=[]
  for(const item of data.trials.slice(0,18)){
   if(!item)continue
   const {scene,intent,step,outcome,task,review}=item
   if(scenes.includes(scene)&&intents.includes(intent)&&[0,1,2,3].includes(step)&&
      ['seen','copied','guided','solo','transfer'].includes(outcome))trials.push({scene,intent,step,outcome,
       ...(Number.isInteger(task)&&task>=0&&task<12?{task}:{}),...([1,2,3].includes(review)?{review}:{})})
  }
  return {quiet:data.quiet===true,trials}
 }catch{return blank()}
}
