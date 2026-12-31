import test from 'node:test';
import assert from 'node:assert/strict';
import { once } from 'node:events';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { setup, prepare, explore } from './client.ts';

test('blocked match is atomic; eligible partners can still enter temporary teams without becoming friends',async t=>{
  const env=await setup(t);
  const a=await env.client('A'),b=await env.client('B'),c=await env.client('C');
  await a.state('social',{to:b.id,action:'block'},s=>!!s.social?.blocked.includes(b.id));
  await a.state('match',{},s=>s.matching);
  await b.state('match',{},s=>s.matching);
  assert.equal((await a.sync()).code,null);
  assert.equal(JSON.parse(readFileSync(join(env.dir,'checkpoint.json'),'utf8')).homes.length,0);
  const team=await c.state('match',{},s=>!!s.code);
  assert.equal(team.players.length,2);
  assert.deepEqual(team.social?.friends,[]);
  const other=team.players.some(m=>m.id===a.id)?b:a;
  assert.ok((await other.sync()).matching);
  await other.state('cancelMatch',{},s=>!s.matching);
  assert.equal(await other.error('join',{code:team.code}),'INVALID_CODE');
  await c.state('leave',{},s=>s.phase==='lobby');
  assert.equal((await c.sync()).homes?.length,0);
});

test('mutual friendship, deliberate invite, optional preferences, private report and unfriend on block',async t=>{
  const {client,dir}=await setup(t);
  const a=await client('A'),b=await client('B'),c=await client('C');
  const preferences={interest:'maps',skill:'beginner',intent:'adventure'};
  await a.state('preferences',{preferences},s=>!!s.players.find(m=>m.id===a.id)?.preferences);
  assert.deepEqual((await b.sync()).players.find(m=>m.id===a.id)?.preferences,preferences);
  await a.state('social',{to:b.id,action:'friend'},s=>!!s.social?.sent.includes(b.id));
  const pending=(await b.sync()).social!;
  assert.equal(pending.requests[0].id,a.id);
  assert.deepEqual(pending.friends,[]);
  await b.state('social',{to:a.id,action:'friend'},s=>s.social?.friends[0]?.id===a.id);
  const {code}=await a.state('create',{},s=>!!s.code);
  await a.state('social',{to:b.id,action:'invite'});
  const invited=await b.sync();
  assert.equal(invited.code,null);
  assert.equal(invited.social?.invites[0].code,code);
  assert.deepEqual((await c.sync()).social?.invites,[]);
  await b.state('join',{code},s=>s.code===code);
  await a.state('social',{to:b.id,action:'report'});
  await a.state('social',{to:b.id,action:'block'},s=>s.social?.blocked[0]===b.id);
  const saved = JSON.parse(readFileSync(join(dir,'checkpoint.json'),'utf8'));
  assert.deepEqual(Object.keys(saved.members[0].reports[0]).sort(),['at','to']);
  assert.deepEqual((await b.sync()).social?.friends,[]);
  assert.equal(await b.error('chat',{text:'blocked',to:a.id}),'INVALID_RECIPIENT');
});

test('3 countries, 2+1+1, group chat and private text only, home cap and movement scope',async t=>{
  const {client}=await setup(t);
  const a=await client('A'),b=await client('B'),c=await client('C','GB','zh'),d=await client('D','JP'),e=await client('E','FR');
  const {code}=await a.state('create',{},s=>!!s.code);
  for (const peer of [c,d]) await peer.state('join',{code},s=>s.code===code);
  assert.equal(await e.error('join',{code}),'COUNTRY_LIMIT');
  await b.state('join',{code});
  assert.equal(await e.error('join',{code}),'HOME_FULL');
  await prepare([a,b,c,d]);
  await a.state('start',{},s=>s.phase==='station');
  assert.equal((await b.sync()).players.length,4);
  await explore([a,b,c,d]);
  await a.state('split',{},s=>s.phase==='split');
  const states=await Promise.all([a,b,c,d].map(p=>p.sync()));
  assert.deepEqual(states.map(s=>s.room),['control','control','platform','archive']);
  assert.deepEqual(states.map(s=>s.players.length),[2,2,1,1]);
  for(const s of states) assert.equal(new Set(s.players.map(p=>p.country+p.target)).size,1);
  await a.state('chat',{text:'private',to:c.id},s=>s.messages.length===1);
  await c.state('chat',{text:'全队 hello'},s=>s.messages.length===2);
  assert.deepEqual((await b.sync()).messages.map(m=>m.text),['全队 hello']);
  assert.equal(await a.error('chat',{text:'no',to:e.id}),'INVALID_RECIPIENT');
});

test('four-way matching skips invalid draws and separates same-country different languages',async t=>{
  const {client}=await setup(t);
  const all=await Promise.all(['CN','GB','JP','FR'].map(country=>client(country,country)));
  for (const peer of all) await peer.state('match',{size:4},s=>s.matching);
  const fifth=await client('E','CN','zh');
  const team=await fifth.state('match',{size:4},s=>!!s.code);
  assert.equal(new Set(team.players.map(p=>p.country)).size,3);
  const members=[...all,fifth].filter(p=>team.players.some(m=>m.id===p.id))
  await prepare(members)
  await fifth.state('start',{},s=>s.phase==='station');
  await explore(members)
  await fifth.state('split',{},s=>s.phase==='split');
  const states=await Promise.all([...all,fifth].map(c=>c.sync()));
  const joined=states.filter(s=>s.code);
  assert.equal(new Set(joined.map(s=>s.room)).size,4);
  assert.ok(joined.every(s=>s.players.length===1));
});

test('four peers 2+2, independent squad and home channels, resume original, offline notes and home switch',async t=>{
  const {client}=await setup(t);
  const a=await client('A'),b=await client('B'),c=await client('C','GB','zh'),d=await client('D','GB','zh');
  const {code}=await a.state('create',{},s=>!!s.code);
  for (const peer of [b,c,d]) await peer.state('join',{code},s=>s.code===code);
  await d.state('switchHome',{code:null},s=>!s.code);
  await c.state('switchHome',{code:null},s=>!s.code);
  await a.state('chat',{text:'offline message'},s=>s.messages.length===1);
  const other=await d.state('create',{},s=>!!s.code);
  assert.equal(other.messages.length,0);
  assert.equal(await b.error('switchHome',{code:other.code}),'NOT_MEMBER');
  await prepare([a,b]);
  await a.state('start',{mode:'dynamic'},s=>s.phase==='station');
  await explore([a,b]);
  const original=await a.state('split',{},s=>s.phase==='split');
  const back=await c.state('switchHome',{code},s=>s.code===code);
  assert.equal(back.messages[0].text,'offline message');
  const audio=Buffer.alloc(320,17).toString('base64');
  assert.equal(await c.error('mic',{audio}),'MIC_CLOSED');
  assert.equal(await c.error('voice',{audio}),'VOICE_CONFIRM_REQUIRED');
  await c.state('chat',{text:'home only'},s=>s.messages.length===2);
  await a.state('chat',{text:'case only'},s=>s.messages.length===1);
  assert.deepEqual((await a.sync()).messages.map(m=>m.text),['case only']);
  assert.ok(!a.frames.some(m=>m.type==='voice'||m.type==='mic'));
  assert.equal((await c.sync()).messages.length,2);
  await d.state('switchHome',{code},s=>s.code===code);
  await prepare([a,b,c,d]);
  await c.state('start',{},s=>s.phase==='station');
  await explore([a,b,c,d]);
  await c.state('split',{},s=>s.phase==='split');
  for (const p of [a,b,c,d]) {
    const state=await p.sync();
    assert.equal(state.players.length,2);
    assert.equal(state.messages.length,0);
    assert.equal(state.room,[a,b].includes(p)?'control':'platform');
  }
  for (const peer of [c,d]) await peer.state('switchHome',{code:null},s=>!s.code);
  await prepare([a,b]);
  const resumed=await a.state('start',{mode:'dynamic'},s=>s.mode==='dynamic');
  assert.deepEqual(resumed.scene,original.scene);
  assert.deepEqual(resumed.messages.map(m=>m.text),['case only']);
});

test('disconnect preserves identity; duplicate token takes over and stale connection closes',async t=>{
  const {client}=await setup(t);
  const a=await client('A'),b=await client('B');
  const {code}=await a.state('create',{},s=>!!s.code);
  await b.state('join',{code});
  const closed=once(a.ws,'close');
  const fresh=await client('X','GB','zh',a.token);
  assert.equal((await closed)[0],4001);
  assert.equal(fresh.id,a.id);
  assert.equal(fresh.initial.players[0].country,'CN');
  const from=b.frames.length;
  fresh.ws.close();
  await once(fresh.ws,'close');
  await b.next('state',from,s=>!s.players.find(m=>m.id===a.id)?.online);
  assert.equal((await b.sync()).hostId,b.id);
});
