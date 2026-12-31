import type {Language,SignalTopic,StoryProgress} from '../../shared/index.ts'

const labels={
 zh:['邮路','机关','轮','旧','轮次未知'],
 yue:['郵路','機關','輪','舊','唔知邊輪'],
 en:['Route','Switch','Round','Old','Round unknown'],
 ja:['配達','仕掛け','回目','以前','回数不明'],
 ko:['배달','장치','회차','이전','회차 미상']
} satisfies Record<Language,string[]>

export function origin(lang:Language,postal:boolean,index:number,round:number|undefined,current:boolean){
 const [route,signal,unit,old,unknown]=labels[lang]
 if(round===undefined)return unknown
 const count=lang==='en'?unit+' '+round:round+unit
 return (current?'':old+' · ')+(postal?route:signal)+' '+(index+1)+' · '+count
}
export function signalOrigin(lang:Language,topic:SignalTopic|undefined,story:StoryProgress|undefined){
 if(!topic)return story?.ribbon?labels[lang][4]:''
 return origin(lang,false,topic.step,topic.round,topic.step===story?.step&&
   topic.round===story.ribbon?.round&&topic.batch===story.ribbon.batch)
}
