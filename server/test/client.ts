import { mkdtempSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { once } from 'node:events';
import { setTimeout as wait } from 'node:timers/promises';
import type { TestContext } from 'node:test';
import type { GameState, Profile, ServerMessage } from '../../shared/index.ts';
import { buildServer } from '../index.ts';
import { localIP } from '../guard.ts';
import WebSocket from 'ws';

export async function setup(t: TestContext) {
  const host = process.env.MIRAI_TEST_HOST ?? '127.0.0.1';
  if (!localIP(host) || host.includes(':')) throw Error('Use a local IPv4 test address');
  const dir = mkdtempSync(join(import.meta.dirname,'.mirai-test-'));
  let app = buildServer(dir);
  let base = '';
  async function start() {
    app.server.listen(0,host);
    await once(app.server,'listening');
    const addr = app.server.address();
    if (!addr || typeof addr === 'string') throw Error('No address');
    base = host+':'+addr.port;
  }
  async function close() {
    for (const socket of app.wss.clients) socket.terminate();
    app.wss.close();
    await new Promise<void>(resolve => app.server.close(() => resolve()));
  }
  t.after(async () => { await close(); rmSync(dir,{recursive:true,force:true}); });
  await start();
  async function client(name:string,country='CN',target:Profile['target']='en',token?:string) {
    const ws = new WebSocket('ws://'+base+'/ws',{origin:'http://'+base});
    const frames: ServerMessage[] = [];
    ws.on('message',data => frames.push(JSON.parse(data.toString())));
    await once(ws,'open');
    const send = (type:string,extra:object={}) => ws.send(JSON.stringify({type,...extra}));
    async function next<T extends ServerMessage['type']>(type:T, from:number, match:(s:GameState)=>boolean=()=>true) {
      for(let i=0;i<400;i++) {
        const frame = frames.slice(from).find(f => f.type==='error'||(f.type===type && (f.type!=='state'||match(f.state))));
        if(frame?.type==='error' && type!=='error') throw Error(name+' '+frame.code);
        if(frame) return frame as Extract<ServerMessage,{type:T}>;
        await wait(4);
      }
      throw Error(name+' timed out waiting for '+type+' after '+frames.slice(-3).map(f=>f.type));
    }
    send('hello',{profile:{name,country,target,avatar:0,cat:0},token});
    const welcome = await next('welcome',0);
    const initial = (await next('state',0)).state;
    return {
      ws,frames,send,next,initial,id:welcome.id,token:welcome.token,
      async state(type:string,extra:object={},match?:(s:GameState)=>boolean) {
        const from = frames.length;
        send(type,extra);
        return (await next('state',from,match)).state;
      },
      async error(type:string,extra:object={}) {
        const from = frames.length;
        send(type,extra);
        return (await next('error',from)).code;
      },
      async sync() {
        const x = Math.random()*100;
        return this.state('move',{x,y:70},s=>s.players.some(p=>p.id===s.me && p.x===x));
      }
    };
  }
  return {client,dir,base,async restart(){await close();app=buildServer(dir);await start();}};
}
