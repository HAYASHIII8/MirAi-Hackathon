import { Flow } from './flow.ts';
import { localSpeech } from './local-speech.ts';
import { DatabaseSync } from 'node:sqlite';
import { History } from './history.ts';
import { Checkpoint } from './checkpoint.ts';
import { createServer, type IncomingMessage, type ServerResponse } from 'node:http';
import { createServer as createSecureServer } from 'node:https';
import { createReadStream, readFileSync, realpathSync, statSync } from 'node:fs';
import { extname, join, sep } from 'node:path';
import { WebSocketServer, WebSocket } from 'ws';
import { Game, type Peer } from './game.ts';
import { Budget, check, localIP, localOrigin, Rejection } from './guard.ts';
import { parse } from './protocol.ts';

const types: Record<string,string> = {
  '.html':'text/html; charset=utf-8','.css':'text/css','.js':'text/javascript','.woff2':'font/woff2',
  '.svg':'image/svg+xml','.png':'image/png','.ico':'image/x-icon'
};
function allowed(req: IncomingMessage) {
  // Local/dev stays loopback-only. In cloud mode a trusted access gate in the
  // same process validates public Host/Origin/auth and strips Origin before
  // handing the request to this internal handler.
  return (process.env.MIRAI_TRUST_GATE === '1' || localIP(req.socket.remoteAddress ?? '')) && localOrigin(req.headers.origin);
}

function http(req: IncomingMessage,res: ServerResponse) {
  res.setHeader('X-Content-Type-Options','nosniff');
  res.setHeader('Referrer-Policy','no-referrer');
  res.setHeader('Permissions-Policy','camera=(), microphone=(self), geolocation=()');
  res.setHeader('Content-Security-Policy',"default-src 'self'; connect-src 'self'; style-src 'self' 'unsafe-inline'; object-src 'none'; base-uri 'none'; frame-ancestors 'none'");
  if (!allowed(req)) return res.writeHead(403).end();
  if(req.url==='/local-speech'&&req.method==='POST'){
    const host=req.headers.host??'';
    if(process.env.MIRAI_TRUST_GATE==='1'||!['127.0.0.1','::1','::ffff:127.0.0.1'].includes(req.socket.remoteAddress??'')||
       !/^(127\.0\.0\.1|localhost)(:\d+)?$/.test(host)||
       !['http://'+host,'https://'+host].includes(req.headers.origin??'')||
       req.headers['content-type']!=='application/octet-stream')return res.writeHead(403).end();
    const size=Number(req.headers['content-length']);
    if(!Number.isInteger(size)||size<2||size>320000||size%2)return res.writeHead(400).end();
    const chunks:Buffer[]=[];
    req.on('data',chunk=>chunks.push(chunk));
    req.on('end',()=>void localSpeech(Buffer.concat(chunks)).then(text=>{
      res.writeHead(200,{'Content-Type':'application/json','Cache-Control':'no-store'}).end(JSON.stringify({text}));
    }));
    return;
  }
  if (req.headers.origin) res.setHeader('Access-Control-Allow-Origin',req.headers.origin);
  res.setHeader('Vary','Origin');
  if (req.method === 'OPTIONS') return res.writeHead(204,{'Access-Control-Allow-Methods':'GET, HEAD'}).end();
  if (req.method !== 'GET' && req.method !== 'HEAD') return res.writeHead(405).end();
  const path = req.url?.split('?')[0] ?? '';
  if (path === '/health') return res.writeHead(200,{'Content-Type':'application/json','Cache-Control':'no-store'}).end('{"ok":true}');
  // Serve only built public resources, never Vite source, server modules or checkpoints.
  const file = path === '/' ? '/index.html' : path;
  const mediaType = file === '/fusion-pixel-license.txt' ? 'text/plain; charset=utf-8' : types[extname(file)];
  if (/^\/(?:assets\/)?[\w.-]+$/.test(file) && mediaType) {
    try {
      const root = realpathSync(join(import.meta.dirname,'../dist'));
      const target = realpathSync(join(root,file));
      if (target.startsWith(root+sep) && statSync(target).isFile()) {
        res.writeHead(200,{'Content-Type':mediaType});
        if (req.method === 'HEAD') return res.end();
        return createReadStream(target).on('error',() => res.destroy()).pipe(res);
      }
    } catch { /* Build unavailable. */ }
  }
  res.writeHead(404).end();
}

const help: Record<string,[string,string]> = {
  WRONG_ANSWER:['请与队友核对时间。','Check the time with your team.'],
  INCOMPATIBLE_TEAM:['请换成兼容的双人小队。','Try a compatible pair.'],
  TRANSLATION_MISSING:['本案缺少译文，请换案。','Translation unavailable. Choose another case.'],
  INSPECT_FIRST:['请先调查本房的线索。','Inspect your clue first.'],
  IMAGE_FORBIDDEN:['禁止图片和附件。','Images and attachments are not allowed.'],
  RATE_LIMIT:['操作太快，请稍后重试。','Please slow down.']
};

export function buildServer(dir: string, tls?: {cert:Buffer;key:Buffer},clock?:()=>number) {
  const db = new Checkpoint(dir);
  const sql = new DatabaseSync(join(dir,'history.sqlite'));
  const history = new History((q,...params)=>sql.prepare(q).all(...params),write=>{
    sql.exec('BEGIN IMMEDIATE');
    try { write(); sql.exec('COMMIT'); }
    catch (err) { sql.exec('ROLLBACK'); throw err; }
  });
  const game = new Game(db,history,clock);
  let expiry:ReturnType<typeof setTimeout>|undefined
  history.schedule=due=>{
    clearTimeout(expiry)
    expiry=setTimeout(()=>game.expireVoices(),Math.max(1,due-Date.now()))
    expiry.unref()
  }
  history.wake()
  const server = tls ? createSecureServer(tls,http) : createServer(http);
  const wss = new WebSocketServer({noServer:true,maxPayload:430_000,perMessageDeflate:false});
  server.once('close',()=>{clearTimeout(expiry);game.dispose();sql.close();});
  server.on('upgrade',(req,socket,head) => {
    if (!allowed(req) || req.url !== '/ws' || wss.clients.size >= 64) {
      socket.end('HTTP/1.1 403 Forbidden\r\nConnection: close\r\n\r\n');
      return;
    }
    wss.handleUpgrade(req,socket,head,ws => wss.emit('connection',ws,req));
  });
  wss.on('connection',ws => {
    const budget = new Budget();
    const peer: Peer = {
      flow:new Flow(),
      close:() => ws.close(4001,'Reconnected'),
      send:message => {
        if (ws.readyState !== WebSocket.OPEN) return;
        peer.flow.send(message,!!peer.delta,ws.bufferedAmount,value=>ws.send(value),()=>ws.terminate());
      }
    };
    let alive = true;
    const timer = setInterval(() => {
      if (!peer.member || !alive) return ws.terminate();
      alive = false;
      if (ws.readyState === WebSocket.OPEN) ws.ping();
    },15_000);
    ws.on('pong',() => { alive = true; });
    ws.on('close',() => { clearInterval(timer); if(sql.isOpen)game.disconnect(peer); });
    ws.on('error',err => console.warn('[net] socket', (err as NodeJS.ErrnoException).code ?? err.name));
    ws.on('message',(data,binary) => {
      let nonce;
      try {
        budget.take('frames',120);
        check(!binary && Buffer.isBuffer(data),'BINARY_FORBIDDEN');
        if (data.length > 12_000) budget.take('large',4);
        const msg = parse(data.toString('utf8'),value=>{nonce=value});
        switch (msg.type) {
          case 'move': budget.take('move',65); break;
          case 'mic': budget.take('mic',30); break;
          case 'replay': budget.take('replay',8,10_000); break;
          case 'voice': budget.take('voice',4,10_000); break;
          case 'chat': budget.take('chat',8); break;
          case 'join': budget.take('join',8,10_000); break;
          default: budget.take('commands',60);
        }
        game.handle(peer,msg);
      } catch (err) {
        const code = err instanceof Rejection ? err.message : 'INTERNAL';
        if (code === 'INTERNAL') console.error('[net] handler',err instanceof Error ? (err as NodeJS.ErrnoException).code ?? err.name : 'failure');
        const en = peer.member?.profile.target === 'en';
        const message = help[code]?.[en ? 1 : 0] ?? (en ? 'Action unavailable.' : '当前无法执行该操作。');
        peer.send({type:'error',code,message,nonce});
        if (code === 'RATE_LIMIT') {
          try { budget.take('excess',10); } catch { ws.close(1008,'Rate limit'); }
        }
      }
    });
  });
  return {server,wss};
}

if (import.meta.main) {
  const { HOST = '127.0.0.1', PORT = '8787', MIRAI_DATA_DIR = join(import.meta.dirname,'.mirai'),
    MIRAI_CERT, MIRAI_KEY } = process.env;
  check(localIP(HOST) || HOST === '0.0.0.0' || HOST === 'localhost','LOCAL_HOST_REQUIRED');
  check(Number.isInteger(+PORT) && +PORT >= 0 && +PORT <= 65535,'INVALID_PORT');
  check(Boolean(MIRAI_CERT) === Boolean(MIRAI_KEY),'MISSING_TLS_PAIR');
  const tls = MIRAI_CERT && MIRAI_KEY ? {cert:readFileSync(MIRAI_CERT),key:readFileSync(MIRAI_KEY)} : undefined;
  const {server} = buildServer(MIRAI_DATA_DIR,tls);
  server.on('error',(err: NodeJS.ErrnoException) => {
    console.error('[net] listen',HOST,PORT,err.code);
    process.exitCode = 1;
  });
  server.listen(+PORT,HOST,() => console.log('[net]',tls ? 'https' : 'http',server.address(),'/health /ws'));
}
