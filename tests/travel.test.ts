import test from 'node:test'
import assert from 'node:assert/strict'
import {LANGUAGES} from '../shared/index.ts'
import {storyThread,travelBook} from '../web/src/storyThread.ts'

test('every main stop offers a prompt and each chapter has its own optional situation',()=>{
  assert.deepEqual(new Set(LANGUAGES),new Set(['zh','yue','en','ja','ko']))
  for(const lang of LANGUAGES){
    const book=travelBook[lang]
    assert.equal(book.notes.length,4)
    assert.equal(book.focus.length,4)
    assert.equal(new Set(book.notes.map(row=>row[1])).size,4)
    for(const row of book.notes){
      assert.equal(row.length,5)
      assert(row.every(text=>text.trim().length>0))
      assert.notEqual(row[2],row[3])
    }
    for(let step=0;step<12;step++){
      const lines=storyThread(step,lang,false)
      assert(lines&&lines.length===2&&lines.every(line=>line.trim().length>0))
      assert.equal(storyThread(step,lang,true),undefined)
    }
    for(const step of [-1,1.5,12])assert.equal(storyThread(step,lang,false),undefined)
  }
})