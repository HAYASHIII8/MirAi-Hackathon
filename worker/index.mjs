import { gate } from '../shared/gate.mjs'
export { GameRoom } from './game-room.mjs'

// Bound failed form submissions per isolate. No account or address is recorded.
let failures=0, until=0
const encoder = new TextEncoder()
async function sessionToken(password) {
  const hash = await crypto.subtle.digest('SHA-256', encoder.encode('mirai-session-v1:' + password))
  return [...new Uint8Array(hash)].map(b => b.toString(16).padStart(2, '0')).join('')
}
function cookieValue(request, name) {
  for (const part of (request.headers.get('cookie') || '').split(/; */)) {
    const i = part.indexOf('=')
    if (i > 0 && part.slice(0, i) === name) return part.slice(i + 1)
  }
  return null
}
async function isAuthed(request, env) {
  const password = env.MIRAI_ACCESS_PASSWORD
  if (typeof password!=='string'||!password.trim()) return false
  const expected = await sessionToken(password)
  return cookieValue(request, new URL(request.url).protocol==='https:'?'__Host-mirai':'mirai') === expected
}
function loginPage(failed = false) {
  return new Response(gate(failed), {
    status: failed ? 401 : 200,
    headers: {
      'Content-Type': 'text/html;charset=utf-8',
      'Referrer-Policy': 'same-origin',
      'Cache-Control': 'private,no-store',
      'Content-Security-Policy': "default-src 'none'; style-src 'unsafe-inline'; form-action 'self'; frame-ancestors 'none'"
    }
  })
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url)
    if (url.pathname === '/healthz' && request.method === 'GET') {
      return new Response('{"ok":true}', { headers: { 'Content-Type': 'application/json; charset=utf-8' } })
    }
    if (url.pathname === '/ws') {
      if (!(await isAuthed(request, env))) return new Response('Forbidden', { status: 403 })
      if (request.headers.get('origin') !== url.origin) return new Response('Forbidden', { status: 403 })
      if (request.headers.get('Upgrade')?.toLowerCase() !== 'websocket') return new Response('Upgrade required', { status: 426 })
      const stub = env.ROOM.get(env.ROOM.idFromName('mirai-global'))
      return stub.fetch(request)
    }
    if (request.method === 'GET' && url.pathname === '/') {
      if (await isAuthed(request, env)) return env.ASSETS.fetch(request)
      return loginPage()
    }
    if (request.method === 'POST' && (/^\/(\?code=[a-z0-9]{6})?$/i.test(url.pathname + url.search))) {
      if (request.headers.get('origin') !== url.origin) return new Response('Forbidden', { status: 403 })
      if(typeof env.MIRAI_ACCESS_PASSWORD!=='string'||!env.MIRAI_ACCESS_PASSWORD.trim())
        return new Response('Unavailable',{status:503})
      if(Date.now()>=until){until=Date.now()+60000;failures=0}
      if(failures>=60)return new Response('Try later',{status:429,headers:{'Retry-After':'60'}})
      const bytes=Number(request.headers.get('content-length'))
      if(!Number.isInteger(bytes)||bytes<1||bytes>512)return new Response('Forbidden',{status:403})
      failures++
      let password = ''
      try {
        const body = await request.text()
        if (body.length > 512) return new Response('Forbidden', { status: 403 })
        password = new URLSearchParams(body).get('p') || ''
      } catch { return new Response('Forbidden', { status: 403 }) }
      if (password !== env.MIRAI_ACCESS_PASSWORD) return loginPage(true)
      failures=Math.max(0,failures-1)
      const secure = url.protocol === 'https:'
      const name = secure ? '__Host-mirai' : 'mirai'
      const token = await sessionToken(env.MIRAI_ACCESS_PASSWORD)
      return new Response(null, {
        status: 303,
        headers: {
          'Set-Cookie': `${name}=${token}; Path=/;${secure ? ' Secure;' : ''} HttpOnly; SameSite=Lax`,
          'Location': url.pathname + url.search,
          'Cache-Control': 'private,no-store'
        }
      })
    }
    if (request.method === 'GET' && await isAuthed(request, env)) return env.ASSETS.fetch(request)
    return new Response('Forbidden', { status: 403 })
  }
}
