import type {GameState,Language} from '../../../shared/index.ts'

const copy={
 main:['主线','Story','主線','本編','본편'],
 current:['当前','Current','而家','現在','현재'],
 now:['第 {n} 题','Puzzle {n}','第 {n} 題','問 {n}','문제 {n}'],
 next:['下一题 {n}','Next {n}','下題 {n}','次は問 {n}','다음 문제 {n}'],
 complete:['主线完成','Story complete','主線完成','本編クリア','본편 완료'],
 cleared:['完成第 {n} 章','Chapter {n} complete','完成第 {n} 章','第{n}章クリア','{n}장 완료'],
 practice:['单题练习','Practice','單題練習','単問練習','단일 연습'],
 help:['从家园到旅途','From home to the trail','由屋企出發','旅の手引き','여행 안내'],
 move:['移动','Move','移動','移動','이동'],
 seal:['选对方的印记，再按对方的图形','Choose the received seal, then the matching mark.','揀收到嘅印仔，再撳對方嘅圖案','聞いたスタンプを選び、相手の記号を押そう','받은 도장을 고르고 상대의 기호를 누르세요'],
 locked:['已封存','Locked','已封好','確定済み','확정 완료'],
 roster:['调查','Inspected','調查','調査','조사'],
 device:['机关','Switches','機關','仕掛け','장치'],
 share:['交换线索','Exchange clues','交換線索','情報交換','단서 교환'],
 waiting:['队伍进度','Team progress','隊伍進度','チームの進捗','팀 진행'],
 submit:['共同核对','Compare answers','一齊核對','答え合わせ','답 확인'],
 proposal:['打开选关提议，查看后决定是否同意。','Open the proposal and accept or decline.','打開揀關提議，睇完再決定。','提案を開いて同意するか選ぼう。','제안을 열어 수락하거나 거절하세요.'],
 awaiting:['已同意，等待','Agreed. Waiting for','同意咗，等緊','同意済み。返事待ち','동의 완료 · 응답 대기'],
 first:['先调查全部标记','Inspect every marker first','先查晒所有記號','まず全ての印を調べよう','모든 표시를 먼저 조사하세요']
} as const
export function ui(l:Language,key:keyof typeof copy,n=0){
 return copy[key][{zh:0,en:1,yue:2,ja:3,ko:4}[l]].replace('{n}',String(n))
}

// A solved snapshot can already point at the next step. The public catalogue
// owns the completed total. Never count a guest's hidden page as zero.
export function progressOf(g:GameState,l:Language){
 const v=g.cases,here=v?.current,entry=here?v?.stops[here]:undefined
 const story=g.phase!=='home'&&g.mode==='story'&&g.story
 const practice=!!(story&&(g.phase==='solved'?entry?.practice:entry?.stop?.practice??entry?.practice))
 const main=v?.team.includes(g.me)?v.main:undefined
 const next=v?.nextStory?.startsWith('story:')?Number(v.nextStory.slice(6))+1:undefined
 const num=here?.startsWith('story:')?Number(here.slice(6))+1:story?story.step+(g.phase==='solved'&&!practice?0:1):undefined
 const current=story&&num?(practice?ui(l,'practice')+' · '+ui(l,'now',num):g.phase==='solved'?ui(l,'cleared',g.chapter):ui(l,'current')+' '+num+'/12'):''
 const total=main===undefined?'':ui(l,'main')+' '+main+'/12'
 const upcoming=main===undefined?'':main===12?ui(l,'complete'):next?ui(l,'next',next):''
 return {current,total,upcoming,practice}
}
