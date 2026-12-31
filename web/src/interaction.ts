import type {GameState,Language} from '../../shared/index.ts'
const lines={
 zh:['选中目标走近，停稳后按 E 或操作键。','调查','对话','查看','使用','值班员','前往','等停稳，再按一次操作键','点目标走近。停稳后按 E 或「调查」，每个人都要亲自查看。','走近标记，再按 E 或操作键'],
 yue:['揀目標行近，企定再撳 E 或操作掣。','調查','傾偈','睇吓','使用','當值職員','行近','企定再撳操作掣','撳目標行近。企定再撳 E 或「調查」，個個都要自己睇。','行近標記，再撳 E 或操作掣'],
 en:['Walk up to a target. Stop, then press E or the action button.','Inspect','Talk','View','Use','Clerk','Go to','Stop, then press the action button','Select a target to walk over. Everyone must stop and press E or Inspect.','Move close, then press E or the action button'],
 ja:['目標を選んで近づき、止まったら E か操作ボタンを押そう。','調べる','話す','見る','使う','係員','近づく','止まってから操作ボタンを押そう','目標を選んで近づこう。全員が止まってから E か「調べる」を押そう。','近づいてから E か操作ボタンを押そう'],
 ko:['목표를 골라 다가간 뒤 멈춰서 E 또는 행동 버튼을 누르세요.','조사','대화','보기','사용','역무원','다가가기','멈춘 뒤 행동 버튼을 누르세요','목표를 눌러 다가가세요. 각자 멈춘 뒤 E 또는 ‘조사’를 눌러야 해요.','다가가서 E 또는 행동 버튼을 누르세요']
} satisfies Record<Language,string[]>
export function interaction(lang:Language,g:GameState,key:string,names:Record<string,string>){
 const c=lines[lang],clerk=key==='clerk',prop=key.startsWith('prop:')
 const id=prop?key.slice(5).split('#')[0]:key
 const item=g.scene?.items.find(o=>o.id===key)
 const label=clerk?c[5]:prop?names[id]:item?.label
 const action=clerk?c[2]:prop&&!g.souvenirs.some(s=>s.id===id)?c[4]:g.inspected.includes(id)||prop||g.phase!=='split'?c[3]:c[1]
 return {key,label,action,help:c[0],move:c[6],pause:c[7],tutorial:c[8],short:c[9]}
}
export type ActionText=ReturnType<typeof interaction>
