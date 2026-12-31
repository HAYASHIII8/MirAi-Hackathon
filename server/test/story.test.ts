import test from 'node:test';
import assert from 'node:assert/strict';
import { setup, prepare, explore } from './client.ts';
import { story } from '../../content/story.ts';
import { getNextGuide } from '../../ai/index.ts';

test('story, four chapters and linked switches across restart, leading zeros, private guidance, final decision',async t=>{
  const env = await setup(t);
  let a = await env.client('A'), b = await env.client('B');
  const {code} = await a.state('create',{},s=>!!s.code);
  await b.state('join',{code});
  const codes = story.flatMap(c=>c.puzzles.map(p=>p.code));
  for (const [step,answer] of codes.entries()) {
    if (step%3===0) {
      await prepare([a,b]);
      const station = await a.state('start',{mode:'story'},s=>s.phase==='station');
      assert.equal(station.story?.step,step);
      assert.deepEqual(station.story.buttons,[]);
      await explore([a,b]);
      await a.state('split',{},s=>s.phase==='split');
    }
    for(const p of [a,b])assert((await p.sync()).scene!.items.every(i=>!i.text))
    for(const p of [a,b])await p.state('inspect',{id:'note'})
    const x = await a.sync(), y = await b.sync();
    assert.equal(x.story?.step,step);
    assert.notEqual(x.room,y.room);
    assert.equal(y.players.length,1);
    assert.doesNotMatch(JSON.stringify(x.scene),/\p{Script=Han}/u);
    assert.ok(!JSON.stringify(x).includes(y.scene!.items[0].text));
    for(const peer of [a,b]){
      await peer.state('inspect',{id:'note'})
      await peer.state('inspect',{id:'switch'},s=>s.inspected.length===2)
    }
    const submit=async (wrong=false)=>{
      const pair=[await a.sync(),await b.sync()]
      for(const [i,peer] of [a,b].entries()){
        const source=pair[1-i]
        const button=pair[i].story!.buttons.findIndex(x=>x[0]===source.scene!.items[1].text[0])
        assert.ok(button>=0)
        const ribbon=source.story!.ribbon!
        await peer.state('activate',{step,button:wrong&&!i?(button+1)%6:button,stamp:ribbon.outgoing,batch:ribbon.batch},
          s=>i===0?!!s.story?.submitted:wrong?!!s.story?.retry:!!s.story?.activated)
      }
    }
    if(!step){
      assert.equal(await a.error('reunite'),'ACTIVATE_FIRST')
      assert.equal(await a.error('activate',{step:1,button:0}),'STALE_STEP')
      await submit(true)
      assert(!(await a.sync()).story?.activated)
      a.send('hint',{level:3})
    }
    await submit()
    if (step===1) {
      await env.restart();
      a=await env.client('A','CN','en',a.token);
      b=await env.client('B','CN','en',b.token);
      assert.equal(a.initial.story?.step,step);
      assert.ok(a.initial.story.activated && b.initial.story?.activated);
    }
    await a.state('reunite',{},s=>s.ready.includes(a.id));
    const reunion = await b.state('reunite',{},s=>s.phase==='reunion');
    assert.deepEqual(reunion.story?.buttons,[]);
    if (step===7) assert.equal(await b.error('answer',{answer:'8'}),'WRONG_ANSWER');
    if (step===11) assert.equal(await b.error('answer',{answer}),'ENDING_REQUIRED');
    const partial=await b.state('answer',{answer,ending:step===11?'station':undefined})
    assert.equal(partial.story?.signedCount,1)
    await a.sync()
    const solved = await a.state('answer',{answer,ending:step===11?'station':undefined},s=>s.story?.step===step+1);
    if (step%3===2) {
      assert.equal(solved.phase,'solved');
      assert.equal(solved.souvenirs.length,(step+1)/3);
      if (step===2) {
        assert.equal(solved.review,getNextGuide('en',3,0));
        assert.equal((await b.sync()).review,getNextGuide('en',0,2));
      }
      if (step===11) {
        assert.match(solved.story!.ending!,/station/);
        assert.match(solved.souvenirs.at(-1)!.memory!,/station/);
      }
      await a.state('home',{},s=>s.phase==='home');
    } else assert.equal(solved.phase,'split');
  }
  await prepare([a,b]);
  assert.equal(await a.error('start',{mode:'story'}),'STORY_COMPLETE');
});

test('dynamic puzzle never sends seed, other evidence or answer, resumes exact private scene',async t=>{
  const env = await setup(t);
  const a=await env.client('A'),b=await env.client('B','GB','zh');
  const {code}=await a.state('create',{},s=>!!s.code);
  await b.state('join',{code});
  await prepare([a,b]);
  await a.state('start',{mode:'dynamic'},s=>s.phase==='station');
  await explore([a,b]);
  await a.state('split',{},s=>s.phase==='split')
  for(const p of [a,b])await p.state('inspect',{id:(await p.sync()).room})
  const first=await a.sync()
  const second = await b.sync();
  for (const [self,other] of [[first,second],[second,first]]) {
    assert.ok(!JSON.stringify(self).includes(other.scene!.items[0].text));
    assert.doesNotMatch(JSON.stringify(self),/"seed"|"answerMinutes"|"evidence"|"digest"/);
  }
  await env.restart();
  const restored=await env.client('A','CN','en',a.token);
  assert.deepEqual(restored.initial.scene,first.scene);
  const partner=await env.client('B','GB','zh',b.token);
  const [,hours,minutes]=first.scene!.items[0].text.match(/(\d\d):(\d\d)/)!;
  const delay=Number(second.scene!.items[0].text.match(/\d+/)![0]);
  const total=Number(hours)*60+Number(minutes)+delay;
  const answer=String(Math.floor(total/60))+String(total%60).padStart(2,'0');
  for (const c of [restored,partner]) {
    await c.state('inspect',{id:c.initial.room},s=>s.inspected.length>0);
  }
  for(const c of [restored,partner]){await c.sync();await c.state('reunite',{},s=>s.phase==='reunion'||s.ready.includes(c.id))}
  assert.equal(await restored.error('answer',{answer:'0000'}),'WRONG_ANSWER');
  const solved=await restored.state('answer',{answer},s=>s.phase==='solved');
  assert.equal(solved.souvenirs[0].id,'ticket');
  assert.deepEqual(solved.souvenirs[0].partners,['B']);
  assert.ok(solved.souvenirs[0].earnedAt);
});
