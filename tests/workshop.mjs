import {createServer} from 'vite'
import {chromium} from 'playwright'
import {strict as assert} from 'node:assert'
import {mkdirSync,writeFileSync} from 'node:fs'
const server=await createServer({server:{port:0,host:'127.0.0.1',strictPort:false,hmr:false},logLevel:'error'})
let browser
try{
  await server.listen()
  const origin='http://127.0.0.1:'+server.httpServer.address().port
  browser=await chromium.launch({channel:'chromium',headless:true})
  const page=await browser.newPage({viewport:{width:1056,height:1060},reducedMotion:'reduce',deviceScaleFactor:1})
  page.setDefaultTimeout(7000)
  const errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  page.on('websocket',s=>{if(s.url().endsWith('/ws'))errors.push('unexpected game connection')})
  await page.route('**/*',r=>r.request().url().startsWith(origin+'/')?r.continue():r.abort())
  await page.goto(origin+'/workshop.html')
  await page.locator('#play[aria-pressed="false"]').waitFor()
  const snapshot=()=>page.locator('#gallery canvas').evaluateAll(cs=>cs.map(c=>c.toDataURL()))
  const initial=await snapshot()
  assert.equal(new Set(initial).size,4)
  if(process.env.EXPORT_ART==='1'){
    mkdirSync('test-results/art',{recursive:true})
    await page.locator('#gallery').screenshot({path:'test-results/art/chapters.png'})
    for(let i=0;i<4;i++){
      const png=Buffer.from(initial[i].split(',')[1],'base64')
      writeFileSync('test-results/art/station-'+(i+1)+'.png',png)
    }
  }
  for(const phase of ['station','control','platform','archive','office','reunion','solved']){
    await page.selectOption('#area',phase)
    await page.locator('#frame').press('Home')
    const a=await snapshot()
    await page.locator('#frame').press('End')
    const b=await snapshot()
    assert.equal(new Set(a).size,4,phase)
    assert(a.every((f,i)=>f!==b[i]),phase+' should be animated')
  }
  const body=await page.locator('#actor').evaluate(c=>c.toDataURL())
  await page.selectOption('#direction','NW')
  assert.notEqual(await page.locator('#actor').evaluate(c=>c.toDataURL()),body)
  await page.selectOption('#pet',{index:5})
  await page.locator('#latch').click()
  await page.locator('#switchFrame').filter({hasText:/^16$/}).waitFor()
  await page.setViewportSize({width:320,height:640})
  assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
  assert.deepEqual(errors,[])
  console.log('PASS workshop: 4 chapters × 7 scenes, timeline, turn, pet, switch, 320px')
} finally {
  await browser?.close()
  await server.close()
}
