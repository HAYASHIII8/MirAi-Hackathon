// Exercise the entry point a teammate actually starts. No shared save or cloud calls.
import assert from 'node:assert/strict'
import {once} from 'node:events'
import {mkdtemp,rm} from 'node:fs/promises'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {createServer} from 'node:net'
import {spawn} from 'node:child_process'
import {setTimeout as sleep} from 'node:timers/promises'
import {chromium} from 'playwright'

async function freePort(){
  const server=createServer()
  server.listen(0,'127.0.0.1')
  await once(server,'listening')
  const port=server.address().port
  await new Promise(resolve=>server.close(resolve))
  return String(port)
}
const PORT=await freePort()
let WEB_PORT=await freePort()
while(WEB_PORT===PORT) WEB_PORT=await freePort()
const url='http://127.0.0.1:'+WEB_PORT
const dir=await mkdtemp(join(tmpdir(),'mirai-dev-'))
const app=spawn(process.execPath,['run.mjs'],{
  windowsHide:true,stdio:'inherit',
  env:{...process.env,PORT,WEB_PORT,MIRAI_DATA_DIR:dir,MIRAI_TRUST_GATE:'0'}
})
const exited=once(app,'exit')
let browser
try{
  for(let i=0;i<100;i++){
    assert.equal(app.exitCode,null,'Local entry exited early')
    const health=await fetch(url+'/health',{signal:AbortSignal.timeout(1500)}).catch(()=>null)
    if(health?.ok && (await health.json()).ok)break
    assert(i<99,'Dev server failed its health check')
    await sleep(120)
  }
  browser=await chromium.launch({channel:'chromium'})
  const pages=[]
  for (const [i,lang] of ['zh','en'].entries()){
    const ctx=await browser.newContext()
    await ctx.route('**/*',route=>route.request().url().startsWith(url+'/')?route.continue():route.abort())
    const page=await ctx.newPage()
    page.setDefaultTimeout(15000)
    await page.goto(url)
    const field=id=>page.getByTestId(id)
    await field('ui').selectOption(lang)
    await field('name').fill('Demo'+i)
    await field('country').selectOption(i?'GB':'CN')
    await field('target').selectOption(lang)
    await field('enter').click()
    await page.locator('main[data-phase=lobby]').waitFor()
    pages.push(page)
  }
  const [a,b]=pages
  await a.getByTestId('create').click()
  await b.getByTestId('code').fill(await a.getByTestId('room-code').innerText())
  await b.getByTestId('join').click()
  for(const p of pages)await p.locator('main[data-phase=home]').waitFor()
  await a.getByTestId('mode').selectOption('quick')
  await Promise.all(pages.map(p=>p.getByTestId('ready').click()))
  await a.getByTestId('start').click()
  for(const p of pages)await p.locator('main[data-phase=station]').waitFor()
  console.log('PASS dev startup, /health proxy, two independent players joined a home and reached station')
}finally{
  try{await browser?.close()}finally{
    if(app.exitCode===null)app.kill()
    await exited
    await rm(dir,{recursive:true,force:true,maxRetries:5})
  }
}
