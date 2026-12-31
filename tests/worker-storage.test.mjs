import test from 'node:test'
import assert from 'node:assert/strict'
import {DatabaseSync} from 'node:sqlite'
import {loadCheckpoint} from '../worker/cloud-checkpoint.mjs'
import {History,VOICE_TTL} from '../server/history.ts'
import {Flow} from '../server/flow.ts'

function storage(t,save){
 const db=new DatabaseSync(':memory:')
 t.after(()=>db.close())
 return {
  sql:{exec:(q,...a)=>db.prepare(q).all(...a)},
  async get(k){assert.equal(k,'save');return structuredClone(save)},
  transactionSync(fn){
   db.exec('BEGIN')
   try{fn(); db.exec('COMMIT')}catch(err){db.exec('ROLLBACK');throw err}
  }
 }
}
test('legacy v1 migration is atomic, never reimports stale state or shares a namespace',async t=>{
 const code='SAMPLE'
 const v1={version:1,members:[{id:'a',code}],homes:[{code,members:['a'],phase:'home',chapter:2,rooms:{},inspected:{},ready:[],completed:[1]}]}
 const s=storage(t,v1)
 const first=await loadCheckpoint(s)
 assert.deepEqual(first.homes.get(code).gifts,['ticket'])
 assert.equal(first.homes.get(code).runs['quick:a'].chapter,2)
 assert.deepEqual(first.homes.get(code).prepared,[])
 const atomic=s.transactionSync
 s.transactionSync=fn=>atomic(()=>{fn();throw Error('rollback')})
 assert.throws(()=>first.commit(),/rollback/)
 assert.equal(s.sql.exec('SELECT count(*) AS n FROM game_records')[0].n,0)
 s.transactionSync=atomic
 first.commit()
 const current=await loadCheckpoint(s)
 current.members.get('a').x=32
 current.commit()
 assert.equal((await loadCheckpoint(s)).members.get('a').x,32)
 assert.equal(v1.members[0].x,undefined)
 assert.equal((await loadCheckpoint(storage(t))).members.size,0)
 current.members.clear();current.homes.clear();current.commit()
 assert.equal((await loadCheckpoint(s)).members.size,0)
 s.sql.exec("UPDATE game_records SET value='other' WHERE kind='schema'")
 await assert.rejects(loadCheckpoint(s),/Unsupported/)
 await assert.rejects(loadCheckpoint(storage(t,{version:99})),/Unsupported/)
 const partial=storage(t,v1)
 const imported=await loadCheckpoint(partial)
 imported.commit()
 partial.sql.exec("UPDATE game_records SET id='changed' WHERE kind='members'")
 await assert.rejects(loadCheckpoint(partial),/mismatch/)
 partial.sql.exec("DELETE FROM game_records WHERE kind='schema'")
 await assert.rejects(loadCheckpoint(partial),/Missing record version/)
})
test('scheduled expiry erases stored sample and audience at the original deadline',t=>{
 t.mock.timers.enable({apis:['Date'],now:100000000})
 const s=storage(t)
 const open=()=>new History(s.sql.exec,s.transactionSync)
 const h=open()
 const entry={id:'clip',from:'a',text:'',name:'fixture',at:Date.now(),voice:8}
 h.append('room',['a','b'],entry,'sample-id','AAAAAAAA')
 let due
 h.schedule=n=>due=n;h.wake()
 assert.equal(due,entry.at+VOICE_TTL)
 t.mock.timers.tick(VOICE_TTL-1)
 assert.equal(open().list('room','b').length,1)
 t.mock.timers.tick(1)
 assert.deepEqual(open().list('room','b'),[])
 assert.equal(s.sql.exec('SELECT count(*) AS n FROM chats WHERE pcm IS NOT NULL OR audience IS NOT NULL OR entry IS NOT NULL')[0].n,0)
})
test('flow drops saturated microphone frames, resumes on valid ack and closes a stalled peer',async()=>{
 const flow=new Flow(),log=[]
 let closed=0
 const emit=(msg,n=0)=>flow.send(msg,true,n,raw=>log.push(JSON.parse(raw)),()=>closed++)
 emit({type:'mic'},140000)
 assert.equal(log.length,0)
 emit({type:'state',sample:'a'.repeat(130000)})
 const mark=log.at(-1).mark
 assert(mark>0)
 flow.receive(mark-1);emit({type:'mic'})
 assert.equal(log.length,2)
 flow.receive(mark);emit({type:'mic'})
 assert.equal(log.at(-1).type,'mic')
 emit({type:'state'},1000001)
 await Promise.resolve()
 assert.equal(closed,1)
})