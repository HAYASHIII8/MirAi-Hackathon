import {scheduled} from './clock.ts'
import test from 'node:test'
import assert from 'node:assert/strict'
import {object,plain} from '../server/guard.ts'
import {getScene,checkAnswer,getReward} from '../content/index.ts'
import {ROOMS,LANGUAGES} from '../shared/index.ts'
test('hello field allowed, attachments rejected',()=>{
  object({type:'hello',profile:{}},['type','profile'])
  assert.throws(()=>object({image:'x'},['type','profile']))
})
test('plain rejects links',()=>assert.throws(()=>plain('https://example.invalid/a',100)))
test('plain rejects images',()=>{
  for(const s of ['data:image/png;base64,AA==','<img src=x>','a.png','![x](a)']) assert.throws(()=>plain(s,100))
})
test('Midnight Train answer and isolation',()=>{
  for(const a of [scheduled(1),scheduled(1,':')]) assert.equal(checkAnswer(1,a),true)
  for(const a of ['2140','2204','2206','22:5','']) assert.equal(checkAnswer(1,a),false)
  assert.equal(getReward(1).id,'ticket')
  const a=JSON.stringify(getScene(1,'split','control','en'))
  const b=JSON.stringify(getScene(1,'split','platform','zh'))
  assert.match(a,/9:40|21:40/)
  assert.doesNotMatch(a,/twenty.five|25|22:?05/i)
  assert.match(b,/二十五|25/)
  assert.doesNotMatch(b,/9:40|21:40|22:?05/)
})
test('chapter 1 and 2 five-language scene fields',()=>{
  for(const n of [1,2]) for(const l of LANGUAGES) for(const p of ['station','split','reunion','solved'] as const)
    for(const r of p==='split'?ROOMS:[null]){
      const s=getScene(n,p,r,l)
      assert.ok(s.items.length)
      for(const x of [s.title,s.task,...s.items.flatMap(i=>[i.label,i.text])]){
        assert.match(x,l==='en'?/[a-z]/i:l==='ko'?/\p{Script=Hangul}/u:l==='ja'?/[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}]/u:/\p{Script=Han}/u)
        if(l==='en') assert.doesNotMatch(x,/\p{Script=Han}/u)
      }
    }
})

import {parse} from '../server/protocol.ts'
import {getHint} from '../ai/index.ts'
import {generateCase,validateCase,getLocalizedCase,validateAnswer,type Participant,type Consent} from '../content/dynamic.ts'
const people:Participant[]=['CN','CN','GB','JP'].map((country,i)=>({id:String(i),country,target:i<2?'en':'zh'}))
test('2+1+1, 2+2, same language pair and fourth country boundary',()=>{
  for(const [players,sizes] of [
    [people,[2,1,1]],[people.slice(0,2),[1,1]],
    [[...people.slice(0,3),{...people[3],country:'GB'}],[2,2]],
    [[people[0],{...people[1],target:'zh'},people[2]],[1,1,1]]
  ] as const){
    const c=generateCase({players:[...players],chapter:1})
    assert.deepEqual(c.evidence.map(e=>e.members.length),sizes)
    for(const p of players) assert.ok(getLocalizedCase(c,p.id).items.length)
    assert.throws(()=>getLocalizedCase(c,'outsider'))
  }
  assert.throws(()=>generateCase({chapter:1,players:[{...people[0],country:'FR'},...people.slice(1)]}))
})
test('canonical case, one accepted minute, subjects must consent',()=>{
  const material:Consent={theme:'garden',subjects:['0','1'],authorizedBy:['0','1'],consent:true,expiry:100}
  const cfg={chapter:1 as const,players:people,seed:0,material}
  const c=generateCase(cfg,1)
  assert.deepEqual(c,generateCase(cfg,2))
  assert.equal(validateCase(c,100),false)
  for(const m of [{...material,consent:false},{...material,authorizedBy:['0']}])
    assert.throws(()=>generateCase({...cfg,material:m},1))
  const accepted=[]
  for(let i=0;i<1440;i++){
    const time=String(Math.floor(i/60)).padStart(2,'0')+String(i%60).padStart(2,'0')
    if(validateAnswer(c,time,1)) accepted.push(time)
  }
  assert.deepEqual(accepted,[scheduled(1)])
  assert.equal(validateCase({...c,evidence:c.evidence.slice(1)},1),false)
  c.evidence[0].text.en='changed'
  assert.equal(validateCase(c,1),false)
})
test('private cat guidance for all four styles',()=>{
  for(const cat of [0,1,2,3]) for(const target of LANGUAGES){
    const scene=getScene(1,'split',target==='en'?'control':'platform',target)
    const hints=([1,2,3] as const).map(level=>getHint(scene,{target,cat,country:'CN',avatar:0,name:'A'},level))
    assert.equal(new Set(hints).size,3)
    assert.doesNotMatch(hints.join(' '),/22:?05|21:40|9:40|二十五|25|twenty.five/i)
  }
})
test('PCM bounds, no images, attachments, RTC or video',()=>{
  const frame=(type:string,audio:string)=>parse(JSON.stringify({type,audio}))
  for(const [type,n] of [['mic',8000],['voice',320000]] as const){
    assert.equal(frame(type,Buffer.alloc(n).toString('base64')).type,type)
    for(const size of [1,n+2]) assert.throws(()=>frame(type,Buffer.alloc(size).toString('base64')))
    assert.throws(()=>frame(type,'iVBORw0KGgo='))
  }
  for(const type of ['image','rtc','video','attachment']) assert.throws(()=>frame(type,'AAAA'))
  assert.throws(()=>parse(JSON.stringify({type:'chat',text:'a',attachment:'a'})))
})
