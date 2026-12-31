import {storyCue,previewCue,tidalCue,correction,type Cue} from '../../shared/coachCues.ts'
import type {Language} from '../../shared/index.ts'
import type {Intent,SceneId} from './coachModel.ts'

// No raw clue, chat, destination, room code or correct answer enters this vocabulary.
type Line=Record<Language,string>
import {coachEast} from '../../shared/coachEast.ts'
const say=(zh:string,en:string,yue:string):Line=>{const [ja,ko]=coachEast[zh]; return {zh,en,yue,ja,ko}}
export const ui={
 time:say('时间','Time','時間'), place:say('方位','Place','方位'), clarify:say('确认','Check','確認'),
 ask:say('问伙伴','Ask pet','問寵物'), close:say('收起','Close','收埋'), chat:say('去聊天','Go to chat','去傾偈'),
 quiet:say('安静模式','Quiet mode','安靜模式'), resume:say('恢复邀请','Allow nudges','恢復邀請'),
 recheck:say('再核对方位？','Check positions?','再對吓方位？'),
 nudge:say('一起想想？','Think together?','一齊諗吓？'),
 next:say('换个情境','New setting','換個情境'), back:say('回到当前情境','Back to this setting','返去而家嘅情境'),
 focus:say('理一下思路','Plan it','理吓思路'), frame:say('看看句架','Sentence frame','睇句式'),
 example:say('举个例子','Example','睇例子'),
 reflect:say('和队友说过了？自评','Spoke to your partner? Reflect','同隊友講咗未？自評'),
 helpLevel:say('提示','Help','提示'),later:say('事后复习','Later review','之後溫習'),
 solo:say('我已用自己的话表达过（含当面）','I used my own words, including in person','我用自己嘅話講過（包括當面）'),
 guided:say('借了提示','With help','用咗提示'), copied:say('照着说的','Followed a model','跟住例句講'),
 dismiss:say('这次不用','Not now','今次唔使'), serverReview:say('线索复习','Clue review','線索温習'),
 skip:say('只在练习，不自评','Just practising · Skip','淨係練習，唔自評'),
 seen:say('看过提示','Hint viewed','睇過提示'),
 transfer:say('自评换情境独立尝试','Self-reported new context attempt','自評換咗情境自己試'),
 saved:say('本次自评','Your feedback','今次自評'),
 undo:say('撤销','Undo','撤銷'), memory:say('私人记忆','Private memory','私人記憶'),
 off:say('不记录','Off','唔記錄'),tab:say('仅本标签页','This tab','淨係呢個分頁'),device:say('记在本机','This device','記喺本機'),
 clear:say('清除此语言记录','Clear this language','清除呢種語言嘅記錄'),
 confirm:say('确认清除','Confirm clear','確定清除'),
 empty:say('尚无记录','No attempts yet','未有記錄'),
 privacy:say('只用你请求的帮助和自评。不读聊天或录音。最近的尝试用于调整提示，并非水平评分。','Only your help requests and self-reports. No chats or audio. Recent attempts shape hints, not a grade.','淨係用你要求嘅提示同自評。唔讀對話同錄音。只會調整提示，唔會評分。'),
 failure:say('存储受限。当前选择可能仅本页有效，其他标签或重开后可能仍有旧记录。恢复权限后重试，或在浏览器清除本站数据。','Storage restricted. Your choice may only apply on this page. Old data may remain in other tabs or after reopening. Restore permissions and retry or clear site data in your browser.','儲存受限。今次選擇可能淨係呢頁有效，其他分頁或者重開後可能仲有舊記錄。恢復權限再試，或者喺瀏覽器清除本站資料。'),
 retry:say('重试当前选择','Retry current choice','重試而家嘅選擇'),
 forgetFailed:say('未能确认删除角色或伙伴记录。恢复存储权限后重试，或在浏览器清除本站数据。','Character or pet data may remain. Restore storage access and retry or clear site data in your browser.','未能確認刪除角色或拍檔記錄。恢復儲存權限再試，或者喺瀏覽器清除本站資料。'),
 remembered:say('在资料里选择记住角色后，才可保存到本机。','Remember your character in Profile to enable device storage.','喺資料揀記住角色先可以存喺本機。'),
 neutral:say('还在了解你的习惯。','Still learning your preferences.','仲了解緊你嘅習慣。'),
 scaffold:say('按你的反馈，分步理清思路。','Based on your feedback, let’s break it down.','按你嘅回饋，分步諗吓。'),
 fade:say('按你的反馈，先给简短提醒。需要时可展开。','Based on your feedback, start with a short cue. More help is available.','按你嘅回饋，先提一提。有需要可以再睇。'),
 revisit:say('换个情境，先自己试试。','New setting. Try it your way first.','換個情境，自己試吓先。'),
 clue:say('线索提示','Clue help','線索提示'),
 server:say('仅这项会向游戏服务器请求提示并计入复习。','Only this option requests a server hint for your review.','淨係呢項會向遊戲伺服器攞提示，同埋計入温習。'),
 words:say('关键词','Words','關鍵詞'),phrases:say('句型','Phrases','句式'),explain:say('解释','Explain','解釋'),
 preview:say('私下演练 · 不记录','Rehearsal · No history','自己練習 · 唔記錄'),
 tidal:say('潮汐邮局','Tide Post Office','潮汐郵局'),
 train:say('夜车','Night train','夜車'),theatre:say('剧院','Theatre','劇院'),post:say('寄信','Post office','寄信'),home:say('家园邀约','Meet at home','約喺屋企'),change:say('改签','Rebooking','改飛')
}
const tasks:Record<SceneId,Record<Intent,Line>>={
 tidal:{
  time:say('商量什么时候再来邮局碰面。','Plan when to meet at the post office again.','傾吓幾時再喺郵局碰面。'),
  place:tidalCue.aim,
  clarify:correction.aim},
 train:{
  time:say('把你看到的时间信息告诉同伴。','Share the time detail you saw.','同拍檔講吓你睇到嘅時間。'),
  place:say('说说你在车站的什么位置。','Describe where you are at the station.','講吓你喺車站邊個位。'),
  clarify:say('请同伴确认你听到的那一处。','Check one detail you heard from your partner.','問清楚拍檔頭先講嘅一點。')},
 theatre:{
  time:say('和同伴核对开演时间。','Check the curtain time together.','同拍檔對吓幾點開場。'),
  place:say('告诉同伴在哪里等你入场。','Describe where to meet before the show.','講吓入場之前喺邊度等。'),
  clarify:say('问问你们说的是不是同一场。','Check if you mean the same performance.','問吓係咪講緊同一場戲。')},
 post:{
  time:say('你们要寄信。问问对方什么时候方便。','You’re posting a letter. Ask when your partner is free.','一齊寄信，問吓對方幾時得閒。'),
  place:say('约同伴在邮局附近碰面。','Pick a spot near the post office to meet.','約拍檔喺郵局附近等。'),
  clarify:say('和同伴核对一处没听清的细节。','Check one unclear detail with your partner.','同拍檔對吓一處聽唔清嘅細節。')},
 home:{
  time:say('邀请这位同伴下次再来，商量见面的时间。','Invite your partner back. Agree on a time to meet.','約拍檔下次再嚟，傾吓幾點見。'),
  place:say('用一件家具作参照，约同伴在家里碰面。','Use a piece of furniture to describe a meeting spot at home.','揀件傢俬做記認，約拍檔喺屋企見。'),
  clarify:say('复述同伴下次想一起做的事，问你理解得对不对。','Repeat your partner’s plan for next time and check you understood.','講返下次想一齊做嘅事，問吓有冇聽錯。')},
 change:{
  time:say('想改签，问问同伴想改到什么时候。','You need another train. Ask when your partner wants to leave.','要改飛，問拍檔想改到幾時出發。'),
  place:say('和同伴约个地方一起去改签。','Choose where to meet to change your tickets.','約個地方見面，一齊去改飛。'),
  clarify:say('问清楚同伴想改的是哪一段行程。','Ask which part of the journey needs changing.','問清楚拍檔想改邊段行程。')}
}
const guides:Record<Intent,Line[]>={
 time:[
 say('先想好是在说时刻还是时长。','Think: a point in time or a duration?','諗吓係講緊幾點，定係幾耐？'),
 say('先说发生什么，再补上何时或多久。最后问对方怎么看。','Name the event. Add when or how long. Ask what your partner thinks.','先講咩事，再講幾點或者幾耐，最後問拍檔點睇。'),
 say('我看到的是……，你那边呢？','I see … . How about you?','我見到……，你嗰邊呢？'),
 say('我这边的通知写着……，你看到的时间呢？','My notice says … . What time do you see?','我張告示寫住……，你見到幾點？')],
 place:[
 say('选一个彼此都能认出的参照物。','Pick a landmark you both know.','揀樣大家都認得嘅嘢。'),
 say('先说参照物，再说哪一边。让对方复述地点。','Name the landmark, then the side. Ask them to repeat the location.','先講地標，再講邊一邊。請對方講返個位置。'),
 say('我在……的……边。','I’m on the … side of … .','我喺……嘅……邊。'),
 say('我在……旁边等你。你能看到我吗？','I’ll wait beside … . Can you see me?','我喺……隔籬等你。你見唔見到我？')],
 clarify:[
 say('挑出没听清的那一小部分。','Choose the one part that was unclear.','揀出聽唔清楚嗰一小段。'),
 say('先复述你听到的，再问哪一点需要改。','Repeat what you heard, then ask what needs correcting.','講返你聽到嘅，再問邊度要改。'),
 say('你是说……吗？','Do you mean … ?','你係咪想講……？'),
 say('我听到的是……，可以再说一次吗？','I heard … . Could you repeat that part?','我聽到……，可唔可以講多次？')]
}
const smallCue={
 time:say('何时，还是多久？','When, or how long?','幾點，定幾耐？'),
 place:say('参照物在哪边？','Which side of the landmark?','地標邊一邊？'),
 clarify:say('哪一处不确定？','Which part is unclear?','邊度未清楚？')
}
const invitation=say('……方便吗？','Does … work for you?','……你得唔得閒？')
const meet=say('我们……再见，好吗？你想一起做什么？','Shall we meet again at … ? What would you like to do?','我哋……再見，好唔好？你想一齊做咩？')
export function contextCue(scene:SceneId,intent:Intent,task?:number,preview=false):Cue|undefined{
 if(preview&&scene==='post'&&intent==='clarify')return previewCue
 if(scene==='tidal')return intent==='place'?tidalCue:intent==='clarify'?correction:undefined
 const cue=storyCue(task)
 return cue?.intent===intent?cue:undefined
}
const tryOne=say('先说一小句。','Try one short phrase first.','試吓先講一句。')
export function line(scene:SceneId,intent:Intent,step:number,lang:Language,path:'scaffold'|'neutral'|'fade',task?:number,preview=false){
 const cue=contextCue(scene,intent,task,preview)
 if(cue){
  if(step===1)return path==='fade'?cue.brief[lang]:(path==='scaffold'?tryOne[lang]+' ':'')+cue.guide[lang]
  return (step===0?cue.aim:step===2?cue.frame:cue.example)[lang]
 }
 if(!step)return tasks[scene][intent][lang]
 if(step===1&&path==='fade')return smallCue[intent][lang]
 if(scene==='change'&&intent==='time'&&step===3)return say('你想改乘……那班车吗？','Would you like to switch to the … train?','你想改搭……嗰班車嗎？')[lang]
 if(intent==='time'&&scene!=='train'&&scene!=='theatre'&&step>=2)return (step===2?invitation:meet)[lang]
 return guides[intent][step===1&&path!=='scaffold'?0:step][lang]
}
