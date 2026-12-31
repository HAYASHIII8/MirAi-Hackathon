import {drawRelay,viewRelay} from './relay.ts'
import {deal,drawMarks,sign,submitSwitch,witness} from './witness.ts'
import {personal} from './records.ts'
import {redistribute} from './timetable.ts'
import {pair} from '../content/catalog.ts'
import { randomInt } from 'node:crypto';
import { openStory } from '../content/campaign.ts';
import { story } from '../content/story.ts';
import { getScene, getReward, checkAnswer } from '../content/index.ts';
import { generateCase, getLocalizedCase, validateAnswer } from '../content/dynamic.ts';
import { openCase } from '../content/session.ts';
import { getNextGuide } from '../ai/index.ts';
import type { Ending, Language, Mode, Scene, StoryProgress } from '../shared/index.ts';
import { partition, type Home, type Member, type Run } from './model.ts';
import { check } from './guard.ts';

const prizes = ['ticket','map','postmark','model'];
export function reward(id:string,lang:Language) {
  if (id === 'playbill') return getReward(2,lang);
  return {id,name:story[prizes.indexOf(id)].gift[lang]};
}

// The two timed modes each issue exactly one personal room item.
// Story requires both observations AND the server's cooperative verdict.
export function hasClues(run:Run,id:string){
  const seen=run.inspected[id]??[]
  return run.story?seen.includes('note')&&seen.includes('switch')
    :!!run.rooms[id]&&seen.includes(run.rooms[id])
}

function collected(run:Run,id:string){
  return hasClues(run,id)&&(!run.story||run.story.activated.includes(id))
}

export function canRegroup(run:Run){
  return run.phase==='split'&&run.team.length>=2&&run.team.every(id=>collected(run,id))
}

// A normal reunion clears inspected. Only a missing story activation is
// positive evidence of an unfinished old reunion. Keep valid peers' seals.
export function recoverVotes(run:Run){
  const story=run.story
  if(run.phase==='reunion'&&story&&run.team.some(id=>!story.activated.includes(id))){
    run.phase='split'
    run.revision=(run.revision??0)+1
    run.ready=[]
    run.inspected={}
    for(const id of run.team){
      if(story.activated.includes(id)){
        run.inspected[id]=['note','switch']
        run.ready.push(id)
      }else delete run.seals?.[id]
    }
    delete run.picks
    run.relay=drawRelay(run.team.length,(run.relay?.round??0)+1)
  }
  if(run.phase!=='split')return
  // Roster changes may legitimately preserve unaffected seats' votes.
  run.ready=canRegroup(run)||run.change||story
    ?[...new Set(run.ready.filter(id=>run.team.includes(id)&&collected(run,id)))]
    :[]
}

export function phase(run: Run, next: Run['phase']) {
  if(next==='split'||next==='home'||next==='solved')delete run.change
  if(next==='split'&&run.story)deal(run)
  if(next!=='reunion')delete run.seals
  run.failed=false
  run.phase = next;
  run.ready = [];
  run.inspected = {};
}

export function start(h:Home, team:Member[], mode:Mode, selected?:{chapter:number;step?:number;practice:boolean}) {
  check(team.length >= 2, 'NEED_PLAYERS');
  const ids = team.map(m=>m.id);
  const current=ids.map(id=>h.current[id]).filter(key=>h.runs[key]?.mode===mode&&!h.runs[key].practice)
  const key = [...current,...Object.keys(h.runs)].find(k=>!h.runs[k].practice&&h.runs[k].mode===mode&&
    h.runs[k].team.length===ids.length&&ids.every(id=>h.runs[k].team.includes(id)))
    ?? mode+':'+ids.join(',')+':'+randomInt(1000000000);
  // Waiting newcomers can depart with the original squad at the next
  // chapter boundary without overwriting the smaller team's checkpoint.
  const previous = h.runs[key]??current.map(k=>h.runs[k]).find(r=>r.phase==='home'&&
    (r.chapter>1||r.story?.step)&&r.story?.step!==12&&r.team.every(id=>ids.includes(id)));
  if (previous && previous.phase !== 'home') return key;
  const players = team.map(({id,profile:{country,target}})=>({id,country,target}));
  const run: Run = {
    team:ids, allocation:randomInt(65536), mode, chapter:previous?.chapter ?? 1, phase:'station', ready:[],
    inspected:{}, rooms:partition(team), hints:{}, review:previous?.review ?? {}, reviewLang:previous?.reviewLang??{}
  };
  if (mode === 'story') {
    check(previous?.story?.step !== 12,'STORY_COMPLETE');
    run.story = openStory(h.code,players,previous?.story?{...previous.story,team:players}:undefined).save();
  }
  if(selected){
    run.chapter=selected.chapter
    if(run.story)run.story.step=selected.step!
    if(selected.practice)run.practice=true
  }
  if(run.story)deal(run)
  if (mode === 'dynamic') {
    run.dynamic = openCase({chapter:run.chapter === 1 ? 1 : 2,players,seed:randomInt(72)}).snapshot();
  }
  // Validate every assigned room before committing a single player's transition.
  for (const p of team) {
    check(run.rooms[p.id],'INCOMPATIBLE_TEAM');
    projection({...run,phase:'split'},p);
    projection(run,p);
  }
  h.runs[key] = run;
  return key;
}

export function activate(run:Run,id:string,step:number,button:number,stamp?:number,batch?:string) {
  check(run.phase === 'split' && run.story,'WRONG_PHASE');
  check(run.story.step === step,'STALE_STEP');
  submitSwitch(run,id,button,stamp,batch)
}

export function solve(h:Home, run:Run, p:Member, answer:string, ending:Ending|undefined, team:Member[]) {
  check(run.phase === 'reunion','WRONG_PHASE');
  if (run.story) {
    check(run.team.includes(p.id)&&run.team.length>=2,'NEED_PLAYERS')
    if(!sign(run,p.id,answer,ending))return
    const game = openStory(h.code,run.story.team,run.story);
    check(game.solve(p.id,run.story.step,answer,ending),'WRONG_ANSWER');
    run.story = game.save();
    run.revision=(run.revision??0)+1
    if(run.practice)return phase(run,'solved')
    if (run.story.step % 3 !== 0) return phase(run,'split');
  } else {
    check(run.dynamic ? validateAnswer(run.dynamic,answer) : checkAnswer(run.chapter,answer),'WRONG_ANSWER');
  }
  const gift = run.story ? prizes[run.chapter-1] : getReward(run.chapter).id;
  if (!h.gifts.includes(gift)) {
    h.gifts.push(gift);
    (h.memories ??= {})[gift] = {at:Date.now(),team:team.map(m=>({id:m.id,name:m.profile.name})),ending:run.story?.ending};
  }
  for (const m of team) {
    const step = run.story ? run.hintSteps?.[m.id] ?? run.story.step-1 : undefined;
    const byLanguage=run.reviewLang??={}
    byLanguage[m.id]=m.profile.target
    run.review[m.id] = getNextGuide(m.profile.target,run.hints[m.id] ?? 0,step);
  }
  phase(run,'solved');
}

// Keep the seed, solved steps and surviving votes. A solo checkpoint stays
// readable with its original content roster until a partner boards.
export function reseat(run:Run,team:Member[],change:Run['change']='left'){
  const voting=run.phase==='split'||run.phase==='reunion'
  const signature=(p:Member)=>{
    if(!run.team.includes(p.id)||!voting)return ''
    if(run.story&&run.team.length<2)return ''
    const card=projection({...run,phase:'split'},p)
    return JSON.stringify([card.scene?.items.map(it=>it.text),card.story?.from,card.story?.to,
      run.story&&run.team.indexOf(p.id)])
  }
  const before=team.map(signature)
  if(run.story){
    run.signals=drawMarks(team.map(p=>p.id),run)
    run.relay=drawRelay(team.length,(run.relay?.round??0)+1)
    delete run.picks
  }
  for(const id of run.team)if(!team.some(p=>p.id===id)){
    delete run.picks?.[id]
    delete run.seals?.[id]
  }
  if(run.phase==='reunion'){
    run.ready=[...run.team]
    run.phase='split'
    for(const {id} of team)if(run.team.includes(id))run.inspected[id]=run.story?['note','switch']:[run.rooms[id]]
  }
  run.failed=false
  run.change=change
  if(!run.story&&voting)run.slips=redistribute(run,team.map(p=>p.id))
  run.revision=(run.revision??0)+1
  run.team=team.map(m=>m.id)
  run.ready=[...new Set(run.ready.filter(id=>run.team.includes(id)))]
  if(team.length<2){
    // No complete team remains to validate a vote. Keep the personal slip,
    // but ask both partners to inspect again when someone boards.
    run.ready=[]
    run.inspected={}
    if(run.story){
      run.story.activated=[]
      delete run.picks
      delete run.seals
    }
    return
  }
  run.rooms=partition(team)
  const players=team.map(({id,profile:{country,target}})=>({id,country,target}))
  if(run.dynamic){
    // A roster change must never carry a previous group's private theme.
    const {chapter,seed}=run.dynamic.input
    run.dynamic=generateCase({chapter,seed,players})
  }
  if(run.story){
    run.story.team=players
    run.story.activated=run.story.activated.filter(id=>run.team.includes(id))
  }
  if(run.phase==='split'){
    for(const [i,p] of team.entries()){
      if(before[i]===signature(p)){
        if(!run.story&&run.inspected[p.id]?.length)run.inspected[p.id]=[run.rooms[p.id]]
        continue
      }
      delete run.seals?.[p.id]
      delete run.inspected[p.id]
      delete run.picks?.[p.id]
      if(run.story)run.story.activated=run.story.activated.filter(id=>id!==p.id)
      run.ready=run.ready.filter(id=>id!==p.id)
    }
    if(canRegroup(run)&&run.team.every(id=>run.ready.includes(id)))phase(run,'reunion')
  }
}

function localized(scene:Scene,target:Language) {
  const strings = [scene.title,scene.task,...scene.items.flatMap(item=>[item.label,item.text])];
  check(strings.every(s=>s && (target==='ja'?/[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}]/u.test(s):target==='ko'?/\p{Script=Hangul}/u.test(s):target !== 'en' ? /\p{Script=Han}/u.test(s)
    : /[a-z]/i.test(s) && !/\p{Script=Han}/u.test(s))), 'TRANSLATION_MISSING');
  return scene;
}

// Common areas get only the shared task, never the private items of the next step.
export function projection(run:Run|undefined,p:Member):{scene:Scene|null;story?:StoryProgress} {
  if (!run) return {scene:null};
  const {target} = p.profile;
  const split = run.phase === 'split';
  if (!run.story) {
    if (run.phase === 'home') return {scene:null};
    const scene = split && run.dynamic ? getLocalizedCase(run.dynamic,p.id)
      : getScene(run.chapter,run.phase,split ? run.rooms[p.id] : null,target);
    return {scene:localized(split?personal(run,p,scene):scene,target)};
  }
  const saved = run.story;
  const view = openStory(saved.home,saved.team,saved).view(p.id);
  const record=split&&run.team.length>=2?witness(run,p.id,target):undefined
  const progress: StoryProgress = {
    relayOnly:record&&view.activated&&!saved.activated.includes(record.to)||undefined,
    ribbon:record?viewRelay(run.relay,run.team.indexOf(p.id),p.id):undefined,
    from:record?.from,to:record?.to,myButton:record?run.picks?.[p.id]:undefined,submitted:run.picks?.[p.id]!==undefined,retry:run.failed,
    missing:run.phase==='reunion'?run.team.filter(id=>!run.seals?.[id]):undefined,
    signed:!!run.seals?.[p.id],signedCount:Object.keys(run.seals??{}).length,
    step:saved.step-Number(run.phase==='solved'&&!!run.practice), activated:view.activated, buttons:record?.choices??[],
    ending:view.ending
  };
  if (run.phase === 'home') return {scene:null,story:progress};
  if (split) {
    check(view.scene,'INCOMPATIBLE_TEAM');
    if(!record)return {scene:{...view.scene,items:[]},story:progress}
    return {scene:localized(personal(run,p,view.scene),target),story:progress};
  }
  const chapter = story[run.chapter-1];
  const won = run.phase === 'solved';
  if(won&&run.practice){
    const label={zh:'单题练习完成',en:'Practice complete',yue:'單題練習完成',ja:'練習クリア',ko:'연습 완료'}[target]
    return {scene:localized({title:chapter.title[target],task:label,items:[]},target),story:progress}
  }
  const task = won ? view.ending ?? pair('带纪念品回家。','Take the souvenir home.','帶件紀念品返屋企。')[target]
    : chapter.puzzles[saved.step%3].task[target];
  const label = won ? chapter.gift[target] : pair('车站公告','Station notice','車站告示')[target];
  const scene = {title:chapter.title[target],task,items:[
    {id:won ? prizes[run.chapter-1] : 'sign',label,text:task,x:56,y:42}
  ]};
  return {scene:localized(scene,target),story:progress};
}
