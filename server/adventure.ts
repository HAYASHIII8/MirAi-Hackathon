import { randomInt } from 'node:crypto';
import { openStory } from '../content/campaign.ts';
import { story } from '../content/story.ts';
import { getScene, getReward, checkAnswer } from '../content/index.ts';
import { getLocalizedCase, validateAnswer } from '../content/dynamic.ts';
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

export function phase(run: Run, next: Run['phase']) {
  run.phase = next;
  run.ready = [];
  run.inspected = {};
}

export function start(h:Home, team:Member[], mode:Mode) {
  check(team.length >= 2, 'NEED_PLAYERS');
  const ids = team.map(m=>m.id);
  const key = mode + ':' + ids.join(',');
  const previous = h.runs[key];
  if (previous && previous.phase !== 'home') return key;
  const players = team.map(({id,profile:{country,target}})=>({id,country,target}));
  const run: Run = {
    team:ids, mode, chapter:previous?.chapter ?? 1, phase:'station', ready:[],
    inspected:{}, rooms:partition(team), hints:{}, review:previous?.review ?? {}
  };
  if (mode === 'story') {
    check(previous?.story?.step !== 12,'STORY_COMPLETE');
    run.story = openStory(h.code,players,previous?.story).save();
  }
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

export function activate(run:Run,id:string,step:number,button:number) {
  check(run.phase === 'split' && run.story,'WRONG_PHASE');
  check(run.story.step === step,'STALE_STEP');
  check(run.inspected[id]?.length,'INSPECT_FIRST');
  const game = openStory(run.story.home,run.story.team,run.story);
  check(game.activate(id,step,button),'WRONG_BUTTON');
  run.story = game.save();
}

export function solve(h:Home, run:Run, p:Member, answer:string, ending:Ending|undefined, team:Member[]) {
  check(run.phase === 'reunion','WRONG_PHASE');
  if (run.story) {
    const game = openStory(h.code,run.story.team,run.story);
    check(run.story.step !== 11 || ending,'ENDING_REQUIRED');
    check(game.solve(p.id,run.story.step,answer,ending),'WRONG_ANSWER');
    run.story = game.save();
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
    run.review[m.id] = getNextGuide(m.profile.target,run.hints[m.id] ?? 0,step);
  }
  phase(run,'solved');
}

function localized(scene:Scene,target:Language) {
  const strings = [scene.title,scene.task,...scene.items.flatMap(item=>[item.label,item.text])];
  check(strings.every(s=>s && (target === 'zh' ? /\p{Script=Han}/u.test(s)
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
    return {scene:localized(scene,target)};
  }
  const saved = run.story;
  const view = openStory(saved.home,saved.team,saved).view(p.id);
  const progress: StoryProgress = {
    step:saved.step, activated:view.activated, buttons:split ? view.buttons ?? [] : [],
    ending:view.ending
  };
  if (run.phase === 'home') return {scene:null,story:progress};
  if (split) {
    check(view.scene,'INCOMPATIBLE_TEAM');
    return {scene:localized(view.scene,target),story:progress};
  }
  const chapter = story[run.chapter-1];
  const en = target === 'en';
  const won = run.phase === 'solved';
  const task = won ? view.ending ?? (en ? 'Take the souvenir home.' : '带纪念品回家。')
    : chapter.puzzles[saved.step%3].task[target];
  const label = won ? chapter.gift[target] : (en ? 'Station notice' : '车站公告');
  const scene = {title:chapter.title[target],task,items:[
    {id:won ? prizes[run.chapter-1] : 'sign',label,text:task,x:56,y:42}
  ]};
  return {scene:localized(scene,target),story:progress};
}
