// Cloud entry: single process that binds $PORT on 0.0.0.0 for Render/containers.
// It keeps the private-playtest password gate, validates the public Host/Origin,
// then hands authenticated HTTP/WS requests to the existing local game server.
// No external services, no image/attachment channel, same game code as local.
import { buildServer } from './index.ts'
import { randomBytes } from 'node:crypto'
import { resolve } from 'node:path'
import { mkdirSync, readFileSync } from 'node:fs'

const port = Number(process.env.PORT || 8787)
if (!Number.isInteger(port) || port < 1 || port > 65535) throw Error('Invalid PORT')

const rawHost = process.env.MIRAI_PUBLIC_HOST || process.env.RENDER_EXTERNAL_HOSTNAME || process.env.PUBLIC_HOST || ''
const host = rawHost.toLowerCase().replace(/^https?:\/\//, '').replace(/\/$/, '')
const rawOrigin = process.env.MIRAI_PUBLIC_ORIGIN || process.env.RENDER_EXTERNAL_URL || (host ? `https://${host}` : '')
const origin = rawOrigin.replace(/\/$/, '')
if (!host || !origin) throw Error('Missing MIRAI_PUBLIC_HOST/RENDER_EXTERNAL_HOSTNAME or MIRAI_PUBLIC_ORIGIN')

let password = process.env.MIRAI_ACCESS_PASSWORD
if (!password) {
  const file = process.env.MIRAI_ACCESS_FILE || 'access'
  try { password = readFileSync(file, 'utf8').trim() } catch { /* handled below */ }
}
if (!password) throw Error('Missing MIRAI_ACCESS_PASSWORD (or MIRAI_ACCESS_FILE)')

const dataDir = process.env.MIRAI_DATA_DIR || resolve('server/.mirai')
mkdirSync(dataDir, { recursive: true })

// Let the access gate in this same process hand validated requests to the
// internal handler. The default local server still requires loopback/local Origin.
process.env.MIRAI_TRUST_GATE = '1'
const { server } = buildServer(dataDir)

const key = randomBytes(32).toString('hex')
const secure = origin.startsWith('https://')
const cookieName = secure ? '__Host-mirai' : 'mirai'
const cookieValue = cookieName + '=' + key
const good = r => (r.headers.host || '').toLowerCase() === host && (!r.headers.origin || r.headers.origin === origin)
const auth = r => (r.headers.cookie || '').split(/; */).includes(cookieValue)
const stripOrigin = r => { delete r.headers.origin }

const [httpHandler] = server.listeners('request')
const [wsHandler] = server.listeners('upgrade')
server.removeListener('request', httpHandler)
server.removeListener('upgrade', wsHandler)

let attempts = 0
setInterval(() => { attempts = 0 }, 60000)

function loginPage(s, failed = false) {
  s.writeHead(failed ? 401 : 200, {
    'Content-Type': 'text/html;charset=utf-8',
    'Cache-Control': 'private,no-store',
    'Content-Security-Policy': "default-src 'none'; style-src 'unsafe-inline'; form-action 'self'; frame-ancestors 'none'"
  })
  s.end(`<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><title>MirAi · 试玩入口</title><body style="background:#11263b;color:#ffdb90;font:17px system-ui;text-align:center;padding:16vh 4vw"><small>MirAi　/　PRIVATE PLAYTEST</small><h1>夜行列车</h1><form method=post><input style="font-size:18px;padding:12px;width:200px" name=p type=password placeholder="输入试玩口令" required><button style="font-size:18px;padding:12px;background:#9aedce;border:0">进入</button></form><p>${failed ? '口令不正确，请重试' : '进入后使用六位房间码与朋友汇合'}</p>`)
}

server.on('request', (r, s) => {
  s.setHeader('Cache-Control', 'private,no-store')
  // Render/container health check: liveness only, no game state or secrets.
  if (r.method === 'GET' && r.url?.split('?')[0] === '/healthz') {
    s.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8' }).end('{"ok":true}')
    return
  }
  if (!good(r)) return s.writeHead(403).end()
  if (auth(r) && r.method === 'GET') {
    stripOrigin(r)
    return httpHandler(r, s)
  }
  if (r.method === 'GET' && r.url?.split('?')[0] === '/') return loginPage(s)
  if (r.method !== 'POST' || !/^\/(\?code=[a-z0-9]{6})?$/i.test(r.url || '') || r.headers.origin !== origin || ++attempts > 60) {
    return s.writeHead(403).end()
  }
  let body = ''
  r.on('data', v => { body += v; if (body.length > 512) r.destroy() })
  r.on('end', () => {
    if (new URLSearchParams(body).get('p') !== password) return loginPage(s, true)
    s.writeHead(303, {
      'Set-Cookie': `${cookieValue}; Path=/;${secure ? ' Secure;' : ''} HttpOnly; SameSite=Lax`,
      'Location': r.url
    }).end()
  })
})

server.on('upgrade', (r, s, h) => {
  if (!good(r) || r.headers.origin !== origin || !auth(r)) return s.end('HTTP/1.1 403 Forbidden\r\nConnection: close\r\n\r\n')
  stripOrigin(r)
  return wsHandler(r, s, h)
})

server.listen(port, '0.0.0.0', () => console.log(`[cloud] http://0.0.0.0:${port} public=${origin} data=${dataDir}`))
