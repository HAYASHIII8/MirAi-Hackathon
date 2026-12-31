import {pair as t, type Localized} from './catalog.ts'

export interface Puzzle {
  task:Localized
  first:Localized
  second:Localized
  code:string
}
const puzzle = (task:Localized, first:Localized, second:Localized, code:string):Puzzle =>
  ({task,first,second,code})

export const story = [
  {
    title:t('午夜列车的秘密','The Midnight Train'),
    gift:t('旧车票','Old train ticket'),
    puzzles:[
      puzzle(t('找到行李标签号。','Find the luggage tag number.'),
        t('箱底有半个月亮，尖角朝上。','A crescent points up on the suitcase.'),
        t('月牙朝上是 37，朝下是 73。','Upward crescent: 37. Downward crescent: 73.'),'37'),
      puzzle(t('按亮灯顺序输入两个开关的编号。','Enter the two switch numbers in the order they light up.','跟著燈嘅先後次序輸入兩個掣嘅號碼。'),
        t('先羽毛，后铃铛。','Feather first, then bell.'),
        t('铃铛标着 6，羽毛标着 1。','Bell is marked 6 and feather 1.'),'16'),
      puzzle(t('候车厅行李箱的四位锁需要实际发车时间。','Enter the actual departure time on the four-digit suitcase lock in the waiting hall.'),
        t('末班车原定于 21:40 发车。','The last train was due to leave at 21:40.'),
        t('末班车比原定时间晚了 25 分钟。','The last train was delayed by 25 minutes.'),'2205')
    ]
  },
  {
    title:t('不存在的站台','The Missing Platform'),
    gift:t('折叠地图','Folding map'),
    puzzles:[
      puzzle(t('在旧票背面找到入口编号。','Find the entrance number on the old ticket.'),
        t('入口在钟楼正北面。','The entrance lies due north of the clock tower.'),
        t('钟楼北边是 42 号门，南边是 24 号门。','Gate 42 is north of the tower and gate 24 is south.'),'42'),
      puzzle(t('引导伙伴走到桥头，报出格号。','Guide your partner to the bridge and give its grid number.'),
        t('我在 32 格。向东一格，再向南一格。','I am on square 32. Go east one square and south one.'),
        t('地图向东加 1，向南加 10。','On the map add 1 going east and 10 going south.'),'43'),
      puzzle(t('输入隐藏站台编号。','Enter the hidden platform number.'),
        t('从桥头向西两格，找蓝灯。','Walk two squares west of the bridge to a blue light.'),
        t('桥西一格是 31 号站台，两格是 13 号。','One square west of the bridge is platform 31, two squares west is 13.'),'13')
    ]
  },
  {
    title:t('未寄达的信','An Undelivered Letter','未送到嘅信'),
    gift:t('铜邮戳','Brass postmark'),
    puzzles:[
      puzzle(t('输入信件寄出年份。','Enter the year the letter was sent.'),
        t('邮差说：“这封信整整走了十年。”','The courier says, “It travelled for exactly ten years.”'),
        t('收件簿记着抵达年份为 2026。','The register gives the arrival year as 2026.'),'2016'),
      puzzle(t('核实日期写法，输入两位月份。','Clarify the date format and enter the two-digit month.'),
        t('邮戳写着 03/08。别猜，问问寄件人。','The stamp reads 03/08. Ask the sender before guessing.'),
        t('寄件人说：“我把日写在月前面。”','The sender says, “I wrote the day before the month.”'),'08'),
      puzzle(t('按先后输入两位证人编号。','Enter both witness numbers in chronological order.'),
        t('先听见汽笛，才看到信落地。','The whistle sounded before the letter fell.'),
        t('目击信落地的是 4 号，听到汽笛的是 9 号。','Witness 4 saw the letter fall. Witness 9 heard the whistle.'),'94')
    ]
  },
  {
    title:t('最后一班列车','The Last Train'),
    gift:t('列车模型','Model train'),
    puzzles:[
      puzzle(t('找出满足约定的车次。','Find the train that meets the promise.'),
        t('能停靠花园的是 56 次和 65 次，猫必须同行。','Trains 56 and 65 stop at the garden. The cat must come too.'),
        t('允许带猫的是 56 次和 58 次。','Trains 56 and 58 allow cats.'),'56'),
      puzzle(t('约好见面时间，输入两位钟点。','Agree on a meeting time. Enter the hour as two digits.','約好見面時間，輸入兩位鐘數。'),
        t('我只能在 16 点或 18 点到。','I can only make 16:00 or 18:00.'),
        t('我能在 17 点或 18 点到。','I can make 17:00 or 18:00.'),'18'),
      puzzle(t('汇合，找出能同时满足两份心愿的路线。','Regroup and choose the route that fulfils both wishes.'),
        t('能送到信件的是 11 号和 12 号线。','Routes 11 and 12 can deliver the letter.'),
        t('能让猫回家的是 12 号和 21 号线。','Routes 12 and 21 can take the cat home.'),'12')
    ]
  }
] as const

export const future = {
  settings:['graduation','time-capsule','time-mail','gallery','island','ruins'],
  genres:['travel','restaurant','survival','role-play','cultural-dialogue','co-creation','life-swap'],
  reserved:['world-map','culture-passport']
}
