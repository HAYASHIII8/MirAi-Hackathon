export { GameRoom } from './game-room.mjs'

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
  if (!password) return false
  const expected = await sessionToken(password)
  return cookieValue(request, '__Host-mirai') === expected || cookieValue(request, 'mirai') === expected
}
function loginPage(failed = false) {
  return new Response(`<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><title>MirAi · 试玩入口</title><body style="background:#11263b;color:#ffdb90;font:17px system-ui;text-align:center;padding:16vh 4vw"><small>MirAi　/　PRIVATE PLAYTEST</small><h1>夜行列车</h1><form method=post><input style="font-size:18px;padding:12px;width:200px" name=p type=password placeholder="输入试玩口令" required><button style="font-size:18px;padding:12px;background:#9aedce;border:0">进入</button></form><p>${failed ? '口令不正确，请重试' : '进入后使用六位房间码与朋友汇合'}</p>`, {
    status: failed ? 401 : 200,
    headers: {
      'Content-Type': 'text/html;charset=utf-8',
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
      let password = ''
      try {
        const body = await request.text()
        if (body.length > 512) return new Response('Forbidden', { status: 403 })
        password = new URLSearchParams(body).get('p') || ''
      } catch { return new Response('Forbidden', { status: 403 }) }
      if (!env.MIRAI_ACCESS_PASSWORD || password !== env.MIRAI_ACCESS_PASSWORD) return loginPage(true)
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
