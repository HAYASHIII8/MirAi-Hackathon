import {useEffect,useState,useRef} from 'react'
import type {Language} from '../../../shared/index'
import {packs} from './packs'
import {checkForm} from './review.ts'
type Props={menu:Language;target:Language}
const names={
 zh:'案外练习|提示|核对|换场换角色 · 无提示|取消并清除|本机朗读|请看文字|重试|匹配到练习要点，请自行核对意思。|选量词配物|先复述方向，再追问|拼出问题确认变更|选持续或期限|补方向助词和敬语|只在这里练，不发送、不保存。',
 en:'Side practice|Hint|Check|Change roles and places · no hints|Cancel and clear|Read locally|Use the text|Retry|Pattern found. Check the meaning yourself.|Match the classifier|Repeat the direction and ask a follow-up|Build a question to confirm the change|Duration or deadline?|Add direction particles and a polite ending|Private. Nothing sent or saved.',
 yue:'案外練習|提示|核對|轉場換角色 · 冇提示|取消同清除|本機讀出|請睇文字|再試|搵到練習重點，意思要自己核對。|揀量詞配物件|講返方向再追問|砌句問清楚改動|揀持續定限期|補方向助詞同敬語|淨係喺度練，唔會送出或者儲存。',
 ja:'事件外の練習|ヒント|確認|場所と役を変える・ヒントなし|中止して消去|端末で再生|文字で確認|やり直す|表現の形を確認。意味は自分で確かめてね。|量詞を選ぶ|方向を復唱し、聞き返す|変更を確認する質問を作る|継続か期限か|方向の助詞と丁寧な表現を選ぶ|ここだけの練習。送信・保存なし。',
 ko:'별도 연습|힌트|확인|장소와 역할 바꾸기 · 힌트 없음|취소 및 지우기|기기에서 듣기|글로 확인|다시 시도|표현 형식을 찾았어요. 의미는 직접 확인하세요.|양사 선택|방향을 따라 말하고 되묻기|변경 사항을 확인하는 질문 만들기|지속 또는 기한 선택|방향 조사와 높임말 선택|전송하거나 저장하지 않는 개인 연습이에요.'
}
export default function Practice({menu,target}:Props){
 const t=names[menu].split('|'),task=t[{zh:9,yue:10,en:11,ja:12,ko:13}[target]]
 const [step,go]=useState(-1),[answers,pick]=useState<string[]>([]),[hint,show]=useState(false),[checked,mark]=useState(false),[silent,mute]=useState(false),[draft,edit]=useState('')
 const speech=useRef<SpeechSynthesisUtterance|null>(null)
 function stop(){if(speech.current){speech.current=null;window.speechSynthesis.cancel()}}
 useEffect(()=>()=>stop(),[])
 function reset(i:number){stop();go(i);pick([]);show(false);mark(false);mute(false);edit('')}
 if(step<0)return <button type="button" data-testid="practice-open" onClick={()=>reset(0)}>{t[0]} · {task}</button>
 const r=packs[target],correct=r.slots.map(([a,k])=>a[k]),wrong=correct.findIndex((x,i)=>x!==answers[i])
 const ok=checked&&step===0&&wrong<0
 const result=checked&&step===1?checkForm(target,draft):undefined
 const choose=(i:number,x:string)=>{const next=answers.slice();next[i]=x;pick(next);mark(false)}
 function play(){try{const s=window.speechSynthesis,v=s.getVoices().find(x=>x.localService&&/^en(-|$)/i.test(x.lang));if(!v||s.speaking||s.pending){mute(true);return}const u=new SpeechSynthesisUtterance(r.line);u.voice=v;u.lang=v.lang;u.onend=()=>{speech.current=null};u.onerror=()=>{if(speech.current===u){speech.current=null;mute(true)}};speech.current=u;s.speak(u)}catch{speech.current=null;mute(true)}}
 return <section data-testid="practice" data-language={target} data-round={step+1}>
 <strong>{t[0]} {step+1}/2 · {task}</strong><small>{t[14]}</small>
 {step===0?<><p lang={target}>{r.scene}</p><p lang={target}>{r.line}</p>
 {target==='en'&&<button type="button" onClick={play}>{silent?t[6]:t[5]}</button>}
 <button type="button" data-testid="practice-hint" aria-expanded={hint} onClick={()=>show(!hint)}>{t[1]}</button>
 {hint&&<p lang={target}>{r.help}</p>}
 {target==='en'?<div lang="en"><p>{answers.join(' ')} ?</p>{r.slots[0][0].map((x,j)=><button type="button" key={x} data-testid={'word-0-'+j} disabled={answers.includes(x)} onClick={()=>choose(answers.length,x)}>{x}</button>)}</div>:r.slots.map(([opts],i)=><div key={i} lang={target}>{i+1}. {opts.map((x,j)=><button type="button" key={x} data-testid={'word-'+i+'-'+j} disabled={ok} aria-pressed={answers[i]===x} onClick={()=>choose(i,x)}>{answers[i]===x?'✓ ':''}{x}</button>)}</div>)}</>:<label lang={target}>{r.transfer}<textarea data-testid="practice-transfer" lang={target} maxLength={150} autoComplete="off" spellCheck={false} value={draft} onChange={e=>{edit(e.target.value);mark(false)}}/></label>}
 <div role="status" data-testid="practice-result" data-match={step?undefined:ok} data-kind={result?.kind}>{result?<span lang={target}>{result.message}</span>:checked&&<span lang={target}>{ok?names[target].split('|')[8]:r.slots[wrong][2]}</span>}</div>
 {!ok&&<button type="button" data-testid="practice-check" disabled={step?!draft.trim():!correct.every((_,i)=>answers[i])} onClick={()=>mark(true)}>{t[2]}</button>}
 {ok&&step===0&&<button type="button" data-testid="practice-next" onClick={()=>reset(1)}>{t[3]}</button>}
 <button type="button" data-testid="practice-retry" onClick={()=>reset(step)}>{t[7]}</button>
 <button type="button" data-testid="practice-clear" onClick={()=>reset(-1)}>{t[4]}</button></section>
}
