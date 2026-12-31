import assert from 'node:assert/strict'
import {once} from 'node:events'
import {setTimeout as pause} from 'node:timers/promises'

// Run identical wire assertions on both transports. Only synthetic PCM enters the fixture.
export async function voiceContract(connect){
 const members=[]
 async function add(n,token){
  const p=await connect(n,token)
  members[n]=p
  return p
 }
 const wait=async(ok,what)=>{
  for(let i=0;i<300;i++){if(ok())return;await pause(10)}
  throw Error('Missing '+what)
 }
 const barrier=async p=>{
  const start=p.log.length
  p.send('ping')
  await wait(()=>p.log.slice(start).some(m=>m.type==='pong'),'ordered reply')
 }
 const sync=()=>Promise.all(members.map(barrier))
 const events=(p,type)=>p.log.filter(m=>m.type===type)
 const command=async(p,type,data,denied)=>{
  const start=p.log.length
  p.send(type,data)
  await barrier(p)
  const batch=p.log.slice(start)
  const errors=batch.filter(m=>m.type==='error')
  assert.deepEqual(errors.map(m=>m.code),denied?[denied]:[],type)
  if(denied&&data.request!==undefined){
   assert.equal(errors[0].voiceCommand,type)
   assert.equal(errors[0].request,data.request)
  }
  return batch
 }
 const audio=Buffer.alloc(640,21).toString('base64')
 let a,b,c,d
 const speak=async(auth,targets,denied)=>{
  const counts=members.map(p=>events(p,'mic').length)
  await command(a,'mic',{audio,...auth},denied)
  await Promise.all(members.slice(1).map(barrier))
  for(const [i,p] of members.entries()){
   const frames=events(p,'mic')
   assert.equal(frames.length-counts[i],Number(targets.includes(p)),'exact recipient set')
   if(targets.includes(p)){
    const m=frames.at(-1)
    assert(m.from===a.s.me&&m.audio===audio&&m.ticket&&m.ticket===p.s.hearing.ticket)
   }
  }
 }
 const denied=auth=>speak(auth,[],'MIC_CLOSED')
 const arm=async request=>{
  const scope=a.s.hearing.scope
  const batch=await command(a,'openMic',{scope,request})
  const approvals=batch.filter(m=>m.type==='armed')
  assert.equal(approvals.length,1)
  const m=approvals[0]
  assert(m.scope===scope&&m.request===request&&m.grant)
  return {grant:m.grant,request}
 }
 const subscription=(p,request,on=true)=>({on,request,scope:p.s.hearing.listenScope})
 const listen=async(p,request)=>{
  await command(p,'listen',subscription(p,request))
  assert(p.s.hearing.ticket&&p.s.hearing.listenRequest===request)
  await barrier(a)
 }
 try{
  ;[a,b,c,d]=await Promise.all([0,1,2,3].map(i=>add(i)))
  await command(a,'create',{})
  const code=a.s.code
  for(const p of [b,c])await command(p,'join',{code})
  await sync()
  assert(b.s.hearing.listenScope&&c.s.hearing.listenScope)
  const legacy=c.s.hearing.scope
  const br=subscription(b,1),cr=subscription(c,1)
  // Both clicks come from the same roster, before any receipt.
  b.send('listen',br);c.send('listen',cr)
  await wait(()=>a.s.hearing.listeners.length===2,'two listeners')
  await sync()
  for(const [p,x] of [[b,br],[c,cr]]){
   assert(p.s.hearing.ticket&&p.s.hearing.listenRequest===x.request)
   assert(p.s.hearing.listenScope===x.scope)
  }
  await command(c,'listen',{scope:legacy,on:true},'AUDIENCE_CHANGED')
  const initial=await arm(1)
  await speak(initial,[b,c])
  await denied({grant:initial.grant})
  await denied({...initial,request:2})
  await command(a,'closeMic',{scope:a.s.hearing.scope,request:1})
  await denied(initial)
  const scope=a.s.hearing.scope
  await command(a,'closeMic',{scope,request:2})
  assert(!(await command(a,'openMic',{scope,request:2})).some(m=>m.type==='armed'))
  const second=await arm(3)
  await command(a,'closeMic',{scope,request:1})
  assert(!(await command(a,'openMic',{scope,request:3})).some(m=>m.type==='armed'))
  await speak(second,[b,c])
  await command(c,'listen',subscription(c,3,false))
  await command(c,'listen',subscription(c,2))
  assert(!c.s.hearing.ticket)
  await barrier(a);await denied(second)
  const third=await arm(4)
  await speak(third,[b])
  await listen(c,4);await denied(third)
  await command(a,'openMic',{scope,request:5},'AUDIENCE_CHANGED')
  console.log('PASS concurrent listens, correlated approvals, stale grants and out-of-order closes')
  // Pace the transport so the authorization checks exercise their own budgets.
  await pause(1050)
  const oldListen=subscription(b,6),oldScope=a.s.hearing.scope
  const beforeJoin=await arm(6)
  const note={channel:a.s.channel,nonce:'voice-sample-1',recipients:a.s.hearing.recipients,audio}
  await command(a,'chat',{to:b.s.me,text:'Only the two of us'})
  await command(a,'voice',note)
  await sync()
  const id=b.s.messages.find(m=>m.voice).id
  assert(!c.s.messages.some(m=>m.text==='Only the two of us'))
  assert(!events(b,'voice').length)
  await command(d,'join',{code});await sync()
  assert(!d.s.messages.some(m=>m.id===id||m.text==='Only the two of us'))
  await command(d,'replay',{id},'UNAVAILABLE')
  await command(a,'voice',{...note,nonce:'voice-sample-2'},'AUDIENCE_CHANGED')
  await command(b,'listen',oldListen,'AUDIENCE_CHANGED')
  await command(b,'listen',{...oldListen,on:false,request:7})
  assert(!b.s.hearing.ticket)
  await listen(d,1)
  await denied(beforeJoin)
  await command(a,'openMic',{scope:oldScope,request:7},'AUDIENCE_CHANGED')
  const current=await arm(8)
  await speak(current,[c,d])
  const oldD=subscription(d,2)
  await command(d,'switchHome',{code:null})
  await command(d,'create',{})
  assert(!d.s.hearing.ticket)
  await command(d,'listen',oldD,'AUDIENCE_CHANGED')
  await command(d,'switchHome',{code})
  await listen(d,3)
  await denied(current)
  const beforeDrop=await arm(9)
  await speak(beforeDrop,[c,d])
  const returning=d.token
  const closed=once(d.ws,'close')
  d.ws.close();await closed
  await wait(()=>a.s.hearing.listeners.length===1,'detach')
  d=await add(3,returning)
  assert(!d.s.hearing.ticket)
  await listen(d,1)
  await denied(beforeDrop)
  const beforeTakeover=await arm(10)
  const closing=once(c.ws,'close')
  c=await add(2,c.token)
  assert.equal((await closing)[0],4001)
  assert(!c.s.hearing.ticket)
  await listen(c,1)
  await denied(beforeTakeover)
  await speak(await arm(11),[c,d])
  assert((await command(b,'replay',{id})).some(m=>m.type==='voice'&&m.audio===audio))
  await command(b,'recall',{id},'UNAUTHORIZED')
  await command(a,'recall',{id})
  await command(b,'replay',{id},'UNAVAILABLE')
  const prior=await arm(12)
  await command(a,'switchHome',{code:null})
  await command(a,'switchHome',{code});await sync()
  await denied(prior)
  const last=await arm(13)
  const token=a.token
  const disconnected=once(a.ws,'close')
  a.ws.close();await disconnected
  a=await add(0,token)
  await sync()
  await denied(last)
  await speak(await arm(1),[c,d])
  assert(!a.log.some(m=>m.code==='RATE_LIMIT'))
  console.log('PASS new audience, channel switch, disconnect, same identity, private history and recall')
 }finally{
  for(const p of members)p?.ws.terminate()
 }
}