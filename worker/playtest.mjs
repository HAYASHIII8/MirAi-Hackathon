import {gate} from '../shared/gate.mjs'
import {GameRoom as SharedRoom} from './game-room.mjs'

// The five-language Pages proxy uses a distinct namespace, cookie and login
// budget. Keep game state, message parsing and socket lifetime in SharedRoom.
export class GameRoom extends SharedRoom {
  attempts = []
  get upgradeHeaders() {
    return {...super.upgradeHeaders,'X-Mirai-Release':'5L-Motion-R21-d2848d5'}
  }
  async fetch(request) {
    if (request.url==='https://internal/attempt' && request.method==='POST') {
      const now=Date.now()
      this.attempts=this.attempts.filter(at=>now-at<60000)
      if(this.attempts.length>=60)return new Response(null,{status:429})
      this.attempts.push(now)
      return new Response(null,{status:204})
    }
    return super.fetch(request)
  }
}

const origin='https://mirai-5l-play.pages.dev'
const enc=new TextEncoder()
const base={
 'Cache-Control':'private, no-store',
 'X-Content-Type-Options':'nosniff',
 'Referrer-Policy':'no-referrer',
 'Permissions-Policy':'camera=(), microphone=(self), geolocation=()',
 'Content-Security-Policy':"default-src 'self'; connect-src 'self' wss://mirai-5l-play.pages.dev; style-src 'self' 'unsafe-inline'; form-action 'self'; object-src 'none'; base-uri 'none'; frame-ancestors 'none'"
}
const deny=(status=403)=>new Response(null,{status,headers:base})
const login=failed=>new Response(gate(failed),{status:failed?401:200,headers:{...base,
 'Referrer-Policy':'same-origin',
 'Content-Type':'text/html;charset=utf-8',
 'Content-Security-Policy':"default-src 'none'; style-src 'unsafe-inline'; form-action 'self'; base-uri 'none'; frame-ancestors 'none'"
}})
async function mac(secret,id){
 const k=await crypto.subtle.importKey('raw',enc.encode(secret),{name:'HMAC',hash:'SHA-256'},false,['sign'])
 return btoa(String.fromCharCode(...new Uint8Array(await crypto.subtle.sign('HMAC',k,enc.encode(origin+'|'+id)))))
}
async function valid(cookie,secret){
 const match=cookie.match(/(?:^|;\s*)__Host-mirai5=(\d{13}\.([a-f0-9-]{36}))\.([a-zA-Z0-9+/]{43}=)(?:;|$)/)
 if(!match||Number(match[1].slice(0,13))<Date.now())return false
 return crypto.subtle.timingSafeEqual(enc.encode(match[3]),enc.encode(await mac(secret,match[1])))
}

export default {
 async fetch(r,env){
  const url=new URL(r.url),h=r.headers,path=url.pathname
  const secret=env.MIRAI_ACCESS_PASSWORD
  if(url.origin!==origin||h.get('host')!==url.host||h.has('origin')&&h.get('origin')!==origin)return deny()
  if(!secret)return deny(503)
  const room=()=>env.ROOM.get(env.ROOM.idFromName('mirai-global'))
  if(r.method==='POST'){
   if(path!=='/'||url.search&&!/^\?code=[a-z0-9]{6}$/i.test(url.search)||h.get('origin')!==origin||
     !/^application\/x-www-form-urlencoded(?:;|$)/i.test(h.get('content-type')||'')||
     !h.has('content-length')||Number(h.get('content-length'))>512||h.has('upgrade'))return deny()
   const limit=await room().fetch('https://internal/attempt',{method:'POST'})
   if(!limit.ok)return deny(429)
   const p=new URLSearchParams(await r.text()).get('p')||''
   const hash=x=>crypto.subtle.digest('SHA-256',enc.encode(x))
   if(!crypto.subtle.timingSafeEqual(await hash(p),await hash(secret)))return login(true)
   const id=(Date.now()+86400000)+'.'+crypto.randomUUID()
   return new Response(null,{status:303,headers:{...base,Location:'/'+url.search,
    'Set-Cookie':'__Host-mirai5='+id+'.'+await mac(secret,id)+'; Path=/; Secure; HttpOnly; SameSite=Lax'}})
  }
  if(r.method!=='GET'||h.has('upgrade')&&path!=='/ws')return deny()
  if(!await valid(h.get('cookie')||'',secret))return path==='/'?login(false):deny()
  if(path==='/ws'){
   if(url.search||h.get('origin')!==origin)return deny()
   if(h.get('upgrade')?.toLowerCase()!=='websocket')return deny(426)
   return room().fetch('https://internal/ws',{headers:{Upgrade:'websocket'}})
  }
  if(!/^\/(?:index\.html|pcm\.js|fusion-pixel-license\.txt|assets\/[\w.-]+\.(?:js|css|svg|png|woff2))?$/.test(path))return deny(404)
  const asset=await env.ASSETS.fetch(origin+(path==='/'?'/index.html':path))
  if(!asset.ok)return deny(404)
  return new Response(asset.body,{headers:{...base,'Content-Type':asset.headers.get('content-type')||'application/octet-stream'}})
 }
}
