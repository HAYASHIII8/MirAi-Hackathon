import {drawRelay,seal} from './relay.ts'
import {message} from '../content/east.ts'
import {story} from '../content/story.ts'
import {randomInt} from 'node:crypto'
import type {Language} from '../shared/index.ts'
import type {Run} from './model.ts'
import {check} from './guard.ts'

// Each row has four authored facts. Group semantic units before localizing.
// Letters never encode a numeric answer or depend on digit widths in a translation.
const rows=[
 ['箱底末位是七，箱盖是二|The base ends in seven, the lid in two|箱底尾數七，箱蓋尾數二','月牙朝上用左栏，朝下用右栏|Up uses the left column, down the right|向上睇左欄，向下睇右欄','用箱底的月牙，尖角朝上|Use the crescent on the base. Its tips point up|睇箱底嘅月牙，尖位向上','首位从左到右是三、八|The first digits are three and eight, left to right|頭位由左到右係三同八'],
 ['羽毛先亮|The feather lights first|羽毛先著','铃在最后亮|The bell lights last|個鐘最後先著','铃是六，鼓是九|Bell is six, drum is nine|鐘係六，鼓係九','羽毛是一，树叶是八|Feather is one, leaf is eight|羽毛係一，樹葉係八'],
 ['我只看清原定时刻的小时栏，写着晚上九点。分钟数请向同伴确认|Only the hour field is legible on the timetable (nine p.m.). Ask a teammate for the minutes|原定時間我淨係睇到個鐘數係夜晚九點，幾多分要問隊友','钟面分针指向八|The minute hand points to eight|分針指住八','错过原定时间，往后推|The train ran late. Add the delay|班車遲咗，要加時間','延误共二十五分钟|The change was twenty-five minutes|改動咗廿五分鐘'],
 ['入口在钟楼北面|The gate is north of the clock tower|入口喺鐘樓北面','北门首位是四，西门是九|North starts with four, west with nine|北門頭位係四，西門係九','请走挂红灯的门|Use the gate with a red lamp|行掛紅燈嗰道門','红灯末位是二，蓝灯是五|Red ends in two, blue in five|紅燈尾數係二，藍燈係五'],
 ['从三十二格出发|Start on square thirty-two|由三十二格出發','先向东一格，南路在起点封闭|Move east one square. South is blocked at the start|先向東一格，起點向南封咗路','再向南一格|Then move one square south|再向南一格','东加一，南加十|East adds one, south adds ten|向東加一，向南加十'],
 ['从桥头往西走|Walk west from the bridge|由橋頭向西行','第二盏灯下是站台|The platform is under the second lamp|月台喺第二盞燈下面','西灯首位是一，东灯是四|West starts with one, east with four|西燈頭位係一，東燈係四','第一盏末位五，第二盏末位三|First lamp ends in five, second in three|第一盞尾數五，第二盞尾數三'],
 ['这封信装在蓝色邮袋里|The letter was in the blue mailbag|封信裝喺藍色郵袋入面','从寄出到送达，蓝袋用了十年，红袋用了六年|The blue bag took ten years to arrive, the red one six|由寄出到送到，藍袋用咗十年，紅袋用咗六年','收到信那年，灯塔重新亮了|The letter arrived the year the lighthouse came back on|收到信嗰年，燈塔又着返喇','灯塔在二〇二四年熄灯，二〇二六年重新点亮|The lighthouse went dark in twenty twenty-four and lit up again in twenty twenty-six|燈塔喺二零二四年熄燈，二零二六年再亮燈'],
 ['圆戳是寄件日期|The round stamp shows the posting date|圓印係寄件日期','圆戳右边比左边多五，方戳右边比左边多二|Right minus left is five on the round stamp, two on the square one|圓印右邊比左邊多五，方印右邊比左邊多二','两枚戳左边都是三|Both stamps have three on the left|兩個印左邊都係三','写法是日／月，月份写两位|Day before month. Use two digits|先寫日再寫月，月份寫兩位'],
 ['先听到汽笛|The whistle came first|先聽到汽笛','最后是信落地|The letter fell last|最後封信跌落地','九号听见汽笛，六号听见敲门|Nine heard a whistle, six a knock|九號聽到汽笛，六號聽到敲門','四号看见信落地，三号看见猫跳下车|Four saw the letter fall, three saw the cat jump off|四號見到封信跌落地，三號見到隻貓跳落車'],
 ['目的地是花园|The destination is the garden|要去花園','猫也得上车|The cat must come too|隻貓都要上車','花园线首位五，港口线首位三|Garden starts with five, harbour with three|花園線頭位五，碼頭線頭位三','能带猫的车次末位六，其他是二|Pet trains end in six, others in two|帶得貓尾數六，其他係二'],
 ['我今天最早下午四点到站|The earliest I can reach the station is four this afternoon|我今日最快下晝四點到站','我今晚七点上车，得在那之前见|I board at seven tonight. We need to meet before then|我今晚七點上車，要喺之前見面','车站茶室只在偶数整点开席|The station tea room only seats guests at the start of even-numbered hours|車站茶室淨係喺雙數鐘點嘅零分開席','下午四点的茶席已满。请用二十四小时制|Four in the afternoon is fully booked. Use the twenty-four-hour clock|下晝四點嗰場滿咗。請用廿四小時制'],
 ['想把回信送到花园|Take the reply to the garden|想將回信送去花園','想带猫回家|Bring the cat home|想帶隻貓返屋企','花园路线首位一，车站首位三|Garden routes start with one, station with three|花園線頭位一，車站頭位三','带猫回家的路线末位二，其他末位四|Routes home with cats end in two, others in four|帶貓返屋企嘅線尾數二，其他尾數四']
]
// Keep in-flight pre-upgrade hands intact, including private picks and votes.
// The next deal (including a fresh split after retreat) uses the new facts.
const previous:Partial<Record<number,string[]>>={
  6:['信在路上过了八个冬天|The letter travelled through eight winters|封信喺路上過咗八個冬天','另在邮局停留两整年|Add two full years at the post office|另外喺郵局停咗兩年','收件年份开头是二〇|Arrival year begins with two zero|收信嗰年開頭係二零','收件年份的末两位是二十六|Arrival year ends in twenty-six|收信年份尾兩位係二十六'],
  10:['我最早傍晚五点半到|The earliest I can arrive is half past five in the evening|我最快傍晚五點半到','我晚上七点半离开|I leave at half past seven in the evening|我夜晚七點半走','会面只能从每个小时的零分开始|We can only start on the hour, when the minutes read zero|淨係可以喺每個鐘嘅零分開始見面','会面要一小时，用二十四小时制报时|We need a full hour. Use the 24-hour clock|要留一個鐘，用廿四小時制報時']
}
const sets=[
 ['☾ 月牙|Crescent|月牙','✿ 花|Flower|花','▲ 山|Hill|山','★ 星|Star|星','◆ 菱形|Diamond|菱形','● 圆点|Dot|圓點'],
 ['↑ 北|North|北','→ 东|East|東','↓ 南|South|南','← 西|West|西','↗ 东北|North-east|東北','↙ 西南|South-west|西南'],
 ['① 白|White|白','② 蓝|Blue|藍','③ 红|Red|紅','④ 绿|Green|綠','⑤ 金|Gold|金','⑥ 紫|Violet|紫']
]
const tags=['行李扣|Bag clasp|行李扣','开关颜色|Switch colour|掣嘅顏色','列车方向|Train direction|列車方向',
 '入口标志|Gate sign|入口標記','桥头路标|Bridge sign|橋頭方向','站台灯色|Lamp colour|月台燈色',
 '信封封印|Envelope seal|信封封印','邮戳颜色|Postmark colour|郵戳顏色','风向|Wind direction|風向',
 '车身颜色|Train colour|車身顏色','约会地标|Meeting sign|約會記號','出口方向|Exit direction|出口方向']
const kinds=[0,2,1,0,1,2,0,2,1,2,0,1]
const local=(text:string,lang:Language)=>lang==='ja'||lang==='ko'?message(text.split('|')[0])[lang==='ja'?0:1]:text.split('|')[lang==='en'?1:lang==='yue'?2:0]
export function drawMarks(team:string[],current?:Run){
  const keep=team.map(id=>current?.signals?.[current.team.indexOf(id)])
  const free=[0,1,2,3,4,5].filter(i=>!keep.includes(i))
  return keep.map(mark=>mark??free.splice(randomInt(free.length),1)[0])
}
export function deal(r:Run){
  r.clueEdition=2
  r.signals=drawMarks(r.team)
  r.relay=drawRelay(r.team.length)
  delete r.picks
  delete r.failed
  delete r.seals
}
export function witness(r:Run,id:string,lang:Language){
  const i=r.team.indexOf(id),n=r.team.length,step=r.story!.step
  const source=(i+n-1)%n, recipient=(i+1)%n
  const group=n===4?[i]:n===3?(i===2?[2,3]:[i]):[i,i+2]
  const row=r.clueEdition===2?rows[step]:previous[step]??rows[step]
  const facts=group.map(j=>local(row[j],lang))
  const kind=kinds[step]
  const choices=sets[kind].map(s=>s[0]+' '+local(s.slice(2),lang))
  const signal=r.signals![i]
  check(n>=2&&i>=0&&facts.every(Boolean)&&choices[signal],'INVALID_WITNESS')
  return {note:facts.join(' · '),choices,signal:choices[signal],label:local(tags[step],lang),
    from:r.team[source],to:r.team[recipient],expected:r.signals![source]}
}
export function submitSwitch(r:Run,id:string,button:number,stamp?:number,batch?:string){
  check(r.team.length>=2,'NEED_PLAYERS')
  check(!r.story!.activated.includes(id)&&r.inspected[id]?.includes('note')&&r.inspected[id]?.includes('switch'),'INSPECT_FIRST')
  check(r.team.includes(id)&&r.picks?.[id]===undefined,'STALE_STEP')
  seal(r.relay,id,stamp,batch,'STALE_STEP')
  const choices=r.picks??={}
  choices[id]=button
  const pending=r.team.filter(q=>!r.story!.activated.includes(q))
  if(!pending.every(q=>choices[q]!==undefined))return
  const {outgoing,sealed,round}=r.relay!
  const passed=pending.every(q=>{
    const item=witness(r,q,'en')
    return choices[q]===item.expected&&sealed[q]===outgoing[r.team.indexOf(item.from)]
  })
  r.failed=!passed
  if(passed)r.story!.activated.push(...pending)
  else{
    // Signals belong to holders, but it is their next neighbour who solves.
    // Retain completed edges even when an activated holder still needs to speak.
    const old=r.signals!
    const keep=old.map((m,i)=>pending.includes(r.team[(i+1)%r.team.length])?undefined:m)
    const free=[0,1,2,3,4,5].filter(m=>!keep.includes(m))
    r.signals=keep.map((m,i)=>{
      if(m!==undefined)return m
      const options=free.filter(v=>v!==old[i])
      const next=options[randomInt(options.length)]
      free.splice(free.indexOf(next),1)
      return next
    })
    r.relay=drawRelay(r.team.length,round+1)
    r.revision=(r.revision??0)+1
  }
  delete r.picks
}

// A private seal stores no plaintext attempt. No partial verdict is published.
export function sign(r:Run,id:string,answer:string,ending?:string){
  const step=r.story!.step
  check(step!==11||ending,'ENDING_REQUIRED')
  const puzzle=story[Math.floor(step/3)].puzzles[step%3]
  check(step!==7||answer.length===2,'WRONG_ANSWER')
  const seals=r.seals??={}
  seals[id]={ok:puzzle.code===answer||step===2&&answer==='22:05',ending:step===11?ending:undefined}
  if(!r.team.every(q=>seals[q]))return false
  r.failed=!r.team.every(q=>seals[q].ok&&seals[q].ending===seals[id].ending)
  delete r.seals
  return !r.failed
}
