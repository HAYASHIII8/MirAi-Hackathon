import {useState} from 'react'
import type {Language,StoryProgress,RibbonView} from '../../shared/index.ts'
import './ribbon.css'

const selection={
 zh:'已选印记 · 提供者',yue:'揀咗嘅印仔 · 提供者',en:'Seal selected · source',
 ja:'選択済みのスタンプ · 聞いた相手',ko:'선택한 도장 · 알려 준 사람'
} satisfies Record<Language,string>
const relayReminder={
 zh:'只需转告上方的新标记和这枚印记，无需重选。',
 yue:'講返上面新嘅記號同呢個印仔畀對方聽就得，唔使再揀。',
 en:'Pass on the current mark above and this seal. No need to choose again.',
 ja:'上の記号とスタンプを伝えるだけで大丈夫です。再選択は不要です。',
 ko:'위의 기호와 이 도장을 알려 주세요. 다시 고르지 않아도 돼요.'
} satisfies Record<Language,string>
const reroute={
 zh:'潮水改道，重问地点和印记。',
 yue:'潮水轉咗，問多次送去邊同用咩印仔。',
 en:'Tide shift! Ask again for the new spot and seal.',
 ja:'潮が変わりました。新しい場所とスタンプを聞き直しましょう。',
 ko:'물길이 바뀌었어요. 새 장소와 도장을 다시 물어보세요.'
} satisfies Record<Language,string>
const copy={
 zh:['第 # 轮','告诉','问','选对方给你的印记','机关重新亮起，重问标记和印记。证词不变。','选好印记，按收到的标记一起封存。','选好地点和印记，再放下礼物。','已封存，等全队一起核对。','松树 雪花 风筝 船 兔子 伞'],
 yue:['第 # 輪','話畀呢位聽','問','揀對方畀你嘅印仔','機關又着燈喇，問多次記號同印仔。證詞冇變。','揀好印仔，撳對方講嘅記號就會封好。','揀好地方同印仔，再擺低份禮物。','封好咗，等齊人先對。','松樹 雪花 紙鷂 船 兔仔 遮'],
 en:['Round #','Tell','Ask','Received seal','Switch reset. Ask for the mark and seal again. Testimony stays.','Choose the seal you received, then tap the mark you received to lock both.','Choose the spot and seal your partner gave you, then place the gift.','Locked. Waiting for everyone to check together.','Pine Snowflake Kite Boat Rabbit Umbrella'],
 ja:['第 # 回','伝える相手','聞く相手','聞いたスタンプ','仕掛けが再点灯。記号とスタンプをもう一度聞いてください。証言は同じです。','聞いたスタンプを選び、聞いた記号を押すと両方が確定します。','聞いた場所とスタンプを選んで贈り物を置きます。','確定しました。全員そろってから照合します。','松 雪の結晶 たこ 船 うさぎ 傘'],
 ko:['#번째','알려 줄 사람','물어볼 사람','상대가 알려 준 도장을 고르세요','장치가 다시 켜졌어요. 기호와 도장을 다시 물어보세요. 증언은 그대로예요.','도장을 고르고 들은 기호를 누르면 둘 다 확정돼요.','장소와 도장을 고른 뒤 선물을 놓으세요.','확정했어요. 모두 제출하면 함께 확인해요.','소나무 눈송이 연 배 토끼 우산']
} satisfies Record<Language,string[]>

export function useRibbon(view?:StoryProgress['ribbon']){
 const [pick,set]=useState<{batch:string;value:number}>()
 const stamp=view?.mine??(pick&&pick.batch===view?.batch?pick.value:undefined)
 return {stamp,choose:(value:number)=>set(view?{batch:view.batch,value}:undefined)}
}
type Props=ReturnType<typeof useRibbon>&{view:NonNullable<StoryProgress['ribbon']>;lang:Language;to?:string;from?:string;post?:boolean;relayOnly?:boolean;signal?:string}

export function Ribbon({view,lang,from,to,stamp,choose,post,relayOnly,signal}:Props){
 const [turn,tell,ask,prompt,again,story,gift,waiting,words]=copy[lang]
 const options=words.split(' ').map((w,i)=>'ABCDEF'[i]+' · '+w)
 const locked=view.mine!==undefined
 return <div className="relay-box" data-testid="ribbon" lang={lang}>
  <div role="status" aria-atomic="true">
   <b>{turn.replace('#',String(view.round))}</b> · {tell} <bdi>{to}</bdi> → {signal&&<><span className="relay-unit">{lang==='ja'?'記号 ':lang==='en'?'mark ':''}<bdi data-testid="signal-out">{signal}</bdi></span> + </>}<span className={post?undefined:'relay-unit'}>{!post&&(lang==='ja'?'スタンプ ':lang==='en'?'seal ':'')}<strong data-testid="ribbon-out" data-value={view.outgoing}>{options[view.outgoing!]}</strong></span>
   {relayOnly&&<div data-testid="relay-reminder">{relayReminder[lang]}</div>}
   {view.round>1&&!locked&&!relayOnly&&<div data-testid="ribbon-again">{post?reroute[lang]:again}</div>}
  </div>
  {!relayOnly&&<><label>{locked?selection[lang]:ask} <bdi>{from}</bdi>
   <select data-testid="ribbon-select" aria-label={lang==='ja'?(locked?selection.ja:ask+' · スタンプ')+' '+from:undefined} disabled={locked} value={stamp??''} onChange={e=>choose(Number(e.target.value))}>
    <option disabled value="">{prompt}</option>
    {options.map((s,i)=><option key={i} value={i}>{s}</option>)}
   </select>
  </label>
  <div data-testid="relay-action" role="status">{locked?waiting:post?gift:story}</div></>}
 </div>
}
