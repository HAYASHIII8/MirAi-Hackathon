// Offline integration only. Miniflare and its bundled workerd must already be available.
import {createRequire} from 'node:module'
import {mkdtempSync,readFileSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join,extname} from 'node:path'
import {createHash,randomBytes,randomUUID} from 'node:crypto'
import {once} from 'node:events'
import {setTimeout as delay} from 'node:timers/promises'
import {build} from 'esbuild'
import assert from 'node:assert/strict'
import {chromium} from 'playwright'
import {scheduled} from './clock.ts'
import {voiceContract} from './voice-contract.mjs'
import {WebSocket} from 'ws'
import {approach,route,wire,floor,gap,obstacles} from '../shared/path.ts'
const playtest=process.argv.includes('--playtest')
const tools=createRequire(new URL('../cloudflare/tools/package.json',import.meta.url))
let Miniflare,convertV4MiniflareOptions
try {
 ;({Miniflare,convertV4MiniflareOptions}=tools('miniflare'))
} catch(cause) {
 throw new Error('Run npm run setup:cloud with the project Node version first.',{cause})
}
const cfg=JSON.parse(readFileSync(playtest?'wrangler.playtest.jsonc':'wrangler.jsonc','utf8'))
const proxy=playtest?'cloudflare/playtest/public/_worker.js':'cloudflare/pages/_worker.js'
const proxyConfig=JSON.parse(readFileSync(playtest?'cloudflare/playtest/wrangler.jsonc':'cloudflare/pages/wrangler.jsonc','utf8'))
assert.equal(proxyConfig.services[0].service,cfg.name)
assert.equal(cfg.assets.run_worker_first,true)
assert.equal(cfg.durable_objects.bindings[0].class_name,'GameRoom')
// Only the local simulator translates the ephemeral loopback URL to the
// production HTTPS origin. The real Pages proxy and gate are exercised as-is.
const localBridge=`export default {fetch(r,env) {
 const u=new URL(r.url), origin='https://mirai-5l-play.pages.dev'
 const h=new Headers(r.headers)
 if(h.get('origin')===u.origin)h.set('origin',origin)
 h.set('host',new URL(origin).host)
 return env.PAGE.fetch(new Request(origin+u.pathname+u.search,{method:r.method,headers:h,body:r.body,redirect:'manual'}))
}}`
const key=randomBytes(24).toString('hex')
const dir=mkdtempSync(join(tmpdir(),'local-room-'))
const bundle=await build({entryPoints:[cfg.main],bundle:true,write:false,format:'esm',platform:'neutral',target:'es2022',external:['node:*']})
const assets=async req=>{
 const file=new URL(req.url).pathname
 const name=file==='/'?'index.html':file.slice(1)
 if(!/^(assets\/)?[\w.-]+$/.test(name))return new Response(null,{status:404})
 const types={'.html':'text/html','.css':'text/css','.js':'application/javascript','.png':'image/png','.woff2':'font/woff2','.svg':'image/svg+xml'}
 try{return new Response(readFileSync(join('dist',name)),{headers:{'Content-Type':types[extname(name)]||'text/plain'}})}
 catch{return new Response(null,{status:404})}
}
let mf,origin,cookie
const sockets=new Set()
const off=async()=>{
 for(const s of sockets)s.terminate()
 sockets.clear()
 await mf?.dispose()
 mf=undefined
}
// Bootstrap a separate, temporary legacy object. No import route in the shipped app.
const legacyToken=randomBytes(32).toString('base64url')
const legacyId=randomUUID()
const legacyMember={id:legacyId,digest:createHash('sha256').update(legacyToken).digest('hex'),
 profile:{name:'Legacy',country:'CN',target:'en',avatar:0,cat:0},code:'SAMPLE',x:50,y:72}
const seedModule=`
 export class GameRoom {
   constructor(state){this.state=state}
   async fetch(){
     const member=${JSON.stringify(legacyMember)}
     await this.state.storage.put('save',{version:1,members:[member],homes:[
       {code:member.code,members:[member.id],chapter:2,completed:[1],phase:'home',ready:[],rooms:{},inspected:{},placements:[]}
     ]})
     return new Response(null,{status:204})
   }
 }
 export default {fetch(){return new Response(null,{status:403})}}
`
const boot=async(secret=key,seed=false)=>{
 await off()
 const common={modules:true,compatibilityDate:cfg.compatibility_date,outboundService:()=>new Response(null,{status:403})}
 mf=new Miniflare(convertV4MiniflareOptions({cf:false,enableDevRegistry:false,host:'127.0.0.1',port:0,resourcePersistencePath:dir,workers:[
  ...(playtest?[{...common,name:'local',script:localBridge,serviceBindings:{PAGE:'edge'}}]:[]),
  {...common,name:'edge',script:readFileSync(proxy,'utf8'),serviceBindings:{WORKER:'app'}},
  {...common,name:'app',script:seed?seedModule:bundle.outputFiles[0].text,compatibilityFlags:cfg.compatibility_flags,
   durableObjects:{ROOM:{className:'GameRoom',useSQLite:true}},bindings:{MIRAI_ACCESS_PASSWORD:secret},
   serviceBindings:{ASSETS:assets}}
 ]}))
 origin=(await mf.ready).origin
 assert.equal(new URL(origin).hostname,'127.0.0.1')
}
const login=(p,headers={})=>fetch(origin+'/',{redirect:'manual',method:'POST',headers:{origin,...headers},body:new URLSearchParams({p})})
const auth=async()=>{
 const res=await login(key)
 assert.equal(res.status,303)
 cookie=res.headers.get('set-cookie').split(';')[0]
 assert.ok(cookie)
}
async function wait(ok,label){
 for(let i=0;i<300;i++){if(ok())return;await delay(10)}
 throw Error('Condition not met: '+label)
}
async function player(n,token){
 const ws=new WebSocket(origin.replace('http:','ws:')+'/ws',{origin,headers:{cookie}})
 sockets.add(ws)
 const log=[]
 const p={ws,log,send:(type,body={})=>ws.send(JSON.stringify({type,...body})),
  async barrier(){const count=log.length;p.send('ping');await wait(()=>log.slice(count).some(x=>x.type==='pong'),'pong')},
  async reject(type,body,code){const count=log.length;p.send(type,body);await p.barrier();assert(log.slice(count).some(m=>m.code===code),code)}}
 ws.on('upgrade',r=>{
   assert.equal(r.headers['x-mirai-protocol'],'motion-v1')
   if(playtest)assert.equal(r.headers['x-mirai-release'],'5L-Motion-R21-d2848d5')
 })
 ws.on('message',buf=>{
  const m=JSON.parse(buf.toString())
  if(m.type==='probe')p.send('read',{mark:m.mark})
  if(m.state)p.s=m.state
  if(m.token)p.token=m.token
  log.push(m)
 })
 await once(ws,'open')
 p.send('hello',{profile:{name:'Actor'+n,country:n%2?'GB':'CN',target:n%2?'zh':'en',avatar:0,cat:0},token})
 await wait(()=>p.s&&p.token,'identity')
 return p
}
async function inspect(p){
 const g=p.s,item=g.scene.items[0]
 let a=floor(g.players.find(x=>x.id===g.me))
 for(const b of route(a,approach(item),obstacles(g.phase,g.placements))){
  const steps=Math.ceil(gap(a,b)/9)
  for(let i=1;i<=steps;i++){
   await delay(180)
   p.send('move',{...wire({x:a.x+(b.x-a.x)*i/steps,y:a.y+(b.y-a.y)*i/steps}),walk:g.walk,halt:i===steps})
  }
  a=b
 }
 p.send('inspect',{id:item.id,walk:g.walk})
 await wait(()=>p.s.inspected.includes(item.id),'inspect '+g.phase)
}
const vote=p=>({voteRound:p.s.voteRound,revision:p.s.party.revision})
async function check(){
 await boot('',true)
 const namespace=await mf.getDurableObjectNamespace('ROOM','app')
 const initial=namespace.get(namespace.idFromName('mirai-global'))
 assert.equal((await initial.fetch(origin)).status,204)
 await boot('')
 assert.equal((await login(key)).status,503)
 if(playtest)assert.equal((await fetch(origin+'/')).status,503)
 await boot()
 assert.equal((await fetch(origin+'/pcm.js')).status,403)
 if(playtest)assert.equal((await fetch(origin+'/healthz')).status,403)
 assert.equal((await fetch(origin+'/ws')).status,403)
 assert.equal((await login('x',{origin:'https://invalid.example'})).status,403)
 assert.equal((await login('x')).status,401)
 await auth()
 assert.equal((await fetch(origin+'/ws',{headers:{origin:'https://invalid.example',cookie}})).status,403)
 console.log('PASS empty configuration, gate, origin and protected assets')
 const legacy=await player(0,legacyToken)
 assert.equal(legacy.s.me,legacyId)
 assert.equal(legacy.s.code,'SAMPLE')
 assert.equal(legacy.s.chapter,2)
 assert.deepEqual(legacy.s.souvenirs.map(m=>m.id),['ticket'])
 legacy.send('switchHome',{code:null})
 await wait(()=>legacy.s.phase==='lobby','legacy commit')
 await boot();await auth()
 const migrated=await player(0,legacyToken)
 assert.equal(migrated.s.phase,'lobby')
 assert(migrated.s.homes.some(h=>h.code==='SAMPLE'))
 console.log('PASS real SQLite DO migration from legacy save and cold reload')
 const browser=await chromium.launch({args:['--disable-background-networking']})
 try{
  const page=await browser.newPage({serviceWorkers:'block'})
  page.setDefaultTimeout(6000)
  await page.route('**/*',r=>new URL(r.request().url()).origin===origin?r.continue():r.abort())
  await page.goto(origin)
  await page.locator('input[name=p]').fill('wrong')
  const loginFailed=page.waitForResponse(r=>r.request().method()==='POST')
  await page.locator('form button').click()
  assert.equal((await loginFailed).status(),401)
  await page.locator('input[name=p]').fill(key)
  await page.locator('form button').click()
  await page.getByTestId('name').fill('Visitor')
  await page.getByTestId('enter').click()
  await page.locator('main[data-phase=lobby]').waitFor()
  await page.getByTestId('create').click()
  const room=await page.getByTestId('room-code').innerText()
  const other=await browser.newPage({serviceWorkers:'block'})
  await other.route('**/*',r=>new URL(r.request().url()).origin===origin?r.continue():r.abort())
  await other.goto(origin)
  await other.locator('input[name=p]').fill(key)
  await other.locator('form button').click()
  await other.getByTestId('name').fill('Guest')
  await other.getByTestId('enter').click()
  await other.getByTestId('code').fill(room.trim())
  await other.getByTestId('join').click()
  await other.getByTestId('chat').fill('Where do we start?')
  await other.getByTestId('send').click()
  await page.locator('.log').getByText('Where do we start?',{exact:true}).waitFor()
  console.log('PASS two browser contexts -> Pages -> login -> assets -> socket -> home and text')
 }finally{await browser.close()}
 await voiceContract(player)
 let [a,b,c,d]=await Promise.all([0,1,2,3].map(n=>player(n)))
 a.send('create');await wait(()=>a.s.code,'create')
 const code=a.s.code
 for(const p of [b,c]){p.send('join',{code});await wait(()=>p.s.code===code,'join')}
 await a.barrier()
 a.send('chat',{text:'just-two',to:b.s.me})
 await wait(()=>b.s.messages.some(m=>m.text==='just-two'),'dm')
 await c.barrier()
 assert(!JSON.stringify([c.log,d.log]).includes('just-two'))
 await a.reject('chat',{text:'attachment',file:'picture'},'IMAGE_FORBIDDEN')
 const audio=Buffer.alloc(320,7).toString('base64')
 await a.reject('mic',{audio},'MIC_CLOSED')
 b.send('listen',{on:true,scope:b.s.hearing.scope})
 await wait(()=>a.s.hearing.listeners.length===1,'listen')
 a.send('openMic',{scope:a.s.hearing.scope})
 await wait(()=>a.log.some(x=>x.type==='armed'),'mic enabled')
 const grant=a.log.find(x=>x.type==='armed').grant
 a.send('mic',{grant,audio})
 await wait(()=>b.log.some(x=>x.type==='mic'&&x.audio===audio),'synthetic frame')
 c.send('listen',{on:true,scope:c.s.hearing.scope})
 await wait(()=>a.s.hearing.listeners.length===2,'audience changed')
 await a.reject('mic',{grant,audio},'MIC_CLOSED')
 assert(!c.log.some(x=>x.type==='mic'))
 a.send('voice',{nonce:'sample-note',channel:a.s.channel,recipients:a.s.hearing.recipients,audio})
 await wait(()=>b.s.messages.some(m=>m.voice),'voice')
 const clip=b.s.messages.find(m=>m.voice).id
 b.send('replay',{id:clip})
 await wait(()=>b.log.some(m=>m.audio===audio&&m.type==='voice'),'replay')
 a.send('recall',{id:clip});await a.barrier()
 await b.reject('replay',{id:clip},'UNAVAILABLE')
 console.log('PASS four synthetic identities: private recipients, audio authority and recall')
 c.send('switchHome',{code:null});await wait(()=>!c.s.code,'return to lobby')
 for(const p of [a,b])p.send('ready',{ready:true})
 await wait(()=>a.s.prepared.length===2,'ready')
 a.send('start',{mode:'quick'})
 await wait(()=>[a,b].every(p=>p.s.phase==='station'),'station')
 await Promise.all([a,b].map(inspect))
 a.send('split')
 await wait(()=>[a,b].every(p=>p.s.phase==='split'),'split')
 assert(!a.s.scene.items[0].text)
 await inspect(a)
 assert(!a.s.voteRound)
 await a.reject('reunite',{revision:a.s.party.revision},'WAIT_DISCOVERY')
 assert(!JSON.stringify(b.s).includes(a.s.scene.items[0].text))
 await inspect(b);await wait(()=>a.s.voteRound,'ballot')
 const old=vote(b)
 a.send('reunite',vote(a));await wait(()=>b.s.ready.includes(a.s.me),'first vote')
 const me=a.s.players.find(x=>x.id===a.s.me)
 const tokens=[a.token,b.token]
 await boot();await auth()
 ;[a,b]=await Promise.all(tokens.map((s,i)=>player(i,s)))
 assert.equal(a.s.code,code)
 assert.equal(a.s.me,me.id)
 const now=a.s.players.find(x=>x.id===me.id)
 assert(Math.hypot(me.x-now.x,me.y-now.y)<0.01)
 assert.deepEqual(b.s.ready,[a.s.me])
 await b.reject('reunite',old,'STALE_STEP')
 b.send('reunite',vote(b))
 await wait(()=>a.s.phase==='reunion','reunion')
 assert(a.s.answerRound&&!a.s.voteRound)
 await a.reject('answer',{answer:scheduled(1),revision:a.s.party.revision,answerRound:b.s.answerRound},'STALE_STEP')
 a.send('answer',{answer:scheduled(1),revision:a.s.party.revision,answerRound:a.s.answerRound})
 await wait(()=>b.s.phase==='solved','agreement')
 assert.equal(b.s.souvenirs.length,1)
 console.log('PASS cold restart retains identity, position, investigation and vote; stale ticket denied')
 const n=a.log.length
 for(let i=0;i<10;i++)a.send('chat',{text:'sample'+i})
 await wait(()=>a.log.slice(n).some(m=>m.code==='RATE_LIMIT'),'chat budget')
 // Start a clean rate window: the playtest counts successful sign-ins too.
 if(playtest)await boot()
 for(let i=0;i<60;i++)assert.equal((await login('x')).status,401)
 assert.equal((await login('x')).status,429)
 console.log('PASS WebSocket and gate budgets')
}
try{await check()}finally{await off();rmSync(dir,{recursive:true,force:true})}
