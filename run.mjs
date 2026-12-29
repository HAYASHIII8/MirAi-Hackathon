// Run both listeners in this process so Ctrl+C cannot orphan a game server.
import { createServer } from 'vite'
import { buildServer } from './server/index.ts'
import { once } from 'node:events'
import { resolve } from 'node:path'

const port = Number(process.env.PORT || 8787)
if (!Number.isInteger(port) || port < 1 || port > 65535) throw Error('Invalid PORT')
const { server, wss } = buildServer(process.env.MIRAI_DATA_DIR || resolve('server/.mirai'))
let frontend
let stopping = false
async function stop() {
  if (stopping) return
  stopping = true
  for (const client of wss.clients) client.terminate()
  wss.close()
  server.close()
  await frontend?.close()
}
for (const signal of ['SIGINT','SIGTERM']) process.once(signal, stop)
try {
  server.listen(port, '127.0.0.1')
  await once(server,'listening')
  frontend = await createServer()
  if (stopping) await frontend.close()
  else {
    await frontend.listen()
    frontend.printUrls()
  }
} catch (err) {
  console.error(err)
  await stop()
  process.exitCode = 1
}
