import {LANGUAGES as languages} from '../shared/index.ts'
export {languages}
export type Language = typeof languages[number]
export type Localized = Record<Language, string>
import {message} from './east.ts'
import {yue} from './yue.ts'
export const pair = (zh: string, en: string, cantonese=yue(zh)): Localized => { const [ja,ko]=message(zh); return {zh,en,yue:cantonese,ja,ko} }

export const prompts = {
  depart: pair('从小屋出发', 'Leave home'),
  explore: pair('分头搜证，向伙伴描述发现。', 'Split up and describe what you find.'),
  chat: pair('可打字、发语音或开麦，局内不能传图。', 'Type, send voice notes or talk live. No images during a case.'),
  meet: pair('汇合后输入实际时间（24 小时制）', 'Regroup and enter the actual time on a 24-hour clock.'),
  retry: pair('核对原定时刻、晚了几分钟和变更后的时刻。', 'Check the scheduled time, how many minutes late it was and the revised time.'),
  collect: pair('带回小屋，放进相框', 'Take it home and frame it'),
  tutor: pair('只问我的猫', 'Ask my cat privately'),
  practice: pair('试着用自己的话复述公告。', 'Try retelling the notice in your own words.')
}

const catPixels = ['10001','12221','20202','22322','12221']
const humanPixels = ['01110','11112','20202','22322','03330']
export const characters = [
  {id:'fern', name:pair('小蕨','Fern'), bio:pair('爱听站台广播。','Listens for platform announcements.'), palette:['#142532','#125f64','#ffcc98','#ea756a'], pixels:humanPixels},
  {id:'dawn', name:pair('阿晓','Dawn'), bio:pair('会给纸偶缝戏服。','Sews costumes for paper dolls.'), palette:['#231c39','#ae759c','#bc8762','#78dacf'], pixels:humanPixels},
  {id:'reed', name:pair('小苇','Reed'), bio:pair('喜欢画车站地图。','Sketches station maps.'), palette:['#392947','#674872','#ffd7a6','#269287'], pixels:humanPixels},
  {id:'sky', name:pair('天青','Sky'), bio:pair('收集剧院节目单。','Collects theatre programmes.'), palette:['#241831','#de8749','#a76b56','#5ac2ee'], pixels:humanPixels}
]
export const cats = [
  {id:'bean', name:pair('豆豆','Bean'), bio:pair('喜欢和你轮流提问。','Takes turns asking questions.'), greeting:pair('喵，轮到你啦！','Mew, your turn!'), palette:['#322031','#ea9f61','#f9debf','#c65788'], pixels:catPixels},
  {id:'snow', name:pair('雪团','Snow'), bio:pair('最爱听你复述。','Loves hearing you retell a story.'), greeting:pair('我在听。','I’m listening.'), palette:['#282248','#c9d1fe','#fff9f4','#df7a90'], pixels:catPixels},
  {id:'miso', name:pair('味噌','Miso'), bio:pair('擅长拆解长句。','Loves untangling long sentences.'), greeting:pair('喵，慢慢读。','Mew, take it slowly.'), palette:['#221632','#e59738','#ffe5aa','#c45779'], pixels:catPixels},
  {id:'ink', name:pair('墨点','Ink'), bio:pair('爱从关键词找突破口。','Hunts for key words.'), greeting:pair('嘘，留意这个。','Psst, look closely.'), palette:['#bcdf5b','#343452','#605781','#fea3aa'], pixels:catPixels}
] as const
export type CatId = typeof cats[number]['id']
export function selectCat(id: string) {
  const cat = cats.find(c => c.id === id)
  if (!cat) throw new Error('Unknown cat')
  return cat
}

export const souvenirs = {
  map: {name:pair('折叠地图','Folding map'), description:pair('桥头被圈了起来。','A circle marks the bridge.')},
  postmark: {name:pair('铜邮戳','Brass postmark'), description:pair('印记中藏着一封小信。','A tiny letter hides in the seal.')},
  model: {name:pair('列车模型','Model train'), description:pair('车窗上留着猫爪印。','Paw prints dot the windows.')},
  ticket: {name:pair('旧车票','Old train ticket'), description:pair('背面印着剧院的金色面具。','A gold theatre mask glints on the back.')},
  playbill: {name:pair('手绘节目单','Illustrated playbill'), description:pair('角落画着一只谢幕的猫。','A cat takes a bow in the corner.')}
}
export type Souvenir = keyof typeof souvenirs
export const furniture = {
  chair: {name:pair('木椅','Chair','木櫈'),slots:[],permission:'home-member'},
  shelf: {name:pair('书架','Bookshelf','書架'),slots:[],permission:'home-member'},
  vase: {name:pair('花瓶','Vase','花樽'),slots:[],permission:'home-member'},
  table: {name:pair('茶几','Coffee table'), slots:[], permission:'home-member'},
  plant: {name:pair('盆栽','Potted plant'), slots:[], permission:'home-member'},
  lamp: {name:pair('落地灯','Floor lamp'), slots:[], permission:'home-member'},
  rug: {name:pair('地毯','Rug'), slots:[], permission:'home-member'},
  frame: {name:pair('沙发旁的相框','Frame beside the sofa'), slots:['ticket','playbill','map','postmark','model'], permission:'home-member'},
  sofa: {name:pair('双人沙发','Loveseat'), slots:[], permission:'home-member'}
} as const
export interface HomeSave {
  version: 1
  homeId: string
  members: string[]
  completed: (1|2|3|4)[]
  inventory: Souvenir[]
  frame: Souvenir | null
}
export function placeInFrame(save: HomeSave, actor: string, item: Souvenir): HomeSave {
  if (!save.members.includes(actor) || !save.inventory.includes(item) || !furniture.frame.slots.includes(item))
    throw new Error('Cannot place souvenir')
  return {...save, frame:item}
}
