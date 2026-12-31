import {createContext,useLayoutEffect,useContext,useEffect,useRef,useState,type ReactNode} from 'react'
import type {GameState,Language,Profile} from '../../shared/index.ts'
import {Sprite} from './art'
import {attempt,blank,infer,plan,suggest,update,withdraw,type Book,type Intent,type Opportunity,type SceneId,type Step} from './coachModel'
import {goals,phrase,picker,trackedGoal,type Goal} from './coachSay'
import {load,store,type Mode} from './coachMemory'
import {line,ui} from './coachLines'
import {storyCue} from '../../shared/coachCues'
import './coach.css'
import Practice from './lessons/Practice'

type Pet={name:string;cat:number;look?:Profile['look'];tone?:string}
type Props=Opportunity & {
 pet:Pet; menu:Language; owner?:string; remembered?:boolean; inspected?:boolean; collaborative?:boolean
 postAttempt?:number
 clue?:{support:number;ask:(level:1|2|3)=>boolean;response:string}
}
type Placement='case'|'chat'
type Channel={trigger:(place:Placement)=>ReactNode;panel:(place:Placement)=>ReactNode}
const Context=createContext<Channel|null>(null)
export function ChatPet(){return <>{useContext(Context)?.trigger('chat')}</>}
export function ChatHelp(){return <>{useContext(Context)?.panel('chat')}</>}
export function CasePet(){
 const value=useContext(Context)
 return <div className="coach-anchor" id="coach">{value?.trigger('case')}{value?.panel('case')}</div>
}
export function opportunity(g:Pick<GameState,'phase'|'chapter'|'mode'|'story'>,target:Language):Opportunity{
 if(g.phase==='home'||g.phase==='solved')return {scene:'home',target,intent:'time'}
 const scene=g.mode==='story'&&g.chapter===3?'post':g.mode!=='story'&&g.chapter===2?'theatre':'train'
 const intent=g.mode==='story'?storyCue(g.story?.step)?.intent??'clarify':g.phase==='reunion'?'clarify':'time'
 return {scene,target,intent,task:g.mode==='story'?g.story?.step:undefined}
}
// Omit owner for previews. No state, answers, transcripts or messages are needed.
export function PetCoach(props:Props){
 return <CoachScope {...props}><CasePet/></CoachScope>
}
export function CoachScope(props:Props & {children:ReactNode;epoch?:string}){
 const {owner,target,scene,epoch}=props
 // Key only the helper controls, never remount the game, composer or voice practice.
 return <Scope {...props} scope={[owner,target,scene,props.task,epoch].join('/')}/>
}
function Scope({owner,remembered=false,pet,menu,target,scene,task,intent,inspected,clue,children,scope,collaborative,postAttempt}:Props & {children:ReactNode;scope:string}){
 const [boundary,setBoundary]=useState(scope)
 const [snapshot,setSnapshot]=useState(()=>load(owner,target,remembered))
 const {book,mode,volatile}=snapshot
 const [place,open]=useState<Placement>()
 const [focus,choose]=useState<Intent>(()=>suggest(book,scene,intent))
 const [setting,move]=useState(scene)
 const [selecting,pickScene]=useState<SceneId>()
 const [manual,pickGoal]=useState<Goal>()
 const [step,reveal]=useState<Step>(0)
 const [reflect,review]=useState(false)
 const [used,mark]=useState<Intent[]>([])
 const [ignored,ignore]=useState(false)
 const lastPost=useRef('')
 const lastRound=useRef({scope,postAttempt,collaborative})
 const [recheck,setRecheck]=useState(false)
 const dismiss=()=>{
  if(scene==='tidal')lastPost.current=scope
  ignore(true)
 }
 const [confirm,askClear]=useState(false)
 const [silent,mute]=useState(book.quiet)
 const [answer,showAnswer]=useState(false)
 const [support,level]=useState(clue?.support??1)
 const lastKeep=useRef(remembered)
 const panelRef=useRef<HTMLElement>(null)
 const pickerRef=useRef<HTMLButtonElement>(null)
 const goWrite=useRef(false)
 const choosing=!!selecting
 useLayoutEffect(()=>{
  if(choosing)panelRef.current?.querySelector('.coach-choices')?.scrollIntoView({block:'nearest',inline:'nearest'})
 },[choosing])
 useLayoutEffect(()=>{
  if(goWrite.current){
   goWrite.current=false
   const input=document.querySelector<HTMLInputElement>('[data-testid=chat]')
   input?.focus({preventScroll:true});input?.scrollIntoView({block:'center'})
  }else if(place){
   panelRef.current?.scrollIntoView({block:'nearest'})
  }
 },[place])
 const label=(key:keyof typeof ui)=>ui[key][menu]
 const live=setting===scene&&collaborative
 const same=attempt(book,setting,focus,task)
 const done=same&&same.outcome!=='seen'
 const assisted=!!step||!!same?.step||used.includes(focus)
 const path=plan(book,focus,setting)
 const style=infer(book,focus).path
 const canRecord=owner&&mode!=='off'
 const practiceOnly=manual&&!trackedGoal(manual)
 const canReport=canRecord&&live&&!practiceOnly
 useEffect(()=>{
  // Only a visible, live first retry. Do not replay on mount, reconnect or reopen.
  const previous=lastRound.current
  lastRound.current={scope,postAttempt,collaborative}
  if(scene==='tidal')lastPost.current=scope
  setRecheck(scene==='tidal'&&previous.scope===scope&&previous.postAttempt===0&&postAttempt===1&&
   !!previous.collaborative&&!!canReport&&!document.hidden&&!silent&&!ignored&&!place&&!same)
 },[scope,postAttempt,collaborative,canReport,silent,ignored,place])
 const persist=(next:Book,policy=mode)=>setSnapshot(store(owner,target,policy,next))
 const restart=(where:SceneId,goal:Intent,choice?:Goal)=>{
  pickScene(undefined);pickGoal(choice)
  move(where);choose(goal);reveal(0);review(false);askClear(false);showAnswer(false)
 }
 if(scope!==boundary){
  const fresh=load(owner,target,remembered)
  setBoundary(scope);setSnapshot(fresh);open(undefined);ignore(scene==='tidal'&&lastPost.current===scope);mute(fresh.book.quiet);mark([])
  restart(scene,suggest(fresh.book,scene,intent))
 }
 useEffect(()=>{
  if(lastKeep.current&&!remembered&&mode==='device')persist(book,'tab')
  lastKeep.current=remembered
 },[remembered,mode])
 useEffect(()=>level(clue?.support??1),[clue?.support])
 useEffect(()=>{
  const forgotten=(event:Event)=>{
   if((event as CustomEvent).detail!==owner)return
   setSnapshot(load(owner,target,false));open(undefined);mute(false);restart(scene,intent)
  }
  window.addEventListener('mirai-forget-coach',forgotten)
  return ()=>window.removeEventListener('mirai-forget-coach',forgotten)
 },[owner,target])
 const close=()=>{open(undefined);dismiss();restart(scene,manual?suggest(book,scene,intent):focus)}
 useEffect(()=>{
  if(!place)return
  const blur=()=>close()
  const hide=()=>{if(document.hidden)close()}
  const escape=(e:KeyboardEvent)=>{
   if(e.key==='Escape'&&!e.isComposing&&e.target===document.body){
    e.preventDefault();e.stopPropagation()
    close();document.querySelector<HTMLButtonElement>('.coach-'+place)?.focus()
   }
  }
  document.addEventListener('keydown',escape)
  window.addEventListener('blur',blur)
  document.addEventListener('visibilitychange',hide)
  return ()=>{document.removeEventListener('keydown',escape);window.removeEventListener('blur',blur);document.removeEventListener('visibilitychange',hide)}
 },[place])
 function noteHelp(n:Step){
  if(setting!==scene||practiceOnly)return
  if(!used.includes(focus))mark([...used,focus])
  if(canReport)persist(update(book,setting,focus,{kind:'help',step:n},task))
 }
 function help(n:Step){reveal(n);review(false);noteHelp(n)}
 function report(as:'solo'|'guided'|'copied'){
  if(!canReport||done||as==='solo'&&assisted)return
  persist(update(book,setting,focus,{kind:'report',as},task));review(false)
 }
 function trigger(at:Placement){
  const here=at===place
  const offer=canRecord&&collaborative&&!silent&&!ignored&&!place&&!same&&
   (scene==='tidal'?postAttempt===1&&recheck:inspected)
  return <><button type="button" className={'coach-trigger coach-'+at} data-testid={at==='chat'?'chat-pet':'hint'} aria-expanded={here}
   aria-label={pet.name+' · '+label(here?'close':'ask')} title={pet.name+' · '+label('ask')}
   onClick={()=>{if(here)close();else{open(at);dismiss();askClear(false)}}}>
   <Sprite cat n={pet.cat} look={pet.look}/>
   {at==='case'&&<><b>{pet.name}</b><span>{label(here?'close':offer?scene==='tidal'?'recheck':'nudge':'ask')}</span></>}
  </button>{offer&&at==='case'&&<button type="button" className="coach-pass" data-testid="coach-pass" aria-label={label('dismiss')} onClick={dismiss}>×</button>}</>
 }
 const greeting=pet.tone==='gentle'?{ja:'ゆっくりでいいよ。',ko:'천천히 해.',zh:'慢慢来。',en:'Take your time.',yue:'慢慢嚟。'}[target]:
  pet.tone==='curious'?{ja:'何に気づいた？',ko:'뭘 발견했어?',zh:'你注意到了什么？',en:'What did you notice?',yue:'你留意到啲咩？'}[target]:''
 function panel(at:Placement){
  if(place!==at)return null
  const other:SceneId=scene==='home'?(focus==='time'?'change':'post'):'home'
  const jump=()=>{
   if(scene==='tidal'){
     if(manual)close()
     const field=document.querySelector<HTMLInputElement>('dialog[open] [data-testid=post-chat]')
     field?.focus({preventScroll:true});field?.scrollIntoView({block:'center'})
     return
   }
   goWrite.current=true
   if(manual||at==='chat')close()
   else open('chat')
  }
  const chooseGoal=(goal:Goal)=>{
   restart(selecting??setting,trackedGoal(goal)??intent,goal)
   pickerRef.current?.focus()
  }
  const taskId=setting===scene?task:undefined
  const firstPost=!owner&&scene==='post'&&setting===scene
  return <section ref={panelRef} className="coach-card" aria-label={label('ask')} onKeyDown={e=>{
   e.stopPropagation()
   if(e.key==='Escape'&&!e.nativeEvent.isComposing){
    e.preventDefault()
    if(selecting){pickScene(undefined);pickerRef.current?.focus()}
    else{close();document.querySelector<HTMLButtonElement>('.coach-'+at)?.focus()}
   }
  }}>
   <div className="coach-row"><button ref={pickerRef} type="button" className="coach-say" data-testid="coach-say" aria-expanded={!!selecting}
    onClick={()=>pickScene(selecting?undefined:setting)}>{picker.open[menu]} {manual?picker[manual][menu]:label(focus)}</button>
   <button type="button" aria-label={label('close')} data-testid="coach-close" onClick={close}>×</button></div>
   {selecting?<div className="coach-choices">
    <small>{picker.private[menu]}</small>
    <label>{picker.where[menu]} <select data-testid="coach-scene" value={selecting} onChange={e=>pickScene(e.target.value as SceneId)}>
     {[...new Set<SceneId>([scene,'train','post','home',setting])].map(id=><option key={id} value={id}>{label(id)}</option>)}
    </select></label>
    {goals.map(goal=><button type="button" key={goal} data-testid={'goal-'+goal} aria-pressed={manual===goal&&selecting===setting}
     onClick={()=>chooseGoal(goal)}>{picker[goal][menu]}</button>)}
    <button type="button" className="coach-original" data-testid="coach-original" onClick={()=>{restart(scene,intent);pickerRef.current?.focus()}}>{picker.reset[menu]}</button>
   </div>:<>
   <small data-testid="coach-plan">{label(setting)}{!live||practiceOnly?' · '+label('preview'):path==='revisit'||path==='fade'?' · '+label(path):''}</small>
   <p className="coach-speech" data-testid="hint-text" aria-live="polite" lang={target}>
    <b>{pet.name}</b>　{manual?phrase(setting,manual,0,target,target,taskId,firstPost):greeting+' '+line(setting,focus,0,target,'neutral',taskId,firstPost)}
    {manual&&!practiceOnly&&step===1&&style==='scaffold'&&<small>{line(setting,focus,1,target,style,taskId,firstPost)}</small>}
    {step>0&&<strong lang={target} data-testid="coach-line">{manual?phrase(setting,manual,step,menu,target,taskId,firstPost):line(setting,focus,step,target,style,taskId,firstPost)}</strong>}
   </p>
   <div className="coach-row">
    {step<3&&<button type="button" data-testid="coach-more" onClick={()=>help((step+1) as Step)}>{manual&&!step?picker.start[menu]:label((['focus','frame','example'] as const)[step as 0|1|2])}</button>}
    {owner&&(manual||at==='case'&&live)&&<button type="button" data-testid="coach-chat" onClick={jump}>{manual?picker.chat[menu]:label('chat')}</button>}
    <button type="button" data-testid="coach-next" onClick={()=>restart(setting===scene?other:scene,focus,manual)}>{label(setting===scene?'next':'back')}</button>
   </div>
   {canReport&&(done?<div className="coach-row"><small data-testid="coach-result">{label('saved')} · {label(same.outcome)}</small>
    <button type="button" data-testid="coach-undo" onClick={()=>persist(withdraw(book,same))}>{label('undo')}</button></div>:
    reflect?<div className="coach-row">
     {(!assisted?['solo','guided','copied'] as const:['guided','copied'] as const).map(value=>
      <button key={value} type="button" data-testid={'report-'+value} onClick={()=>report(value)}>{label(value)}</button>)}
     <button type="button" data-testid="coach-skip" onClick={()=>review(false)}>{label('skip')}</button>
    </div>:<button type="button" className="coach-reflect" data-testid="coach-reflect" onClick={()=>review(true)}>{label('reflect')}</button>)}
   {clue&&setting===scene&&!manual&&<details><summary>{label('clue')}</summary>
    <small>{label('server')}</small><div className="coach-row">
     <select value={support} aria-label={label('clue')} onChange={e=>level(+e.target.value)}>{(['words','phrases','explain'] as const).map((k,i)=><option key={k} value={i+1}>{label(k)}</option>)}</select>
     <button type="button" data-testid="clue-help" onClick={()=>{if(clue.ask(support as 1|2|3)){
      showAnswer(true)
      noteHelp(support as Step)
     }}}>{label('ask')}</button></div>
    {answer&&clue.response&&<p lang={target}>{clue.response}</p>}</details>}
   </>}
   {!selecting&&<Practice key={scope} menu={menu} target={target}/>}
   {owner&&<details data-testid="coach-memory"><summary>{label('memory')}</summary>
    <small>{label('privacy')}</small>
    <div className="coach-row">
     <button type="button" data-testid="coach-quiet" aria-pressed={silent} onClick={()=>{
      mute(!silent);if(canRecord)persist({...book,quiet:!silent})
     }}>{label(silent?'resume':'quiet')}</button>
     <select data-testid="coach-mode" aria-label={label('memory')} value={mode} onChange={e=>{
      const policy=e.target.value as Mode
      persist(book,policy);askClear(false);review(false)
     }}>
     {(['off','tab','device'] as const).map(k=><option key={k} value={k} disabled={k==='device'&&!remembered}>{label(k)}</option>)}</select>
    </div>
    {!remembered&&<small>{label('remembered')}</small>}
    {canRecord&&<>
     {!practiceOnly&&<small data-testid="coach-reason">{label(style)}</small>}
     {book.trials.length?<ul>{book.trials.map((r,i)=><li key={i}>{label(r.scene)}{r.task!==undefined?' #'+(r.task+1):''} · {label(r.intent)} · {label(r.outcome)}
      {r.step>0&&' · '+label('helpLevel')+' '+r.step}{r.review&&' · '+label('later')+' '+r.review}
      {r.outcome!=='seen'&&<button type="button" onClick={()=>persist(withdraw(book,r))}>{label('undo')}</button>}
     </li>)}</ul>:<small>{label('empty')}</small>}
     <button type="button" data-testid="coach-clear" onClick={()=>{
      if(!confirm)return askClear(true)
      persist({...blank(),quiet:silent});restart(scene,intent)
     }}>{label(confirm?'confirm':'clear')}</button>
    </>}
   </details>}
   {volatile&&<div role="status"><small>{label('failure')}</small>
    <button type="button" data-testid="coach-retry" onClick={()=>persist(book)}>{label('retry')}</button></div>}
  </section>
 }
 return <Context.Provider value={{trigger,panel}}>{children}</Context.Provider>
}
