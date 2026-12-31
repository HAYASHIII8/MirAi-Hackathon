import {chapters,testimony,clock} from '../content/chapters.ts'
import type {Run} from './model.ts'
import type {Language} from '../shared/index.ts'

// A note belongs to a traveller, independently of the country/language room.
// Zero is the clock. Positive serials distinguish the additive changes.
// The original two-person variant has an unnumbered delay (serial -1).
export type Slip={serial:number;minutes:number}
const schedule=(run:Run)=>{
 const chapter=run.chapter===1?1:2
 const start=run.dynamic?.evidence[0].minutes??chapters[chapter].start
 const delay=run.dynamic?run.dynamic.answerMinutes-start:chapters[chapter].delay
 return {chapter,start,delay,total:start+delay} as const
}

// Reproduce the original draw for in-flight saves without a personal map.
function original(run:Run):Record<string,Slip>{
 const n=run.team.length
 if(n<2)return {}
 const {start,delay}=schedule(run)
 const draw=run.allocation??0,band=Math.floor(delay/5)
 const parts=n===2?[]:n===3?[1+draw%Math.floor((delay-1)/2)]
   :[1+draw%band,band+1+Math.floor(draw/256)%band]
 parts.push(delay-parts.reduce((a,b)=>a+b,0))
 return Object.fromEntries(run.team.map((id,i)=>[id,{serial:i&&n===2?-1:i,minutes:i?parts[i-1]:start}]))
}

export function slip(run:Run,id:string,lang:Language){
 const record=(run.slips??original(run))[id]
 if(!record)return
 const {chapter,start}=schedule(run)
 const {serial,minutes}=record
 if(serial===0&&minutes!==start){
  const time=clock(minutes)
  return {
   text:{ja:'改訂時刻 '+time+' を起点に、現在の変更票だけを足そう。',ko:'수정된 '+time+'부터 현재 변경표만 더하세요.',zh:'请从更新后的 '+time+' 起算，只加当前的变更单。',en:'Start at the revised time of '+time+'. Add only current changes.',yue:'由更新咗嘅 '+time+' 開始計，淨係加而家嘅變更單。'}[lang],
   label:{ja:'改訂時刻表',ko:'수정 시간표',zh:'更新时刻表',en:'Revised timetable',yue:'更新時間表'}[lang]
  }
 }
 return {
  text:testimony(chapter,serial,minutes,serial===-1?2:3)[lang],
  label:(serial===0?chapters[chapter].item:chapters[chapter].notice)[lang]
 }
}

// Each call detaches one seat or boards one volunteer. Change the fewest
// surviving slips possible, preferring to preserve votes and inspections.
export function redistribute(run:Run,ids:string[]){
 const old=run.slips??original(run)
 const kept=ids.filter(id=>old[id])
 const next:Record<string,Slip>=Object.fromEntries(kept.map(id=>[id,old[id]]))
 if(ids.length<2)return next
 const {total}=schedule(run)
 const cost=(id:string)=>Number(run.ready.includes(id))*2+Number(!!run.inspected[id]?.length)
 const delays=kept.filter(id=>old[id].serial!==0).sort((a,b)=>cost(a)-cost(b))
 const clock=kept.find(id=>old[id].serial===0)
 const joining=ids.find(id=>!old[id])
 const residual=total-kept.reduce((sum,id)=>sum+old[id].minutes,0)
 const serial=4+2*(run.revision??0)
 if(kept.length===0){
  // Old one-person snapshots without a reliable assignment.
  return original({...run,team:ids})
 }else if(!clock){
  // Fold the missing clock into one existing change. Never hand that
  // traveller the departed player's original statement.
  const id=joining??delays[0]
  next[id]={serial:0,minutes:residual+(old[id]?.minutes??0)}
 }else if(!joining){
  const id=delays[0]
  next[id]={serial,minutes:old[id].minutes+residual}
 }else if(kept.length===1){
  next[joining]={serial,minutes:total-old[clock].minutes}
 }else{
  // Split one positive change, or move the clock back if all are one minute.
  const id=delays.find(id=>old[id].minutes>1)??clock
  const part=id===clock?1:Math.floor(old[id].minutes/2)
  next[id]={serial:id===clock?0:serial,minutes:old[id].minutes-part}
  next[joining]={serial:serial+1,minutes:part}
 }
 return next
}
