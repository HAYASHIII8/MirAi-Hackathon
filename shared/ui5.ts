import {menus} from './menus.ts'
import {uiEast} from './uiEast.ts'
const extra:Record<string,string>={"日语":"日文","韩语":"韓文","中性":"中性","柔美":"柔美","眼型":"眼形","眼色":"眼色","上衣":"上身衫","短袖":"短袖","外套":"外套","衣色":"衫色","短裙":"短裙","鞋":"鞋","便鞋":"便鞋","靴子":"長靴","球鞋":"波鞋","鞋色":"鞋色","英短":"英短","比熊":"比熊","柴犬":"柴犬","毛色":"毛色","耳朵":"耳仔","尖耳":"尖耳","垂耳":"耷耳","尾巴":"尾巴","直尾":"直尾","卷尾":"捲尾","蓬尾":"蓬尾","正在本机翻译…":"本機翻譯緊…"}
export function menu5(lang:string,zh:string,en:string,yue?:string):string{
 if(lang==='zh')return zh
 if(lang==='en')return en
 if(lang==='yue')return yue??menus[zh]??extra[zh]??missing(lang,zh)
 const v=uiEast[zh]?.[lang==='ja'?0:1]
 return (lang==='ja'||lang==='ko')&&v?v:missing(lang,zh)
}
function missing(lang:string,key:string){
 console.warn('missing-ui',lang,key)
 return lang==='ko'?'〔번역 없음〕':lang==='ja'?'〔未翻訳〕':'〔未有翻譯〕'
}
