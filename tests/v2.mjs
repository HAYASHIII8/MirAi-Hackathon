import test from 'node:test'
import {story} from '../content/story.ts'
import assert from 'node:assert/strict'
import {local,peer,team,readyTeam,inspectStation} from './local.mjs'
import {setTimeout as delay} from 'node:timers/promises'
const pair=[['CN','en'],['GB','zh']]
const wait=(all,fn)=>Promise.all(all.map(p=>p.until(fn)))
async function start(all,mode){
  await readyTeam(all)
  all[0].send('start',{mode})
  await wait(all,s=>s.phase==='station')
  assert.equal(all[0].s.mode,mode)
  await inspectStation(all)
  all[0].send('split')
  await wait(all,s=>s.phase==='split')
}
test('switchHome membership, isolation, offline message',async t=>{
  const ctx=await local(t)
  const [a,b]=await team(ctx,pair)
  const first=a.s.code
  a.send('switchHome',{code:null})
  await a.phase('lobby')
  assert.ok(a.s.homes.some(h=>h.code===first))
  a.send('create')
  await a.phase('home')
  const second=a.s.code
  assert.notEqual(first,second)
  a.send('chat',{text:'onlySecond'})
  await a.until(s=>s.messages.some(m=>m.text==='onlySecond'))
  b.send('chat',{text:'onlyFirst'})
  await b.until(s=>s.messages.some(m=>m.text==='onlyFirst'))
  a.send('switchHome',{code:first})
  await a.until(s=>s.code===first)
  assert.ok(a.s.messages.some(m=>m.text==='onlyFirst'))
  assert.ok(!a.s.messages.some(m=>m.text==='onlySecond'))
  b.send('switchHome',{code:second})
  await b.until(()=>b.log.some(x=>x.type==='error'))
  assert.notEqual(b.s.code,second)
})
test('dynamic private scenes stable on restart',async t=>{
  const ctx=await local(t)
  const all=await team(ctx,pair)
  await start(all,'dynamic')
  for(const p of all)await p.inspect(p.s.room)
  await ctx.restart()
  for(const [i,p] of all.entries()){
    const q=await peer(ctx,i,p.token)
    assert.deepEqual(q.s.scene,p.s.scene)
    const raw=JSON.stringify(q.s)
    assert.ok(!raw.includes(all[1-i].s.scene.items[0].text))
    assert.doesNotMatch(raw,/"seed"|"answerMinutes"|"evidence"/)
  }
})
test('story 12 puzzles over WS, activation, restart, ending and review',async t=>{
  const ctx=await local(t)
  let all=await team(ctx,pair)
  const codes=story.flatMap(ch=>ch.puzzles.map(p=>p.code))
  for(const [step,answer] of codes.entries()){
    if(step%3===0) await start(all,'story')
    for(const p of all){
      assert.equal(p.s.story.step,step)
      for(const {id} of p.s.scene.items)await p.inspect(id)
    }
    for(const p of all){
      await p.until(s=>s.inspected.length===s.scene.items.length)
      const source=all.find(q=>q.s.me===p.s.story.from).s
      const button=p.s.story.buttons.findIndex(x=>x[0]===source.scene.items.find(x=>x.id==='switch').text[0])
      assert.ok(button>=0)
      if(step===0&&p===all[0]){
        p.send('hint',{level:2})
        await p.until(()=>p.log.some(x=>x.type==='hint'))
      }
      p.send('activate',{step,button,stamp:source.story.ribbon.outgoing,batch:source.story.ribbon.batch})
    }
    await wait(all,s=>s.story.activated&&s.voteRound)
    if(step===1){
      await ctx.restart()
      all=await Promise.all(all.map((p,i)=>peer(ctx,i,p.token)))
      assert.ok(all.every(p=>p.s.story.activated&&p.s.story.step===1))
    }
    for(const p of all) p.send('reunite')
    await wait(all,s=>s.phase==='reunion')
    for(const p of all)p.send('answer',{answer,...step===11?{ending:'garden'}:{}})
    if(step%3===2){
      await wait(all,s=>s.phase==='solved')
      assert.ok(all[0].s.review)
      assert.ok(all[0].s.story.step===step+1)
      if(step===11) assert.ok(all[0].s.story.ending)
      all[0].send('home')
      await wait(all,s=>s.phase==='home')
      assert.equal(new Set(all[0].s.souvenirs.map(x=>x.id)).size,1+Math.floor(step/3))
    }else await wait(all,s=>s.phase==='split'&&s.story.step===step+1)
    await delay(300)
  }
})
test('two online members cannot overwrite a three-player story',async t=>{
  const ctx=await local(t)
  const all=await team(ctx,[...pair,['JP','en']])
  const [a,b,c]=all
  const code=a.s.code
  await start(all,'story')
  await a.inspect('note')
  await a.until(s=>s.inspected.includes('note'))
  c.send('switchHome',{code:null})
  await c.phase('lobby')
  await start([a,b],'story')
  assert.equal(a.s.inspected.length,0)
  await b.inspect('note')
  await b.until(s=>s.inspected.includes('note'))
  c.send('switchHome',{code})
  await c.phase('split')
  await readyTeam(all)
  a.send('start',{mode:'story'})
  await a.until(s=>s.inspected.includes('note'),'original team resume')
  assert.equal(a.s.story.step,0)
  await b.until(s=>!s.inspected.length)
})
