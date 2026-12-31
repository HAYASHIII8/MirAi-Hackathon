import {walkTo,motionClock} from './walk.ts'
import {buildServer} from '../server/index.ts'
import {mkdtempSync,mkdirSync,rmSync} from 'node:fs'
import {once} from 'node:events'
import {resolve} from 'node:path'
import {setTimeout as delay} from 'node:timers/promises'
import {WebSocket} from 'ws'

export async function local(t){
  mkdirSync('tests/.tmp',{recursive:true})
  const dir=mkdtempSync(resolve('tests/.tmp/run-'))
  let app
  async function stop(){
    for(const ws of app.wss.clients) ws.terminate()
    app.wss.close()
    await new Promise(r=>app.server.close(r))
  }
  async function start(){
    app=buildServer(dir,undefined,motionClock())
    app.server.listen(0,'127.0.0.1')
    await once(app.server,'listening')
    return 'http://127.0.0.1:'+app.server.address().port
  }
  const ctx={dir,get wss(){return app.wss},url:await start(),async restart(){await stop();ctx.url=await start()}}
  t.after(async()=>{await stop();rmSync(dir,{recursive:true,force:true})})
  return ctx
}
export async function peer(ctx,i,token,country='CN',target='en'){
  const socket=new WebSocket(ctx.url.replace('http','ws')+'/ws')
  const log=[]
  socket.on('message',raw=>log.push(JSON.parse(raw.toString())))
  await once(socket,'open')
  const p={socket,log,get s(){return log.findLast(x=>x.state)?.state},
    async inspect(id){
      await walkTo(p.s,id,p.send)
      p.send('inspect',{id,walk:p.s.walk})
      await p.until(s=>s.inspected.includes(id))
    },
    send(type,data={}){socket.send(JSON.stringify({type,
      revision:['reunite','answer','activate'].includes(type)?p.s?.party?.revision:undefined,
      answerRound:type==='answer'?p.s?.answerRound:undefined,
      voteRound:type==='reunite'?p.s?.voteRound:undefined,...data}))},
    async until(fn,label='update'){
      for(let j=0;j<300;j++){
        if(fn(p.s,log)) return p.s
        await delay(10)
      }
      throw Error(label+' timed out: '+p.s?.phase+' '+log.filter(x=>x.code).map(x=>x.code))
    },
    phase(name){return p.until(s=>s?.phase===name,name)},
    async reject(type,data,code){
      const n=log.length
      if(type==='binary') socket.send(Buffer.from([137,80,78,71]))
      else p.send(type,data)
      await p.until(()=>log.slice(n).some(x=>x.type==='error'&&x.code===code),code)
    }}
  p.send('hello',{token,profile:{country,target,name:'QA'+i,cat:i%4,avatar:i%4}})
  await p.until(s=>s,'hello')
  p.token=log.find(x=>x.type==='welcome').token
  return p
}
export async function team(ctx,profiles,match=false){
  const all=await Promise.all(profiles.map(([c,l],i)=>peer(ctx,i,undefined,c,l)))
  if(match) for(const p of all) p.send('match',{size:all.length})
  else{
    all[0].send('create')
    await all[0].phase('home')
    for(const p of all.slice(1)){p.send('join',{code:all[0].s.code});await p.phase('home')}
  }
  await Promise.all(all.map(p=>p.until(s=>s.phase==='home'&&s.players.length===all.length,'team')))
  return all
}

export async function readyTeam(crew){
 for(const p of crew)p.send('ready',{ready:true})
 await Promise.all(crew.map(p=>p.until(s=>crew.every(q=>s.prepared.includes(q.s.me)))))
}
export async function inspectStation(crew){
 await Promise.all(crew.map(p=>p.inspect('sign')))
 await Promise.all(crew.map(p=>p.until(s=>s.discovered===crew.length)))
}
