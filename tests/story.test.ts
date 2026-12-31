import {story as chaptersOfStory} from '../content/story.ts'
import test from 'node:test'
import assert from 'node:assert/strict'
import {openStory} from '../content/campaign.ts'
const team=[{id:'a',country:'CN',target:'en' as const},{id:'b',country:'GB',target:'zh' as const}]
for(const ending of ['garden','station'] as const) test('story persistence and interlock '+ending,()=>{
  let g=openStory('ab',team)
  const codes=chaptersOfStory.flatMap(c=>c.puzzles.map(p=>p.code))
  assert.equal(codes.length,12)
  for(const [i,answer] of codes.entries()){
    assert.throws(()=>openStory('cd',team,g.save()))
    assert.throws(()=>openStory('ab',[...team].reverse(),g.save()))
    for(const {id,target} of team){
      const v=g.view(id)
      assert.equal(v.step,i)
      assert.ok(v.scene&&v.buttons)
      for(const str of [v.scene.title,v.scene.task,...v.buttons,...v.scene.items.flatMap(x=>[x.label,x.text])]){
        if(target==='en') assert.doesNotMatch(str,/\p{Script=Han}/u)
        else assert.match(str,/\p{Script=Han}/u)
      }
      const button=v.buttons.indexOf(v.scene.items.find(x=>x.id==='switch')!.text)
      assert.ok(button>=0)
      assert.equal(g.activate(id,i-1,button),false)
      assert.equal(g.activate(id,i,(button+1)%4),false)
      assert.equal(g.solve(id,i,answer,ending),false)
      assert.ok(g.activate(id,i,button))
      g=openStory('ab',team,JSON.parse(JSON.stringify(g.save())))
      assert.ok(g.view(id).activated)
    }
    if(i===11) assert.equal(g.solve('a',i,answer),false)
    assert.equal(g.solve('a',i,'9999'),false)
    assert.ok(g.solve('a',i,answer,i===11?ending:undefined))
    assert.equal(g.solve('b',i,answer),false)
    assert.equal(g.view('b').gifts.length,Math.floor((i+1)/3))
  }
  assert.equal(openStory('ab',team,g.save()).save().ending,ending)
})
