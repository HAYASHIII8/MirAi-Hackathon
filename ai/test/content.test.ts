import {scheduled} from '../../tests/clock.ts'
import {story as chaptersOfStory} from '../../content/story.ts'
import test from 'node:test'
import assert from 'node:assert/strict'
import {ROOMS,LANGUAGES,FURNITURE,type Language,type Scene} from '../../shared/index.ts'
import {getScene,getReward,checkAnswer,furniture,placeInFrame,type HomeSave} from '../../content/index.ts'
import {generateCase,getLocalizedCase,validateCase,type Participant} from '../../content/dynamic.ts'
import {createDraft,openCase,adapt} from '../../content/session.ts'
import {openStory} from '../../content/campaign.ts'
import {getHint,getCatHint,createNotebook,nextPractice,getReview,getNextGuide,companionView,type Learner} from '../index.ts'

const team:Participant[]=[
  {id:'a',country:'CN',target:'en'}, {id:'b',country:'GB',target:'zh'},
  {id:'c',country:'JP',target:'zh'}, {id:'d',country:'CN',target:'zh'}
]
test('next round uses the last task and private hint dependence',()=>{
  assert.throws(()=>getReview('fr' as Language,1))
  assert.throws(()=>getNextGuide('fr' as Language,2))
  assert.throws(()=>getHint(getScene(1,'station',null,'zh'),{name:'x',target:'fr' as Language,cat:0,country:'CN',avatar:0},1))
  assert.equal(getNextGuide('en',2,4).split('independently').length,2)
  assert.match(getNextGuide('en',2,4),/Guide using directions/)
  assert.match(getNextGuide('zh',3,11),/委婉协商/)
  assert.match(getNextGuide('en',1),/Order the statements/)
  assert.match(getNextGuide('zh',1,undefined,'listening'),/听辨/)
  assert.doesNotMatch(getNextGuide('zh',0,4),/引路/)
  assert.throws(()=>getNextGuide('en',4))
  for(const l of LANGUAGES) for(let step=0;step<12;step++) for(let hint=0;hint<=3;hint++){
    const next=getNextGuide(l,hint,step)
    pure(next,l)
    assert.doesNotMatch(next,/\d/)
  }
})
function pure(s:string,l:Language) {
  assert.match(s,l==='en'?/[a-z]/i:l==='ko'?/\p{Script=Hangul}/u:l==='ja'?/[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}]/u:/\p{Script=Han}/u)
  assert.doesNotMatch(s,l==='en'?/\p{Script=Han}/u:/[a-z]/i)
}
function verify(scene:Scene,target:Language) {
  for(const s of [scene.task,scene.title,...scene.items.flatMap(i=>[i.label,i.text])]) pure(s,target)
  const before=structuredClone(scene)
  const profile={target,avatar:0,cat:1,name:'private',country:'JP'}
  for(const level of [1,2,3] as const){
    pure(getReview(target,level),target)
    for(const skill of ['beginner','intermediate','advanced'] as const) {
      const hint=getCatHint({scene,profile,level,skill})
      pure(hint,target)
      assert.doesNotMatch(hint,/\d|private|二十五|twenty.five/i)
    }
  }
  assert.deepEqual(scene,before)
}

test('both demo puzzles, all phases, no translation fallback',()=>{
  for(const chapter of [1,2]) for(const lang of LANGUAGES) {
    for(const room of ROOMS) verify(getScene(chapter,'split',room,lang),lang)
    for(const phase of ['station','reunion','solved'] as const) verify(getScene(chapter,phase,null,lang),lang)
    pure(getReward(chapter,lang).name,lang)
  }
  assert.throws(()=>getScene(1,'split',null,'en'))
  assert.throws(()=>getScene(1,'station',null,'fr' as Language))
  assert.equal(checkAnswer(2,scheduled(2,':')),true)
  assert.equal(checkAnswer(2,scheduled(1)),false)
  assert.equal(checkAnswer(1,scheduled(1)),true)
  assert.equal(checkAnswer(1,scheduled(1,':')),true)
  assert.equal(checkAnswer(1,scheduled(1,':')+'.jpg'),false)
})

test('dynamic projections, canonical validation, fresh seeds and grouping',()=>{
  for(const chapter of [1,2] as const) for(let seed=0;seed<72;seed++) for(const count of [2,3,4]){
    const players=team.slice(0,count)
    const data=generateCase({chapter,players,seed})
    assert.equal(data.evidence.length,count)
    assert.ok(validateCase(JSON.parse(JSON.stringify(data))))
    assert.equal(data.answerMinutes,data.evidence.reduce((s,e)=>s+e.minutes,0))
    for(const player of players){
      const scene=getLocalizedCase(data,player.id)
      const own=data.evidence.find(e=>e.members.includes(player.id))!
      assert.equal(scene.items.length,1)
      assert.equal(scene.items[0]!.text,own.text[player.target])
      pure(scene.items[0]!.text,player.target)
      assert.doesNotMatch(JSON.stringify(scene),/seed|members|answerMinutes/)
      assert.ok(own.minutes>0)
    }
    data.evidence[0]!.text.zh=''
    assert.ok(!validateCase(data))
  }
  for(const players of [team.slice(0,1),[team[0]!,team[0]!],team.concat(team),[...team.slice(0,3),{...team[3]!,country:'US'}]])
    assert.throws(()=>generateCase({chapter:1,players}))
  const pair=generateCase({chapter:1,players:[team[0]!,{...team[0]!,id:'z'}]})
  assert.equal(pair.evidence.length,2)
  assert.throws(()=>getLocalizedCase(pair,'stranger'))
  assert.throws(()=>generateCase({...pair.input,image:'attachment'} as typeof pair.input))
  assert.ok(!validateCase({...pair,answerMinutes:1}))
  assert.ok(!validateCase({...pair,attachment:'photo'}))
})

test('locked offline fallback and individual investigation',()=>{
  const input={chapter:1 as const,players:team}
  const session=openCase(input,i=>({...generateCase(i),answerMinutes:0}))
  assert.ok(session.fallback)
  assert.notEqual(adapt(input,{interests:['maps'],lastChoice:'garden'}).seed,0)
  session.snapshot().answerMinutes=0
  for(const p of team) {
    assert.ok(!session.submit('a',scheduled(1)))
    assert.ok(session.inspect(p.id,session.view(p.id).items[0]!.id))
  }
  assert.ok(session.submit('a',scheduled(1)))
  assert.ok(!session.submit('a',scheduled(1)))
})

test('no collection, explicit confirmation, edit, expiry, withdrawal and deletion',()=>{
  const input={chapter:1 as const,players:team}
  assert.equal(generateCase(input).input.material,undefined)
  const draft=createDraft(['a','b'],'garden',Date.now()+60000)
  assert.throws(()=>draft.confirm('c'))
  draft.confirm('a')
  assert.throws(()=>draft.export('a'))
  draft.confirm('b')
  draft.edit('b','campus')
  assert.throws(()=>draft.export('b'))
  draft.confirm('a');draft.confirm('b')
  const material=draft.export('b')
  const session=openCase({...input,material})
  assert.ok(session.view('a').task.includes(draft.preview('a').en))
  assert.throws(()=>generateCase({...input,material},material.expiry))
  assert.throws(()=>generateCase({...input,material:{...material,consent:false}}))
  session.revoke('b')
  assert.doesNotMatch(session.view('a').task,/campus/)
  draft.revoke('a')
  assert.throws(()=>draft.export('b'))
  draft.remove('b')
  assert.throws(()=>draft.preview('a'))
})

test('four chapters, leading zero, every actor required, isolated resume, endings',()=>{
  for(const size of [2,3,4]){
    const players=team.slice(0,size)
    let run=openStory('home',players)
    const codes=chaptersOfStory.flatMap(c=>c.puzzles.map(p=>p.code))
    assert.equal(codes.length,12)
    for(const [step,code] of codes.entries()){
      assert.equal(run.view('a').gifts.length,Math.floor(step/3))
      for(const p of players){
        const v=run.view(p.id)
        verify(v.scene!,p.target)
        assert.ok(!run.solve('a',step,code,'garden'))
        const button=v.buttons!.indexOf(v.scene!.items[1]!.text)
        assert.ok(!run.activate(p.id,step-1,button))
        assert.ok(run.activate(p.id,step,button))
        assert.throws(()=>openStory('other',players,run.save()))
        run=openStory('home',players,JSON.parse(JSON.stringify(run.save())))
      }
      assert.throws(()=>run.view('outsider'))
      assert.ok(!run.solve('a',step,step===7?'8':'wrong'))
      if(step===11) assert.ok(!run.solve('a',step,code))
      assert.ok(run.solve('a',step,code,'garden'))
      assert.ok(!run.solve('a',step,code,'garden'))
    }
    assert.equal(run.view('a').gifts.length,4)
    assert.equal(run.view('a').scene,null)
    assert.match(run.view('b').ending!,/花园/)
  }
})

test('personal review, independent reuse, private pet and home placement',()=>{
  const book=createNotebook()
  book.record('a',{chapter:1,target:'en',level:3,skill:'beginner',review:{focus:'time',highestHint:3,independent:false,context:'puzzle'}})
  assert.deepEqual(book.read('b'),[])
  const learner:Learner={country:'CN',native:'fr',fluent:['de'],target:'en',skill:'advanced',interests:['maps'],goal:'direction',preference:'both',assistance:1}
  const review=book.read('a')[0]!.review!
  assert.equal(nextPractice([review],learner).focus,'time')
  review.independent=true
  assert.equal(book.read('a')[0]!.review!.independent,false)
  assert.equal(nextPractice([{...review,highestHint:0,context:'conversation'}],learner).focus,'direction')
  assert.throws(()=>companionView({owner:'a',catId:'bean',nickname:'Pip',tone:'gentle',activity:'nap'},'b'))
  const home:HomeSave={version:1,homeId:'x',members:['a'],completed:[1],inventory:['ticket'],frame:null}
  for(const id of FURNITURE) assert.ok(furniture[id])
  assert.throws(()=>placeInFrame(home,'b','ticket'))
  assert.equal(placeInFrame(home,'a','ticket').frame,'ticket')
  assert.ok(!getHint(getScene(1,'split','control','en'),{name:'x',avatar:0,cat:0,target:'en',country:'GB'},3).includes('delayed'))
})
