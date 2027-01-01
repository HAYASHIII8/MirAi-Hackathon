import type {Intent} from './guard.ts'

/** The caller chooses the practice language AFTER the player chooses an action.
 * Show only as a private scaffold. Never auto-fill the draft or send it. */
export type PracticeLanguage='zh'|'en'|'yue'
type Frame={label:string; ask:string; alternative:string}
export const frames:Record<PracticeLanguage,Record<Intent,Frame>>={
 zh:{
  time:{label:'说时间',ask:'……是什么时候？',alternative:'……还要等多久？'},
  place:{label:'说位置或方向',ask:'……在哪一边？',alternative:'从……往……走。'},
  check:{label:'确认理解',ask:'你是说……，对吗？',alternative:'我理解的是……，没听错吧？'},
  repeat:{label:'请对方再说',ask:'……那部分能再说一遍吗？',alternative:'能把……说慢一点吗？'},
  invite:{label:'约下次',ask:'下次要不要一起……？',alternative:'我们……再见面，好吗？'}
 },
 en:{
  time:{label:'Talk about time',ask:'When does ___ start?',alternative:'How much longer until ___?'},
  place:{label:'Locate or guide',ask:'Which side is ___ on?',alternative:'From ___, head toward ___.'},
  check:{label:'Check my understanding',ask:'Do you mean ___?',alternative:'So ___, is that right?'},
  repeat:{label:'Ask to hear it again',ask:'Could you repeat the part about ___?',alternative:'Could you say ___ more slowly?'},
  invite:{label:'Invite someone back',ask:'Want to ___ together next time?',alternative:'Shall we meet again on ___?'}
 },
 yue:{
  time:{label:'講時間',ask:'……幾時開始呀？',alternative:'仲要等幾耐先至……呀？'},
  place:{label:'講位置或者指路',ask:'……喺邊一邊呀？',alternative:'由……向……行。'},
  check:{label:'確認理解',ask:'你係咪話……呀？',alternative:'即係……，啱唔啱呀？'},
  repeat:{label:'請對方講多次',ask:'……嗰段可唔可以講多次呀？',alternative:'講到……嗰陣可唔可以慢啲呀？'},
  invite:{label:'約下次',ask:'下次一唔一齊……呀？',alternative:'不如我哋……再見面，好冇？'}
 }
}
