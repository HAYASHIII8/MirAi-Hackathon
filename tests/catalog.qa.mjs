import test from 'node:test'
import assert from 'node:assert/strict'
import * as c from '../content/catalog.ts'

test('catalog has distinct bilingual avatars, cats and prompts',()=>{
  for(const list of [c.characters,c.cats]){
    assert.ok(new Set(list.map(x=>x.id)).size>=2)
    for(const x of list) assert.ok(x.pixels.length && x.palette.length)
  }
  for(const x of [...Object.values(c.prompts),...[...c.characters,...c.cats].flatMap(x=>[x.name,x.bio])]){
    assert.match(x.zh,/\p{Script=Han}/u)
    assert.match(x.en,/[a-z]/i)
    assert.doesNotMatch(x.en,/\p{Script=Han}/u)
  }
  for(const cat of c.cats) assert.equal(c.selectCat(cat.id).id,cat.id)
  assert.throws(()=>c.selectCat('unknown'))
})
test('ticket requires membership and ownership',()=>{
  const home={version:1,homeId:'ab',members:['a','b'],completed:[1],inventory:['ticket'],frame:null}
  assert.equal(c.placeInFrame(home,'b','ticket').frame,'ticket')
  assert.throws(()=>c.placeInFrame(home,'c','ticket'))
  assert.throws(()=>c.placeInFrame(home,'a','playbill'))
})
