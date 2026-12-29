import {story} from './story.ts'
import {generateCase, type Participant} from './dynamic.ts'
import {pair} from './catalog.ts'
import type {Scene} from '../shared/index.ts'

export interface Checkpoint {
  version:1
  home:string
  team:Participant[]
  step:number
  activated:string[]
  ending?:'garden'|'station'
}
const stages = story.flatMap((chapter,index)=>chapter.puzzles.map(puzzle=>({chapter,index,puzzle})))
const symbols = [pair('铃','Bell'),pair('叶','Leaf'),pair('羽','Feather'),pair('星','Star')]

// Trusted server save only. Client requests are scoped to the authenticated actor.
// Steps and switches are bound to the current puzzle to reject delayed packets.
export function openStory(home:string, team:Participant[], saved?:Checkpoint) {
  const {input,evidence} = generateCase({chapter:1,players:team})
  const state:Checkpoint = saved ? structuredClone(saved) :
    {version:1,home,team:input.players,step:0,activated:[]}
  const ids = input.players.map(p=>p.id)
  if (!home || state.version!==1 || state.home!==home ||
      state.team.length!==team.length || state.team.some((p,i)=>{
        const expected = team[i]!
        return p.id!==expected.id || p.country!==expected.country || p.target!==expected.target
      }) || !Number.isInteger(state.step) || state.step<0 || state.step>stages.length ||
      state.activated.some(id=>!ids.includes(id)) || new Set(state.activated).size!==state.activated.length ||
      (state.step===stages.length ? state.activated.length!==0 || !['garden','station'].includes(state.ending??'') : state.ending!==undefined))
    throw new Error('Invalid checkpoint')
  function member(actor:string) {
    const player = input.players.find(p=>p.id===actor)
    if (!player) throw new Error('Not a member')
    return player
  }
  function switchIndex(actor:string) {
    return (ids.indexOf(actor)+state.step)%symbols.length
  }
  function view(actor:string) {
    const {target:lang} = member(actor)
    const stage = stages[state.step]
    const gifts = story.filter((_,i)=>state.step>=(i+1)*3).map(c=>c.gift[lang])
    const status = {step:state.step,gifts,activated:state.activated.includes(actor),ready:state.activated.length===ids.length}
    if (!stage) return {...status,scene:null,buttons:[] as string[],chapter:story.length,ending:state.ending==='garden'
      ? pair('猫在花园收到回信。','The cat receives a reply in the garden.')[lang]
      : pair('猫在车站等到回信。','A reply reaches the cat at the station.')[lang]}
    const roomIndex = evidence.findIndex(e=>e.members.includes(actor))
    const {puzzle,chapter} = stage
    const clue = [puzzle.first,puzzle.second,
      pair('档案室有一道独立保险，核对自己的灯号后解除。','Release the archive latch by matching your lamp.'),
      pair('值班室有一道独立保险，核对自己的灯号后解除。','Release the office latch by matching your lamp.')][roomIndex]!
    const scene:Scene = {title:chapter.title[lang],task:puzzle.task[lang],items:[
      {id:'note',label:pair('调查记录','Field note')[lang],text:clue[lang],x:34,y:42},
      {id:'switch',label:pair('按下同图案开关','Press the matching switch')[lang],
        text:symbols[switchIndex(actor)]![lang],x:68,y:55}
    ]}
    return {...status,scene,buttons:symbols.map(s=>s[lang]),chapter:stage.index+1,ending:undefined}
  }
  return {
    view,
    save:():Checkpoint=>structuredClone(state),
    activate(actor:string,step:number,button:number) {
      member(actor)
      if (!stages[step] || state.step!==step || button!==switchIndex(actor)) return false
      if (!state.activated.includes(actor)) state.activated.push(actor)
      return true
    },
    solve(actor:string,step:number,answer:string,ending?:Checkpoint['ending']) {
      member(actor)
      const stage = stages[step]
      if (!stage || state.step!==step || state.activated.length!==ids.length) return false
      if (answer!==stage.puzzle.code && !(step===2 && answer==='22:05')) return false
      if (step===stages.length-1) {
        if (ending!=='garden' && ending!=='station') return false
        state.ending=ending
      }
      state.step++
      state.activated=[]
      return true
    }
  }
}
