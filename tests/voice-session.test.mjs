import test from 'node:test'
import assert from 'node:assert/strict'
import {local,peer} from './local.mjs'
import {voiceContract} from './voice-contract.mjs'
import {parse} from '../server/protocol.ts'

test('combined audience and microphone protocol over Node WS',async t=>{
 const ctx=await local(t)
 await voiceContract(async(i,token)=>{
  const p=await peer(ctx,i,token)
  return Object.assign(p,{ws:p.socket})
 })
})
test('wire validation rejects unusable request numbers without removing legacy frames',()=>{
 for(const request of [0,-1,1.2,Number.MAX_SAFE_INTEGER+1,'1',null]){
  for(const type of ['openMic','listen','closeMic','mic']){
   const fields=type==='mic'?{audio:'AAAAAA=='}:{scope:'scope',...(type==='listen'?{on:true}:{})}
   assert.throws(()=>parse(JSON.stringify({type,...fields,request})),/INVALID_INPUT/)
  }
 }
 assert.equal(parse(JSON.stringify({type:'closeMic'})).type,'closeMic')
})