import type {Language} from '../../shared/index.ts'
import type {Intent,SceneId,Step} from './coachModel.ts'
import {contextCue,line} from './coachLines.ts'
import {storyCue} from '../../shared/coachCues.ts'

export const goals=['time','place','check','repeat','invite'] as const
export type Goal=typeof goals[number]
// Future opt-in adapter. Only a private note's explicit submit handler may call
// this. Nothing is inferred while typing. No model or note field is installed.
export type LocalIntentLookup=(ownNote:string)=>Goal|null
export function lookupOnRequest(ownNote:string,lookup?:LocalIntentLookup):Goal|null{
 if(!lookup||typeof ownNote!=='string'||ownNote.length>240||!ownNote.trim()||[...ownNote].length>120)return null
 try{
  const result=lookup(ownNote)
  return result&&goals.includes(result)?result:null
 }catch{return null}
}
export const trackedGoal=(goal:Goal):Intent|undefined=>
 goal==='check'?'clarify':goal==='time'||goal==='place'?goal:undefined

import {coachEast} from '../../shared/coachEast.ts'
const say=(zh:string,en:string,yue:string)=>{const [ja,ko]=coachEast[zh]; return {zh,en,yue,ja,ko}}
export const picker={
 open:say('我想说…','How do I say…','我想講…'),
 private:say('只有你能看，不会发送。','Private. Nothing is sent.','淨係你睇到，唔會送出。'),
 time:say('问时间或日期','Time or date','問時間或日期'),
 place:say('描述位置','Describe a place','講位置'),
 check:say('确认意思','Check a detail','確認意思'),
 repeat:say('请慢点重说','Ask to repeat','請對方講慢啲'),
 invite:say('再约一次','Invite again','再約一次'),
 where:say('情境','Setting','情境'),
 reset:say('回到当前任务','Back to task','返去而家嘅任務'),
 start:say('给我个开头','Give me a start','幫我開個頭'),
 chat:say('回到聊天','Back to chat','返去傾偈')
}
const prompt={
 time:say('想问哪件事、哪一天，或几点？先试着问一句。','Pick the event. Try asking what day or time it is.','想問邊件事、邊日定幾點？試吓自己問一句。'),
 place:say('选个你们都看得到的参照物，试着说说位置。','Pick a shared landmark. Try describing where you are.','揀樣大家都見到嘅嘢，試吓講自己喺邊。'),
 check:say('试着复述一个细节，问问自己理解得对不对。','Try repeating one detail and checking you understood.','試吓講返一個細節，問拍檔你有冇聽錯。'),
 repeat:say('指出没听清的部分，请对方再说慢一点。','Name the part you missed. Ask to hear it again more slowly.','講畀拍檔知邊度聽唔清，請佢慢慢講多次。'),
 invite:say('想和伙伴再做什么？试着发出邀请。','What would you like to do together next? Try inviting them.','下次想一齊做咩？試吓約拍檔。')
}
const openings={
 time:say('什么时候……？','When …?','幾時……？'),
 place:say('我在……','I’m …','我喺……'),
 check:say('你是说……？','Do you mean …?','你係咪話……？'),
 repeat:say('可以再……吗？','Could you …?','可唔可以再……？'),
 invite:say('要不要一起……？','Would you like to …?','不如一齊……？')
}
const train={
 time:say('原定……发车，还是实际……才发车？','Was it due to leave at … or did it actually leave at …?','係原定……開車，定係實際……先開？'),
 place:say('我在车站的……旁边等你。','I’ll wait beside … at the station.','我喺車站嘅……隔籬等你。'),
 check:say('你是说这班车……，对吗？','Did you mean this train …?','你係咪話呢班車……？'),
 repeat:say('刚才说到车次的那部分，可以再慢慢说一次吗？','Could you repeat that part about the train more slowly?','頭先講班車嗰段，可唔可以慢慢講多次？'),
 invite:say('下次还想一起坐车去……吗？','Want to take the train to … together next time?','下次想唔想再一齊搭車去……？')
}
const post={
 time:say('……那天去邮局方便吗？','Would … be a good day to go to the post office?','……嗰日去郵局得唔得？'),
 place:say('我在邮局附近的……等你。','I’ll wait by … near the post office.','我喺郵局附近嘅……等你。'),
 check:say('你说的是信上的……吗？','Do you mean … on the letter?','你係咪話封信上面嘅……？'),
 repeat:say('能把刚才说到信的那部分再慢慢说一次吗？','Could you say that part about the letter again more slowly?','封信嗰段，可唔可以慢慢講多次？'),
 invite:say('下次一起去邮局……，好吗？','Shall we go back to the post office to … together?','下次一齊返郵局……，好唔好？')
}
const home={
 time:say('下次……见，方便吗？','Would … work for our next get-together?','下次……見，你得唔得閒？'),
 place:say('我在屋里的……旁边等你。','I’ll wait next to … inside the house.','我喺屋入面嘅……隔籬等你。'),
 check:say('你是说下次一起……，对吗？','Did you mean we could … together next time?','你係咪話下次一齊……？'),
 repeat:say('能把刚才最后那部分再慢慢说一次吗？','Could you tell me that last part more slowly?','最後嗰段，可唔可以慢慢講多次？'),
 invite:say('下次还来家里一起……，好吗？','Would you like to come over again to … together?','下次再嚟屋企一齊……，好唔好？')
}
const frame={
 time:say('……是在什么时候？','When is …?','……係幾時？'),
 place:say('我在……的……边。','I’m on the … side of …','我喺……嘅……邊。'),
 check:say('你是说……，对吗？','You mean …, right?','你係咪話……，啱唔啱？'),
 repeat:say('……那部分，可以说慢一点吗？','Could you say … more slowly?','……嗰段，可唔可以講慢啲？'),
 invite:say('下次要不要一起……？','Shall we … together next time?','下次不如一齊……？')
}
export function phrase(scene:SceneId,goal:Goal,step:Step,menu:Language,target:Language,task?:number,preview=false){
 const intent=task===7&&goal==='time'?'clarify':trackedGoal(goal)
 const cue=goal==='check'&&task!==undefined?storyCue(task):intent&&contextCue(scene,intent,task,preview)
 if(cue){
  if(step!==1)return (step===0?cue.aim:step===2?cue.frame:cue.example)[step?target:menu]
  if(preview)return say('邮票上是……','My stamp shows …','郵票上面係……')[target]
  if(scene==='tidal')return (goal==='place'?say('从……算起','Starting from …','由……計起'):openings.check)[target]
  if(task===7)return say('日期里的……','In this date, …','日期入面嘅……')[target]
  if(task===8)return say('先发生的是……？','Did … happen first?','係咪……先發生？')[target]
  return cue.brief[target]
 }
 if(!step)return prompt[goal][menu]
 if(step===1)return openings[goal][target]
 if(step===2)return frame[goal][target]
 if(scene==='theatre'||scene==='change'){
  if(intent)return line(scene,intent,step,target,'neutral')
  return goal==='repeat'?home.repeat[target]:frame.invite[target]
 }
 return (scene==='home'?home:scene==='train'?train:post)[goal][target]
}
