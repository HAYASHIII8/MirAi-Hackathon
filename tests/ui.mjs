import {scheduled} from './clock.ts'
import {local} from './local.mjs'
import test from 'node:test'
import {story} from '../content/story.ts'
import assert from 'node:assert/strict'
import {chromium} from 'playwright'
import {build,preview} from 'vite'
import {resolve} from 'node:path'
import {setTimeout as delay} from 'node:timers/promises'
test('two isolated Chromium contexts via Vite preview',async t=>{
  const ctx=await local(t)
  // Hold exactly one genuine approval on the local test transport.
  let deferApproval=false,release
  ctx.wss.on('connection',socket=>{
    const send=socket.send.bind(socket)
    socket.send=(data,...rest)=>{
      if(deferApproval&&JSON.parse(data).type==='armed'){
        deferApproval=false
        release=()=>send(data,...rest)
        return
      }
      return send(data,...rest)
    }
  })
  process.env.PORT=new URL(ctx.url).port
  process.env.WEB_PORT='0'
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
      await c.addInitScript(()=>{
        const capture=navigator.mediaDevices.getUserMedia.bind(navigator.mediaDevices)
        window.captureAttempts=0
        navigator.mediaDevices.getUserMedia=(constraints)=>{
          window.captureAttempts++
          return capture(constraints)
        }
      })
      const p=await c.newPage()
      p.setDefaultTimeout(4000);p.on('console',m=>{if(m.type()==='error')console.log(m.text().slice(0,120))})
      p.sent=[];p.states=[];p.received=[];p.voiceFrames=[]
      p.on('websocket',ws=>{
        ws.on('framesent',f=>{
          const m=JSON.parse(f.payload)
          p.sent.push(m.type)
          if(['listen','openMic','closeMic','mic'].includes(m.type))
            p.voiceFrames.push({type:m.type,request:m.request,scope:m.scope,hasGrant:!!m.grant})
        })
        ws.on('framereceived',f=>{const m=JSON.parse(f.payload);p.received.push(m.type);if(m.state)p.states.push(m.state);if(m.code)console.log('server',m.code)})
      })
      await p.goto(url)
      await field(p,'ui').selectOption(l)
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
    await click(a,'cases')
    await field(a,'case-close').waitFor()
    assert(await a.locator('[data-testid^=case-group-]').count()>=4)
    await click(a,'case-close')
    await field(a,'mode').selectOption('quick')
    await Promise.all(pages.map(p=>click(p,'ready')))
    await click(a,'start')
    await phase('station')
    const markBefore=a.sent.filter(t=>t==='move'||t==='inspect').length
    await click(a,'motion-find')
    await a.locator('[data-testid=item-sign][data-motion=pin]').waitFor()
    assert.equal(a.sent.filter(t=>t==='move'||t==='inspect').length,markBefore)
    assert.equal((await field(a,'item-sign').getAttribute('aria-pressed')),'false')
    const inspect=async p=>{
      const id=p.states.at(-1).scene.items[0].id
      await click(p,'item-'+id)
      assert.equal(await p.locator('#found-'+id).count(),0)
      const action=p.locator('[data-testid=interact][data-target="'+id+'"]')
      await action.waitFor()
      const reads=()=>p.sent.filter(t=>t==='inspect').length
      const before=reads()
      if(p===a){
        const locate=field(p,'motion-find')
        if((await locate.getAttribute('aria-pressed'))!=='true') await locate.click()
        assert.equal(await locate.getAttribute('aria-pressed'),'true')
        await locate.click()
        assert.equal(await locate.getAttribute('aria-pressed'),'false')
        assert.equal(reads(),before)
        await p.keyboard.press('e')
      }else await action.click()
      await p.locator('#found-'+id).waitFor({timeout:4000})
      assert.equal(reads(),before+1)
    }
    await Promise.all(pages.map(inspect))
    await click(a,'split')
    await phase('split')
    await inspect(a)
    for(const p of pages)assert.equal(await field(p,'reunite').count(),0)
    await inspect(b)
    await Promise.all(pages.map(p=>field(p,'reunite').waitFor()))
    await click(a,'hint')
    await field(a,'hint-text').waitFor()
    await click(a,'coach-close')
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
    assert(await field(a,'mic').isDisabled())
    const roster=b.states.at(-1).hearing.listenScope
    await click(b,'listen')
    await b.locator('[data-testid=listen][aria-pressed=true]').waitFor()
    const sub=b.voiceFrames.find(m=>m.type==='listen')
    assert(sub.scope===roster&&Number.isSafeInteger(sub.request)&&sub.request===b.states.at(-1).hearing.listenRequest)
    assert.equal(await b.evaluate(()=>window.captureAttempts),0)
    await click(a,'mic')
    await delay(350)
    assert.ok(!a.sent.some(x=>['mic','chat','image','attachment'].includes(x)))
    await field(a,'chat').fill('QA hello')
    await click(a,'send')
    await b.getByText('QA hello',{exact:false}).first().waitFor()
    await a.getByText(/Mic unavailable/).first().waitFor()
    await b.context().grantPermissions(['microphone'],{origin:url})
    await click(a,'listen')
    await click(b,'voice')
    await b.locator('[data-testid=voice][aria-pressed=true]').waitFor()
    await delay(700) // collect nonempty synthetic PCM
    await click(b,'voice')
    assert(!a.received.includes('voice'))
    await click(b,'voice-send')
    await a.locator('.log button').filter({hasText:'▶'}).first().click()
    const received=async type=>{
      for(let i=0;i<80&&!a.received.includes(type);i++)await delay(25)
      assert(a.received.includes(type),'synthetic '+type+' delivered')
    }
    await received('voice')
    const count=await b.evaluate(()=>window.captureAttempts)
    const armedBefore=b.received.filter(m=>m==='armed').length
    deferApproval=true
    await click(b,'mic')
    for(let i=0;i<80&&!release;i++)await delay(25)
    assert.equal(typeof release,'function')
    assert.equal(await field(b,'mic').getAttribute('aria-busy'),'true')
    assert.equal(await b.evaluate(()=>window.captureAttempts),count)
    await click(b,'mic')
    await b.locator('[data-testid=mic][aria-pressed=false]').waitFor()
    release()
    for(let i=0;i<80&&b.received.filter(m=>m==='armed').length===armedBefore;i++)await delay(25)
    assert.equal(b.received.filter(m=>m==='armed').length,armedBefore+1)
    assert.equal(await b.evaluate(()=>window.captureAttempts),count)
    assert(!a.received.includes('mic'))
    await click(b,'mic');await received('mic');await click(b,'mic')
    await b.locator('[data-testid=mic][aria-pressed=false]').waitFor()
    const opens=b.voiceFrames.filter(m=>m.type==='openMic')
    const closes=b.voiceFrames.filter(m=>m.type==='closeMic')
    assert.equal(opens.length,2)
    assert(opens[0].request<opens[1].request)
    assert.deepEqual(closes.map(m=>m.request),opens.map(m=>m.request))
    assert(b.voiceFrames.filter(m=>m.type==='mic').every(m=>m.hasGrant&&m.request===opens[1].request))
    assert.equal(await b.evaluate(()=>window.captureAttempts),count+1)
    console.log('blocked permission and synthetic voice/mic OK')
    await b.reload()
    await phase('split')
    await Promise.all(pages.map(p=>click(p,'reunite')))
    await phase('reunion')
    await field(a,'answer').fill(scheduled(1))
    await click(a,'submit')
    await phase('solved')
    await click(a,'home')
    await phase('home')
    await click(a,'place-ticket')
    await field(a,'scene').click({position:{x:65,y:82}})
    await click(a,'confirm-place')
    for(let i=0;i<40&&!b.states.at(-1).placements.length;i++)await delay(50)
    assert.ok(b.states.at(-1).placements.some(x=>x.id==='ticket'))
    console.log('ticket synced')
    if(process.env.QA_STORY){
      const codes=story.flatMap(ch=>ch.puzzles.map(p=>p.code))
      const practice=new Set()
      for(const [step,code] of codes.entries()){
        await delay(380)
        if(step%3===0){
          if(await field(a,'mode').inputValue()!=='story')await field(a,'mode').selectOption('story')
          await Promise.all(pages.map(p=>p.waitForFunction(()=>{
            const mode=document.querySelector('[data-testid=mode]')
            return mode?.value==='story'&&!mode.disabled
          })))
          await Promise.all(pages.map(p=>click(p,'ready')))
          await click(a,'start')
          await phase('station')
          await Promise.all(pages.map(inspect))
          await click(b,'split')
        }
        await phase('split')
        await Promise.all(pages.map(async p=>{
          const s=p.states.at(-1)
          assert.equal(s.story.step,step)
          const passage=field(p,'passage')
          await passage.locator('summary').first().click()
          assert((await passage.locator('.travel-quote').innerText()).trim())
          await passage.locator('summary').first().click()
          for(const item of s.scene.items){
            await click(p,'item-'+item.id)
            await p.locator('[data-testid=interact][data-target="'+item.id+'"]').click()
            await p.locator('#found-'+item.id).waitFor()
          }
        }))
        for(const p of pages){
          const other=pages.find(q=>q!==p)
          const mark=(await other.locator('#found-switch').innerText()).split(' · ')[1][0]
          await field(p,'ribbon-select').selectOption(await field(other,'ribbon-out').getAttribute('data-value'))
          await click(p,'activate-'+p.states.at(-1).story.buttons.findIndex(x=>x.startsWith(mark)))
        }
        await Promise.all(pages.map(p=>click(p,'reunite')))
        await phase('reunion')
        for(const p of pages){
          await field(p,'answer').fill(code)
          if(step===11)await field(p,'ending').selectOption('station')
          await click(p,'submit')
        }
        if(step%3===2){
          await phase('solved')
          if(step===11) assert.match(a.states.at(-1).story.ending,/station/i)
          const exercise=field(a,'postscript')
          await exercise.locator('summary').first().click()
          const records=a.sent.length
          const options=exercise.locator('.travel-replies button')
          assert.equal(await options.count(),2)
          for(const btn of await options.all()){
            await btn.click()
            assert((await exercise.locator('.travel-result').innerText()).trim())
          }
          assert(!a.sent.slice(records).some(t=>['chat','voice','mic','answer','case'].includes(t)))
          assert.equal(await field(b,'postscript').locator('button[aria-pressed=true]').count(),0)
          practice.add(await exercise.locator('.travel-quote').innerText())
          await click(b,'home')
          await phase('home')
        }
      }
      assert.equal(practice.size,4)
      console.log('PASS four optional post-chapter exercises')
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
