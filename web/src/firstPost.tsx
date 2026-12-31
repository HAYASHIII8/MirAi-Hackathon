import {PracticeFlag} from './PracticeFlag'
import {useEffect,useRef,useState,type ReactNode} from 'react'
import type {Profile} from '../../shared'
import {languages} from './Editor'
import {Backdrop} from './art'
import {PreviewPair} from './PreviewPair'
import {copy,useCopy} from './journey'
import {Stage} from './stage'
import {forbidden} from './session'
import {cue,askAgain,tentativePrompt,checkGuess} from './postCue'

// The preview letter rests on the floor beside the pet, clear of the mantel.
// All edges use whole stage cells, including the stepped paper folds.
function LetterAtHome({address}:{address:number}){
 return <svg className="home-letter" aria-hidden="true" shapeRendering="crispEdges" viewBox="0 0 52 44">
 <path fill="#422239" d="M4 38h44v3H4zM9 41h33v1H9z"/>
 <path fill="#281e37" d="M9 14h34v2h2v22h-2v2H9v-2H7V16h2z"/>
 <path fill="#d78b61" d="M9 16h34v22H9z"/>
 <path fill="#ffdfa1" d="M9 18h34v18H9z"/>
 <path fill="#b35a50" d="M9 17h34v3h-3v2h-3v2h-3v2h-3v2H21v-2h-3v-2h-3v-2h-3v-2H9zM9 34h3v-2h3v-2h3v-2h16v2h3v2h3v2h3v2H9z"/>
 <path fill="#ffe8b3" d="M9 16h34v2h-3v2h-3v2h-3v2h-3v2H21v-2h-3v-2h-3v-2h-3v-2H9zM12 36v-2h3v-2h3v-2h16v2h3v2h3v2z"/>
 <path fill="#fff8da" d="M9 16h34v2H9zM12 18h4v2h-4zM36 18h4v2h-4z"/>
 <path fill="#632942" d="M21 21h10v2h2v9h-2v2H21v-2h-2v-9h2z"/>
 <path fill={address>1?'#d46a32':'#356da0'} d="M22 22h8v2h2v6h-2v2h-8v-2h-2v-6h2z"/>
 <path fill="#fff5bc" d={address%2?'M24 23h5v1h-3v2h-1v2h1v1h3v1h-5v-1h-1v-5h1z':'M25 23h2v2h3v2h-2v3h-1v-1h-2v1h-1v-3h-2v-2h3z'}/>
 <path fill="#ffd470" d="M8 2h2v4h3v2h-3v4H8V8H5V6h3zM46 6h2v2h2v2h-2v2h-2v-2h-2V8h2z"/>
 <path fill="#fff9df" d="M8 6h2v2H8zM46 8h2v2h-2z"/>
 </svg>
}

// This room has no session, network, persistence, recording or real case data.
export type TrialSave={address:number;step:number;asked:boolean;target:Profile['target']}
type Props={p:Profile,edit:(p:Profile)=>void,close:(joining:boolean)=>void,help?:ReactNode,
 trial?:TrialSave,onTrial?:(v:TrialSave)=>void}
export function FirstPost({p,edit,close,help,trial,onTrial}:Props){
 const c=useCopy(),l=copy(p.target)
 const [address]=useState(()=>trial?.address??Math.floor(Math.random()*4))
 const [step,set]=useState(trial?.step??0)
 const [text,write]=useState('')
 const [error,warn]=useState(false)
 const [wrong,miss]=useState(-1)
 const [asked,question]=useState(trial?.asked??false)
 useEffect(()=>{onTrial?.({address,step,asked,target:p.target})},[address,step,asked,p.target])
 const [prompt,clarify]=useState<'unclear'|ReturnType<typeof tentativePrompt>|'check'|null>(null)
 const composing=useRef(false)
 const panel=useRef<HTMLElement>(null)
 const envelope=useRef<HTMLButtonElement>(null)
 const stars=l('星星','star','星星'),moon=l('月亮','moon','月亮')
 const blue=l('蓝色','blue','藍色'),gold=l('金色','gold','金色')
 const stamp=address%2?moon:stars
 const color=address>1?gold:blue
 const clue=l('你的邮票 · ','Your stamp · ','你張郵票 · ')+stamp
 const frame=l('我的是＿＿图案，你看到的颜色呢？','Mine shows a __. What colour do you see?','我嗰張係＿＿圖案，你見到咩色？')
 const follow=prompt==='guessStar'||prompt==='guessMoon'?checkGuess[p.target][prompt]
  :prompt==='confirm'?askAgain[p.target]:prompt==='check'
  ?l('再看看信封，邮票上是什么图案？','Look at the envelope again. What’s on the stamp?','望多眼信封，郵票上面係咩圖案？')
  :l('你的邮票是星星还是月亮？指给我看吧。','A star or a moon? You can point to it.','你張郵票係星星定月亮？指畀我睇吖。')
 const tell=(what:ReturnType<typeof cue>)=>{
   warn(false);write('')
   if(what==='unclear'||what==='confirm'){clarify(what==='confirm'?tentativePrompt(text):what);return}
   if(what!=='colour'&&what!==(address%2?'moon':'star')){clarify('check');return}
   question(what==='colour');set(2)
 }
 const reply=p.target==='ja'?(asked?'見えたよ、'+color+'！ 同じ絵のポストを探して。':'了解！ こちらは「'+color+'」。切手の絵を合わせてね。'):
 p.target==='ko'?(asked?'보인다, '+color+'! 우표와 같은 무늬의 우체통을 찾아봐.':'알았어! 여기는 '+color+'이야. 우표 무늬를 맞춰 보내면 돼.'):asked
  ?l('我看见了，是'+color+'！找找有你那张邮票图案的邮筒。','I see '+color+' here! Find the box with your stamp on it.','我見到'+color+'！搵吓邊個郵筒同你張郵票一樣圖案。')
  :l('收到！我这边写着「'+color+'」。对上邮票就能寄了。','Got it! My sign says “'+color+'”. Match the stamp to post it.','收到！我呢邊寫住「'+color+'」。對啱郵票就寄得喇。')
 useEffect(()=>{
  const exit=(e:KeyboardEvent)=>{if(e.key==='Escape'&&!e.isComposing&&!composing.current&&e.keyCode!==229)close(false)}
  const reset=()=>{composing.current=false}
  window.addEventListener('keydown',exit);window.addEventListener('blur',reset)
  return()=>{window.removeEventListener('keydown',exit);window.removeEventListener('blur',reset)}
 },[close])
 useEffect(()=>{
  if(!step)envelope.current?.focus({preventScroll:true})
  else panel.current?.querySelector<HTMLElement>('[data-turn]')?.focus({preventScroll:true})
  const anchor=step?panel.current:document.querySelector('.first-post')
  anchor?.scrollIntoView({block:step?'nearest':'start'})
 },[step,prompt,wrong])
 const exits=<div className="row post-exits">
 {step!==3&&<button data-testid="solo-join" onClick={()=>close(true)}>{c('真人大厅','Meet players','真人大廳')}</button>}
 <button data-testid="solo-exit" onClick={()=>close(false)}>{c('退出试玩','Exit','離開試玩')}</button></div>
 return <section className="first-post">
 <div className="row"><h2 className="grow">{c('末班车的信','Last train mail','尾班車嘅信')}</h2>
 {(step===0||step===3)&&exits}</div>
 <div className="post-layout">
 <article>
 <Stage preview>
 <Backdrop phase={step===3?'home':'lobby'}/>
 <PreviewPair p={p}/>
 {step===0&&<button ref={envelope} data-testid="envelope" onClick={()=>set(1)} className="letter">{c('拆信','Open letter','拆信')}</button>}
 {(step===1||step===2)&&<svg aria-hidden="true" className="postcard" viewBox="0 0 42 26" shapeRendering="crispEdges">
 <path fill="#321c32" d="M0 0h42v26H0z"/><path fill="#ffe4ac" d="M2 2h38v21H2z"/>
 <path fill="#af5c4b" d="M5 9h14v2H5zM5 14h16v2H5zM5 18h10v1H5zM24 4h14v14H24z"/>
 <path fill="#fff2c2" d={address%2?'M30 6h4v1h-3v2h-2v4h2v1h4v1h-6v-2h-2V8h3z':'M30 6h2v3h4v2h-2v2h1v2h-2v-1h-4v1h-2v-2h1v-2h-2V9h4z'}/>
 {step===2&&<path fill={address>1?'#f5a826':'#308ac0'} d="M2 20h38v3H2z"/>}
 </svg>}
 {step===3&&<LetterAtHome address={address}/>}
 </Stage>
 </article>
 <section ref={panel} className="panel post-panel">
 <small>{c('阿岚 · 模拟搭档 · 仅本机','Lan · Simulated partner · Local only','阿嵐 · 模擬拍檔 · 只限本機')}</small>
 {step===0?<><label>{c('用哪种语言读信？','Read the letter in…','想用咩話睇信？')}
 <span className="practice-select"><PracticeFlag lang={p.target} text={false}/><select data-testid="solo-lang" value={p.target} onChange={e=>edit({...p,target:e.target.value as Profile['target']})}>{languages}</select></span></label>
 <p>{c('点车站的信，和阿岚一起把它寄到新家。','Open the letter at the station. Help Lan send it home.','撳車站封信，同阿嵐一齊寄返新屋。')}</p></>:step===3?<div className="success" role="status">
 <h2 data-turn tabIndex={-1}>{c('信到了！','It arrived!','收到信喇！')}</h2>
 <p>{c('邮票和颜色都对上了。下一封，想和谁一起寄？','The stamp and colour matched. Who will you write with next?','郵票同顏色都啱。下一封，想同邊個一齊寄？')}</p>
 <button className="primary" data-testid="solo-finish" onClick={()=>close(true)}>{c('回来邀请或加入朋友','Invite or join friends','返去邀請或加入朋友')}</button></div>:<>
 <p data-turn={step===1&&!prompt?'clue':undefined} tabIndex={-1} lang={p.target} className="post-clue" data-testid="post-clue">{address%2?'☾':'★'}　{clue}</p>
 {step===1?<><form onSubmit={e=>{
   e.preventDefault()
   if(composing.current)return
   if(!text.trim()||forbidden(text)){warn(true);return}
   e.currentTarget.querySelector('input')?.blur()
   tell(cue(text))
 }}>
 <label>{c('说说图案或问颜色，语言不限。','Describe it or ask about colour in any language.','講吓圖案或者問顏色，用咩話都得。')}
 <input autoComplete="off" spellCheck={false} maxLength={200} data-testid="solo-text" value={text}
 onCompositionStart={()=>composing.current=true} onCompositionEnd={()=>composing.current=false} onBlur={()=>composing.current=false}
 onKeyDown={e=>{if(e.key==='Enter'&&(e.nativeEvent.isComposing||e.keyCode===229))e.preventDefault()}}
 onChange={e=>{write(e.target.value);warn(false)}}/></label>
 {error&&<small role="status">{c('请输入一句话，不含链接。','Write a message without links.','請寫一句說話，唔好加連結。')}</small>}
 <button className="primary" data-testid="solo-send">{c('告诉阿岚','Tell Lan','話畀阿嵐知')}</button></form>
 {prompt&&<p data-turn tabIndex={-1} role="status" lang={p.target} className="post-follow" data-testid="post-follow">{l('阿岚','Lan','阿嵐')} · {follow}</p>}
 <div className="stamp-choice">
 <small lang={p.target}>{frame}</small>
 <button data-testid="stamp-star" lang={p.target} onClick={()=>tell('star')}>★ {stars}</button>
 <button data-testid="stamp-moon" lang={p.target} onClick={()=>tell('moon')}>☾ {moon}</button>
 </div>
 {help??<details><summary>{c('问伙伴','Ask pet','問寵物')}</summary>
 <p lang={p.target}>{l('我看到……你那边有什么颜色？','I see … What colour do you see?','我見到……你嗰邊係咩色？')}</p></details>}</>:<>
 <p data-turn={wrong<0?'reply':undefined} tabIndex={-1} role="status" lang={p.target} data-testid="post-reply">{reply}</p>
 {wrong>=0?<div className="post-retry">
 <p data-turn tabIndex={-1} role="status" data-testid="post-miss">{wrong%2!==address%2
   ?c('图案没对上，看看信封上的邮票。','The shape differs. Check your stamp.','圖案唔同，睇吓信封上面張郵票。')
   :c('图案对了！再看阿岚说的颜色。','The shape matches! Check the colour in Lan’s reply.','圖案啱喇！睇多眼阿嵐講嘅顏色。')}</p>
 <button data-testid="post-retry" onClick={()=>miss(-1)}>{c('再选邮筒','Pick again','再揀郵筒')}</button>
 </div>:<>
 <small>{c('选一个邮筒投信','Choose a mailbox','揀個郵筒寄信')}</small>
 <div className="mailboxes">{[0,1,2,3].map(n=><button key={n} lang={p.target} data-testid={'box-'+n} className={n>1?'amber':'blue'} onClick={()=>{
   if(n===address)set(3);else miss(n)
 }}><i aria-hidden>{n%2?'☾':'★'}</i>{n>1?gold:blue} · {n%2?moon:stars}</button>)}</div>
 </>}
 </>}
 {exits}
 </>}
 </section></div></section>
}
