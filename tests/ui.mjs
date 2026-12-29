import {local} from './local.mjs'
import test from 'node:test'
import assert from 'node:assert/strict'
import {chromium} from 'playwright'
import {build,preview} from 'vite'
import {resolve} from 'node:path'
import {setTimeout as delay} from 'node:timers/promises'
test('two isolated Chromium contexts via Vite preview',async t=>{
  const ctx=await local(t)
  process.env.PORT=new URL(ctx.url).port
  process.env.WEB_PORT='15927'
  const cfg={...(await import('../vite.config.ts')).default,configFile:false,cacheDir:resolve(ctx.dir,'cache'),logLevel:'error'}
  cfg.build.outDir=resolve(ctx.dir,'ui')
  const result=await build(cfg)
  for(const chunk of result.output) if(chunk.code) assert.ok(!/二十五分钟|was due to leave at 9:40|answerMinutes/.test(chunk.code),'private content bundled')
  console.log('isolated build OK')
  cfg.preview.strictPort=false
  const app=await preview(cfg)
  const browser=await chromium.launch({channel:'chromium',args:['--disable-background-networking','--use-fake-device-for-media-stream']})
  try{
    const url='http://127.0.0.1:'+app.httpServer.address().port
    const field=(p,id)=>p.getByTestId(id)
    const click=(p,id)=>field(p,id).click()
    const pages=await Promise.all(['en','zh'].map(async(l,i)=>{
      const c=await browser.newContext({permissions:i?['microphone']:[],viewport:{width:1360,height:920}})
      await c.route('**/*',r=>r.request().url().startsWith(url+'/')?r.continue():r.abort())
      if(i&&process.env.QA_DUPLICATE) await c.addInitScript(()=>Object.defineProperty(navigator,'locks',{value:undefined}))
      const p=await c.newPage()
      p.setDefaultTimeout(4000);p.on('console',m=>{if(m.type()==='error')console.log(m.text().slice(0,120))})
      p.sent=[];p.states=[];p.received=[]
      p.on('websocket',ws=>{
        ws.on('framesent',f=>p.sent.push(JSON.parse(f.payload).type))
        ws.on('framereceived',f=>{const m=JSON.parse(f.payload);p.received.push(m.type);if(m.state)p.states.push(m.state);if(m.code)console.log('server',m.code)})
      })
      await p.goto(url)
      await field(p,'name').fill('Player'+i)
      await field(p,'country').selectOption(i?'GB':'CN')
      await field(p,'target').selectOption(l)
      await click(p,'avatar-'+i)
      await click(p,'cat-'+i)
      if(!i&&process.env.QA_DUPLICATE) await field(p,'remember').check()
      await click(p,'enter')
      return p
    }))
    const [a,b]=pages
    async function phase(name){
      await Promise.all(pages.map(p=>p.locator('main[data-phase="'+name+'"]').waitFor()))
      console.log('both',name)
    }
    await phase('lobby')
    assert.notEqual(a.states.at(-1).me,b.states.at(-1).me)
    await click(a,'create')
    await field(b,'code').fill(await field(a,'room-code').innerText())
    await click(b,'join')
    await phase('home')
    await field(a,'mode').selectOption('quick')
    await click(a,'start')
    await phase('station')
    const inspect=p=>click(p,'item-'+p.states.at(-1).scene.items[0].id)
    await Promise.all(pages.map(inspect))
    await click(a,'split')
    await phase('split')
    await Promise.all(pages.map(inspect))
    await click(a,'hint')
    await field(a,'hint-text').waitFor()
    assert.equal(await field(b,'hint-text').count(),0)
    await field(a,'chat').fill('data:image/png;base64,AA==')
    await click(a,'send')
    await field(a,'chat').evaluate(el=>{
      for(const type of ['paste','drop']){
        const data=new DataTransfer()
        data.items.add(new File(['test'],'qa.png',{type:'image/png'}))
        const e=type==='paste'?new ClipboardEvent(type,{clipboardData:data,bubbles:true,cancelable:true}):new DragEvent(type,{dataTransfer:data,bubbles:true,cancelable:true})
        if(el.dispatchEvent(e))throw Error(type+' not prevented')
      }
    })
    await click(a,'mic')
    await delay(350)
    assert.ok(!a.sent.some(x=>['mic','chat','image','attachment'].includes(x)))
    await field(a,'chat').fill('QA hello')
    await click(a,'send')
    await b.getByText('QA hello',{exact:false}).first().waitFor()
    await a.getByText(/Mic unavailable/).first().waitFor()
    await b.context().grantPermissions(['microphone'],{origin:url})
    for(const type of ['voice','mic']){
      await click(b,type)
      await delay(1300)
      console.log(type,await field(b,type).getAttribute('aria-pressed'),await b.getByText(/无法开启/).count(),b.sent.slice(-4))
      await click(b,type)
      await delay(200)
      assert.ok(a.received.includes(type),'fake '+type+' delivered')
    }
    console.log('blocked permission and synthetic voice/mic OK')
    await b.reload()
    await phase('split')
    await Promise.all(pages.map(p=>click(p,'reunite')))
    await phase('reunion')
    await field(a,'answer').fill('2205')
    await click(a,'submit')
    await phase('solved')
    await click(a,'home')
    await phase('home')
    await click(a,'place-ticket')
    await field(a,'scene').click({position:{x:65,y:82}})
    for(let i=0;i<40&&!b.states.at(-1).placements.length;i++)await delay(50)
    assert.ok(b.states.at(-1).placements.some(x=>x.id==='ticket'))
    console.log('ticket synced')
    if(process.env.QA_STORY){
      const codes='37 16 2205 42 43 13 2016 08 94 56 18 12'.split(' ')
      for(const [step,code] of codes.entries()){
        await delay(380)
        if(step%3===0){
          await field(a,'mode').selectOption('story')
          await click(a,'start')
          await phase('station')
          await click(b,'split')
        }
        await phase('split')
        await Promise.all(pages.map(async p=>{
          const s=p.states.at(-1)
          assert.equal(s.story.step,step)
          for(const item of s.scene.items) await click(p,'item-'+item.id)
          const icon=s.scene.items.find(x=>x.id==='switch').text
          await click(p,'activate-'+s.story.buttons.indexOf(icon))
          await click(p,'reunite')
        }))
        await phase('reunion')
        await field(a,'answer').fill(code)
        if(step===11) await field(a,'ending').selectOption('station')
        await click(a,'submit')
        if(step%3===2){
          await phase('solved')
          if(step===11) assert.match(a.states.at(-1).story.ending,/station/i)
          await click(b,'home')
          await phase('home')
        }
      }
    }
    if(process.env.QA_DUPLICATE){
      let hellos=0
      ctx.wss.on('connection',ws=>ws.on('message',raw=>{if(JSON.parse(raw.toString()).type==='hello')hellos++}))
      async function duplicate(original,locked){
        const id=original.states.at(-1).me
        const before=hellos
        assert.equal(await original.evaluate(()=>!!navigator.locks),locked)
        const popup=original.waitForEvent('popup')
        await original.evaluate(()=>{window.open(location.href)})
        const copy=await popup
        const [active,inactive]=locked?[original,copy]:[copy,original]
        await field(inactive,'name').waitFor({timeout:5000})
        await active.locator('main[data-phase="home"]').waitFor({timeout:5000})
        await delay(2000)
        assert.equal(hellos-before,locked?0:1,'unexpected hello count')
        assert.equal(ctx.wss.clients.size,2)
        assert.equal(await active.evaluate(()=>JSON.parse(sessionStorage.getItem('identity'))),id)
        assert.ok(await inactive.locator('main[data-phase="setup"]').isVisible())
        assert.ok(await inactive.evaluate(()=>!sessionStorage.getItem('token')&&!sessionStorage.getItem('identity')))
        assert.ok(await active.locator('main[data-phase="home"]').isVisible())
        console.log(locked?'Web Locks: original retained, no hello':'4001 fallback: copy retained, one hello')
        return inactive
      }
      const copy=await duplicate(a,true)
      await duplicate(b,false)
      await a.close()
      await field(copy,'restore').click()
      await copy.locator('main[data-phase="home"]').waitFor()
      assert.equal(await copy.evaluate(()=>JSON.parse(sessionStorage.getItem('identity'))),a.states.at(-1).me)
      assert.equal(ctx.wss.clients.size,2)
      console.log('remember + close + restore OK')
    }
  }finally{await browser.close();app.httpServer.closeAllConnections();app.httpServer.close()}
})
