import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {local,peer,team} from './local.mjs'
const cn=['CN','en'],gb=['GB','zh'],jp=['JP','en']
const phase=(all,name)=>Promise.all(all.map(p=>p.phase(name)))
test('real WS: invitation, media, private evidence, reconnect, reward and restart',async t=>{
  const ctx=await local(t)
  let [a,b]=await team(ctx,[cn,gb])
  const outsider=await peer(ctx,3)
  const id=a.s.me
  assert.notEqual(id,b.s.me)
  a.send('start')
  await phase([a,b],'station')
  for(const p of [a,b]) p.send('inspect',{id:p.s.scene.items[0].id})
  await Promise.all([a,b].map(p=>p.until(s=>s.inspected.length)))
  b.send('split')
  await phase([a,b],'split')
  assert.equal(a.s.room,'control')
  assert.equal(b.s.room,'platform')
  assert.doesNotMatch(JSON.stringify(a.log),/二十五分钟|twenty.five minutes/)
  assert.doesNotMatch(JSON.stringify(b.log),/9:40 p.m.|21:40/)
  await a.reject('inspect',{id:b.s.scene.items[0].id},'INVALID_ITEM')
  await a.reject('answer',{answer:'2205'},'WRONG_PHASE')
  await a.reject('chat',{text:'data:image/png;base64,AA=='},'IMAGE_FORBIDDEN')
  await a.reject('chat',{text:'text',attachment:'x'},'IMAGE_FORBIDDEN')
  await a.reject('voice',{audio:'iVBORw0KGgo='},'IMAGE_FORBIDDEN')
  await a.reject('binary',{},'BINARY_FORBIDDEN')
  const audio=Buffer.alloc(320,7).toString('base64')
  for(const type of ['voice','mic']){
    a.send(type,{audio})
    await b.until(()=>b.log.some(x=>x.type===type&&x.audio===audio&&x.from===id),type)
  }
  a.send('chat',{text:'自由交流 OK'})
  await b.until(s=>s.messages.some(m=>m.text==='自由交流 OK'))
  for(const p of [a,b]) p.send('inspect',{id:p.s.scene.items[0].id})
  await Promise.all([a,b].map(p=>p.until(s=>s.inspected.length)))
  a.send('hint',{level:1})
  await a.until(()=>a.log.some(x=>x.type==='hint'))
  assert.ok(!b.log.some(x=>x.type==='hint'))
  assert.ok(!a.log.some(x=>x.audio))
  assert.ok(!outsider.log.some(x=>x.audio))
  assert.doesNotMatch(JSON.stringify(b.log),/iVBOR|data:image/)
  a.send('reunite')
  await b.until(s=>s.ready.includes(id))
  assert.equal(b.s.phase,'split')
  a.socket.close()
  a=await peer(ctx,0,a.token)
  assert.equal(a.s.me,id)
  assert.ok(a.s.inspected.length&&a.s.ready.includes(id))
  b.send('reunite')
  await phase([a,b],'reunion')
  await a.reject('answer',{answer:'2140'},'WRONG_ANSWER')
  a.send('answer',{answer:'22:05'})
  b.send('answer',{answer:'2205'})
  await phase([a,b],'solved')
  a.send('home')
  await phase([a,b],'home')
  b.send('place',{id:'ticket',x:20,y:40})
  await a.until(s=>s.placements.some(x=>x.id==='ticket'))
  assert.ok(!readFileSync(ctx.dir+'/checkpoint.json','utf8').includes(audio))
  await ctx.restart()
  for(const p of [a,b]){
    const q=await peer(ctx,0,p.token)
    assert.equal(q.s.me,p.s.me)
    const gift=q.s.souvenirs[0]
    assert.ok(gift.earnedAt>0 && gift.earnedAt===p.s.souvenirs[0].earnedAt)
    assert.deepEqual(gift.partners,[p===a?'QA1':'QA0'])
    assert.ok(gift.memory&&!gift.memory.includes('自由交流'))
    assert.equal(q.s.placements[0].id,'ticket')
    assert.deepEqual(q.s.souvenirs.map(x=>x.id),['ticket'])
  }
})
for(const [name,profiles,sizes] of [['same',[cn,cn],[1,1]],['two countries',[cn,cn,gb,gb],[2,2]],['three countries',[cn,cn,jp,gb],[1,1,2]]]){
  test('WS random '+name,async t=>{
    const ctx=await local(t)
    const all=await team(ctx,profiles,true)
    all[0].send('start')
    await phase(all,'station')
    all[1].send('split')
    await phase(all,'split')
    const rooms=Object.groupBy(all,p=>p.s.room)
    assert.deepEqual(Object.values(rooms).map(ps=>ps.length).sort(),sizes)
    for(const p of all){
      assert.deepEqual(p.s.players.map(x=>x.id).sort(),rooms[p.s.room].map(x=>x.s.me).sort())
      assert.equal(new Set(p.s.players.map(x=>x.country+x.target)).size,1)
    }
    all[0].send('chat',{text:'privateQA',to:all.at(-1).s.me})
    all[0].send('chat',{text:'groupQA'})
    await Promise.all(all.map(p=>p.until(s=>s.messages.some(m=>m.text==='groupQA'))))
    for(const p of all) assert.equal(p.s.messages.some(m=>m.text==='privateQA'),p===all[0]||p===all.at(-1))
  })
}

