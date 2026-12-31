import {scheduled} from '../../tests/clock.ts'
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { setup, prepare, explore } from './client.ts';

test('two independent WS peers, isolation, resume, private hint and two quick chapters',async t=>{
  const env = await setup(t);
  let a = await env.client('A'), b = await env.client('B','GB','zh');
  const {code} = await a.state('create',{},s=>!!s.code);
  await b.state('join',{code});
  assert.equal((await a.sync()).hostId,a.id);
  assert.deepEqual((await a.state('ready',{ready:true})).prepared,[a.id]);
  await b.state('ready',{ready:true});
  await b.state('start',{},s=>s.phase==='station');
  assert.equal((await a.sync()).players.length,2);
  await explore([a,b]);
  await a.state('split',{},s=>s.phase==='split');
  assert.equal(await a.error('inspect',{id:'platform'}),'INVALID_ITEM')
  assert.equal(await a.error('reunite'),'INSPECT_FIRST')
  assert.equal(await a.error('inspect',{id:'control'}),'TOO_FAR')
  for(const p of [a,b])assert((await p.sync()).scene!.items.every(i=>!i.text))
  const x=await a.state('inspect',{id:'control'})
  assert.equal(await a.error('reunite'),'WAIT_DISCOVERY')
  const y=await b.state('inspect',{id:'platform'})
  assert.equal(x.room,'control'); assert.equal(y.room,'platform');
  assert.equal(x.players.length,1); assert.equal(y.players.length,1);
  assert.match(JSON.stringify(x.scene),/9:40|21:40/);
  assert.doesNotMatch(JSON.stringify(x.scene),/25|twenty.five|二十五|22:?05|\p{Script=Han}/u);
  assert.doesNotMatch(JSON.stringify(y.scene),/9:40|21:40|22:?05/);
  assert.match(JSON.stringify(y.scene),/二十五|25/);
  assert.equal(await a.error('answer',{answer:scheduled(1)}),'WRONG_PHASE');
  const before = a.frames.length;
  a.send('hint',{level:2});
  assert.doesNotMatch((await a.next('hint',before)).text,/22:?05|twenty.five/);
  await a.sync();
  await a.state('reunite',{},s=>s.ready.length===1);
  assert.ok(!b.frames.some(f=>f.type==='hint'));
  const tokens = [a.token,b.token];
  await env.restart();
  a = await env.client('Changed','GB','zh',tokens[0]);
  b = await env.client('B','GB','zh',tokens[1]);
  assert.equal(a.initial.room,'control');
  assert.deepEqual(a.initial.inspected,['control']);
  assert.deepEqual(b.initial.ready,[a.id]);
  await b.state('inspect',{id:'platform'});
  await b.state('reunite',{},s=>s.phase==='reunion');
  assert.equal(await b.error('answer',{answer:'2140'}),'WRONG_ANSWER');
  await a.state('answer',{answer:scheduled(1,':')},s=>s.phase==='solved');
  assert.equal(await b.error('answer',{answer:scheduled(1)}),'WRONG_PHASE');
  await b.state('home',{},s=>s.phase==='home');
  await a.state('place',{id:'ticket',x:15,y:70},s=>s.placements.length===1);
  assert.equal((await b.sync()).placements[0].id,'ticket');
  await prepare([a,b]);
  await a.state('start',{},s=>s.phase==='station');
  await explore([a,b]);
  await a.state('split',{},s=>s.phase==='split');
  for (const c of [a,b]) {
    const s = await c.sync();
    assert.equal(s.chapter,2);
    await c.state('inspect',{id:s.room},v=>v.inspected.length===1);
  }
  for(const c of [a,b]){await c.sync();await c.state('reunite')}
  await b.state('answer',{answer:scheduled(2)},s=>s.phase==='solved');
  assert.deepEqual((await a.sync()).souvenirs.map(i=>i.id),['ticket','playbill']);
  const saved = readFileSync(join(env.dir,'checkpoint.json'),'utf8');
  assert.ok(tokens.every(token=>!saved.includes(token)));
});
