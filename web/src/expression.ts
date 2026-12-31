// Offline fallback. Match complete utterances only; never present a partial
// word substitution or an unchanged input as a successful translation.
const phrases=[
 ['Hello','你好','你好呀','こんにちは','안녕하세요'],
 ['Thank you','谢谢','多謝','ありがとう','고마워요'],
 ['Where are you','你在哪里','你喺邊度','どこにいる','어디에 있어요'],
 ['Wait for me','等等我','等埋我','待って','기다려 줘'],
 ['I found a clue','我找到线索了','我搵到線索喇','手がかりを見つけた','단서를 찾았어요'],
 ['Can you hear me','你能听到我说话吗','你聽唔聽到我講嘢','聞こえる','들려요'],
 ['Please say that again','请再说一遍','唔該再講一次','もう一度お願い','다시 말해 주세요'],
 ['I am ready','我准备好了','我準備好喇','準備できた','준비됐어요'],
 ['What time is it','现在几点','而家幾點','今何時','지금 몇 시예요'],
 ['Let’s go','我们走吧','我哋走啦','行こう','가요'],
 ['I need help','我需要帮助','我需要幫手','助けて','도와주세요'],
 ['How is the weather today?','今天天气怎么样','今日天氣點呀','今日の天気は','오늘 날씨 어때요'],
 ['Where should we meet?','我们在哪里集合','我哋喺邊度集合','どこで会う','어디서 만날까요'],
 ['I can hear you','我听得见','我聽得到','聞こえるよ','잘 들려요'],
 ['Please turn on your microphone','请打开麦克风','唔該開咪','マイクを入れて','마이크를 켜 주세요'],
 ['I can’t hear you','我听不见','我聽唔到','聞こえない','안 들려요'],
 ['I don’t understand','我不明白','我唔明','分からない','모르겠어요']
]
export const clean=(x:string)=>x.toLowerCase().replace(/[’'！。，！？,.?!\s]/g,'')

const nouns=[
 ['the ticket','车票','車飛','切符','기차표'],
 ['the timetable','时刻表','時間表','時刻表','시간표'],
 ['the clock','时钟','時鐘','時計','시계'],
 ['the train','列车','火車','列車','열차'],
 ['the switch','开关','掣','スイッチ','스위치'],
 ['the key','钥匙','鎖匙','鍵','열쇠'],
 ['the map','地图','地圖','地図','지도'],
 ['the letter','信件','封信','手紙','편지'],
 ['the luggage','行李','行李','荷物','짐'],
 ['the clue','线索','線索','手がかり','단서']
]
const actions=[
 ['I found @','我找到了@','我搵到@喇','@を見つけた','@ 찾았어요'],
 ['I can see @','我看到了@','我見到@','@が見える','@ 보여요'],
 ['Where is @?','@在哪里','@喺邊度','@はどこ','@ 어디에 있어요'],
 ['Please check @','请检查@','唔該睇吓@','@を確認して','@ 확인해 주세요'],
 ['Do you have @?','你有@吗','你有冇@','@を持ってる','@ 있어요']
]
for(const action of actions)for(const noun of nouns){
 phrases.push(action.map((value,i)=>value.replace('@',noun[i])))
}
const patterns=[
 ['The code is #','密码是#','密碼係#','番号は#','번호는 #'],
 ['We have # minutes left','我们还剩#分钟','我哋仲有#分鐘','あと#分','#분 남았어요'],
 ['The train is # minutes late','列车晚点了#分钟','火車遲咗#分鐘','列車は#分遅れ','열차가 #분 늦었어요'],
 ['Meet at platform #','在#号站台集合','喺#號月台集合','#番ホームで集合','#번 승강장에서 만나요']
]
export function practiceLanguage(tag:string){
 const lower=tag.toLowerCase().replaceAll('_','-')
 return /^(yue|zh-yue|zh-hk|cantonese)/.test(lower)?'yue':lower.split('-')[0]
}
export function expression(text:string,source:string,target:string){
 const languages=['en','zh','yue','ja','ko']
 const from=languages.indexOf(practiceLanguage(source))
 const to=languages.indexOf(practiceLanguage(target))
 if(from<0||to<0||from===to)return
 const normalized=clean(text)
 for(const row of phrases){
   if(clean(row[from])===normalized&&clean(row[to])!==normalized)return row[to]
 }
 if(/\d[.,，。]\d/.test(text))return
 const number=normalized.match(/[0-9]{1,8}/)?.[0]
 if(number){
   const row=patterns.find(row=>clean(row[from].replace('#',number))===normalized)
   if(row)return row[to].replace('#',number)
 }
}
