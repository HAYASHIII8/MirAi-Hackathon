import type {Language} from '../../shared'
import {useCopy} from './journey'

// Keep flags same-origin even in small bundles under Node's image policy.
const flags={
 ja:new URL('./flags/jp.svg?no-inline',import.meta.url).href,
 ko:new URL('./flags/kr.svg?no-inline',import.meta.url).href,
 zh:new URL('./flags/cn.svg?no-inline',import.meta.url).href,
 en:new URL('./flags/gb.svg?no-inline',import.meta.url).href,
 yue:new URL('./flags/hk.svg?no-inline',import.meta.url).href
}
export function PracticeFlag({lang,text=true}:{lang:Language;text?:boolean}){
 const c=useCopy()
 const name={ja:c('日语','Japanese','日文'),ko:c('韩语','Korean','韓文'),zh:c('普通话','Mandarin','普通話'),en:c('英语','English','英文'),yue:c('粤语','Cantonese','廣東話')}[lang]
 return <span className="practice-language" data-language={lang} title={c('练习语','Practice language','練習語言')+' · '+name}>
  <span className="practice-flags" aria-hidden="true">
   <img alt="" src={lang==='yue'?flags.zh:flags[lang]}/>
   {lang==='yue'&&<img alt="" src={flags.yue}/>}
  </span>
  {text&&<span>{name}</span>}
 </span>
}
