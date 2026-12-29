import test from 'node:test';
import assert from 'node:assert/strict';
import { once } from 'node:events';
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import WebSocket from 'ws';
import { setup } from './client.ts';
import { parse } from '../protocol.ts';
import { localIP,localOrigin } from '../guard.ts';

test('PCM16 voice and live mic cross rooms only, reject file/image/RTC and allow text without mic permission',async t=>{
  const {client,dir}=await setup(t);
  const a=await client('A'),b=await client('B'),outsider=await client('C');
  const {code}=await a.state('create',{},s=>!!s.code);
  await b.state('join',{code});
  await b.state('start',{},s=>s.phase==='station');
  await a.state('split',{},s=>s.phase==='split');
  for (const [type,n] of [['voice',320000],['mic',8000]] as const) {
    const audio=Buffer.alloc(n,42).toString('base64');
    const before=b.frames.length;
    a.send(type,{audio});
    assert.deepEqual(await b.next(type,before),{type,audio,from:a.id});
    assert.equal(await a.error(type,{audio:Buffer.alloc(n+2).toString('base64')}),'INVALID_AUDIO');
  }
  for (const [type,extra] of [
    ['chat',{text:'ok',file:'abc'}],['chat',{text:'data:image/png;base64,iVBORw0KGgo='}],
    ['chat',{text:'abc',attachment:'123'}],['voice',{audio:'iVBORw0KGgo='}],
    ['mic',{audio:'/9j/4A=='}],['upload',{}],['forwardImage',{}],['image',{}]
  ] as const) assert.equal(await a.error(type,extra),'IMAGE_FORBIDDEN');
  assert.equal(await a.error('rtc',{signal:{}}),'UNKNOWN_EVENT');
  assert.equal(await a.error('chat',{text:'https://example.invalid/'}),'LINK_FORBIDDEN');
  const from=a.frames.length;
  a.ws.send(Buffer.from([137,80,78,71]));
  assert.equal((await a.next('error',from)).code,'BINARY_FORBIDDEN');
  await b.state('chat',{text:'No microphone, 我打字'},s=>s.messages.length===1);
  assert.equal((await a.sync()).messages[0].from,b.id);
  assert.equal((await outsider.sync()).messages.length,0);
  for (const p of [a,outsider]) assert.ok(!p.frames.some(f=>f.type==='mic'||f.type==='voice'));
  assert.doesNotMatch(JSON.stringify(b.frames),/iVBORw0|data:image/);
  await a.state('inspect',{id:'control'},s=>!!s.inspected.length);
  assert.doesNotMatch(readFileSync(join(dir,'checkpoint.json'),'utf8'),/No microphone|audio|KioqKioqKioq/);
});

test('local origins, health, static boundary, denied upload, origin rejection and oversized frame',async t=>{
  const {base}=await setup(t);
  const url='http://'+base;
  const health=await fetch(url+'/health',{headers:{origin:'http://192.168.10.2:5173'}});
  assert.equal(health.headers.get('access-control-allow-origin'),'http://192.168.10.2:5173');
  assert.deepEqual(await health.json(),{ok:true});
  if (existsSync(join(import.meta.dirname,'../../dist/index.html'))) {
    const page = await fetch(url+'/?code=ABCDEF');
    assert.equal(page.status,200);
    const js = (await page.text()).match(/src="(\/assets\/[^"]+\.js)"/)?.[1];
    assert.ok(js);
    for (const resource of [js,'/pcm.js']) {
      const script=await fetch(url+resource);
      assert.equal(script.status,200);
      assert.match(script.headers.get('content-type')!,/javascript/);
      await script.body?.cancel();
    }
  }
  for (const path of ['/content/story.ts','/checkpoint.json','/server/index.ts','/assets/../.env']) {
    assert.equal((await fetch(url+path)).status,404);
  }
  assert.equal((await fetch(url+'/upload',{method:'POST'})).status,405);
  assert.equal((await fetch(url+'/health',{headers:{origin:'https://example.invalid'}})).status,403);
  const denied=new WebSocket('ws://'+base+'/ws',{origin:'https://example.invalid'});
  const error=await new Promise<Error>(resolve=>denied.once('error',resolve));
  assert.match(error.message,/403/);
  const huge=new WebSocket('ws://'+base+'/ws');
  await once(huge,'open');
  huge.send('x'.repeat(430001));
  assert.equal((await once(huge,'close'))[0],1009);
  assert.ok(!localIP('8.8.8.8') && !localOrigin('http://127.0.0.1.example.invalid'));
});

test('invalid input, chat flood throttling, unauthenticated and forged session',async t=>{
  for (const msg of [
    {type:'move',x:-2,y:3},{type:'chat',text:'a'.repeat(301)},{type:'voice',audio:'abc'},
    {type:'hint',level:4},{type:'preferences',preferences:{native:'en'}},
    {type:'hello',profile:{name:'X',avatar:1,cat:1,country:'CN',target:'fr'}}
  ]) assert.throws(()=>parse(JSON.stringify(msg)));
  const {base,client}=await setup(t);
  const ws=new WebSocket('ws://'+base+'/ws');
  await once(ws,'open');
  for (const [input,code] of [['{','INVALID_JSON'],['{"type":"create"}','UNAUTHORIZED'],
    ['{"type":"hello","token":"bad","profile":{}}','INVALID_TOKEN']]) {
    ws.send(input);
    assert.equal(JSON.parse((await once(ws,'message'))[0].toString()).code,code);
  }
  const a=await client('A');
  await a.state('create');
  for (let i=0;i<9;i++) a.send('chat',{text:'ping'});
  assert.equal((await a.next('error',0)).code,'RATE_LIMIT');
});
