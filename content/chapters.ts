import {pair} from './catalog.ts'

export const chapters = {
  1: {
    title:pair('午夜列车','Midnight Train'),
    scene:pair('候车厅','Waiting hall'),
    task:pair('行李箱的四位密码锁上刻着「末班车实际几点发车？」','The four-digit suitcase lock reads “When did the last train actually leave?”'),
    dialogue:pair('站长说：“每处变更都要算一次。”','The stationmaster says, “Count each change once.”'),
    rooms:[pair('控制室','Control room'),pair('站台','Platform'),pair('档案室','Archive'),pair('值班室','Duty office')],
    item:pair('泛黄的列车时刻表','Yellowed train timetable'),
    notice:pair('调度记录','Dispatch log'),
    witness:pair('列车员','Conductor'),
    start:1300, delay:25, reward:'ticket'
  },
  2: {
    title:pair('剧院的第二声铃','The Second Bell'),
    scene:pair('剧院门厅','Theatre foyer'),
    task:pair('旧车票背面的面具亮了。输入实际开演时间，打开道具箱。','The mask on the old ticket glows. Enter the actual curtain time to unlock the prop chest.'),
    dialogue:pair('引座员说：“把每张通知的延时加起来，别重复。”','The usher says, “Add each listed delay just once.”'),
    rooms:[pair('票房','Box office'),pair('后台','Backstage'),pair('灯光间','Lighting booth'),pair('乐池','Orchestra pit')],
    item:pair('首演邀请函','Opening night invitation'),
    notice:pair('临时变更单','Change notice'),
    witness:pair('舞台监督','Stage manager'),
    start:1150, delay:15, reward:'playbill'
  }
} as const
export type Chapter = keyof typeof chapters

export function clock(minutes: number) {
  return [Math.floor(minutes / 60), minutes % 60].map(n=>String(n).padStart(2,'0')).join(':')
}
export function testimony(chapter:Chapter, index:number, minutes:number, count:number) {
  if (index === 0) {
    const time = clock(minutes)
    return chapter === 1
      ? pair('末班车原定于 ' + time + ' 发车。','The last train was due to leave at ' + time + '.')
      : pair('演出原定于 ' + time + ' 开始。','The show was due to begin at ' + time + '.')
  }
  const event = chapter === 1 ? pair('末班车','The last train') : pair('演出','The show')
  return count === 2
    ? pair(event.zh + '比原定时间晚了 ' + minutes + ' 分钟。', event.en + ' was delayed by ' + minutes + ' minutes.')
    : pair('变更单 ' + index + '：' + event.zh + '额外推迟 ' + minutes + ' 分钟。','Change ' + index + ': ' + event.en + ' was delayed by an additional ' + minutes + ' minutes.')
}
