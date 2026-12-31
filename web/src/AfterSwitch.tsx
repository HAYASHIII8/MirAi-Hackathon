import {waitLine} from './motion/state'
import {say} from './motion/words'
import type {ReactNode} from 'react'
import type {GameState,Language} from '../../shared/index.ts'
const next={
 zh:['把你的图形和印记转告给','等待其他伙伴完成调查和机关。','全队已就绪。点「投票汇合」。','你已投票，等待伙伴。'],
 yue:['將你嘅圖案同印記話畀呢位拍檔知','等其他拍檔查完同啟動機關。','齊人喇，撳「投票匯合」。','你投咗票，等其他拍檔。'],
 en:['Pass your mark and seal to','Wait for the others to finish investigating and activate their switches.','Everyone is ready. Tap Regroup.','Your vote is in. Wait for your partners.'],
 ja:['記号とスタンプを伝える相手','ほかの人の調査と仕掛けの操作を待とう。','全員の準備ができました。「合流に投票」を押そう。','投票済みです。仲間を待とう。'],
 ko:['기호와 도장을 알려 줄 상대','동료들이 조사를 마치고 장치를 켤 때까지 기다리세요.','모두 준비됐어요. ‘합류 투표’를 누르세요.','투표했어요. 동료를 기다리세요.']
} satisfies Record<Language,string[]>
export function AfterSwitch({g,menu,to,title,children,known}:{known:boolean;children:ReactNode;g:GameState;menu:Language;to?:string;title:string}){
 const mode=g.story?.relayOnly?0:!g.voteRound?1:g.ready.includes(g.me)?3:2
 return <small className="latch-status switch-confirmed" role="status" lang={menu} data-testid="switch-status" data-next={['relay','wait','vote','voted'][mode]}>
  {children}<b>{title}</b> · {!known&&say(menu,'confirmed')} {mode===1?say(menu,waitLine(g)):next[menu][mode]} {mode===0&&<bdi>{to}</bdi>}
 </small>
}
