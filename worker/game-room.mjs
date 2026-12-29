import { Game } from '../server/game.ts'
import { parse } from '../server/protocol.ts'
import { Budget, check, Rejection } from '../server/guard.ts'
import { CloudCheckpoint } from './cloud-checkpoint.mjs'

const help = {
  WRONG_ANSWER: ['请与队友核对时间。', 'Check the time with your team.'],
  INCOMPATIBLE_TEAM: ['请换成兼容的双人小队。', 'Try a compatible pair.'],
  TRANSLATION_MISSING: ['本案缺少译文，请换案。', 'Translation unavailable. Choose another case.'],
  INSPECT_FIRST: ['请先调查本房的线索。', 'Inspect your clue first.'],
  IMAGE_FORBIDDEN: ['禁止图片和附件。', 'Images and attachments are not allowed.'],
  RATE_LIMIT: ['操作太快，请稍后重试。', 'Please slow down.']
}

export class GameRoom {
  constructor(state, env) {
    this.state = state
    this.env = env
    this.peers = new Map()
    state.blockConcurrencyWhile(async () => {
      const save = await state.storage.get('save')
      const db = new CloudCheckpoint(save, snapshot => {
        try {
          const pending = state.storage.put('save', snapshot)
          if (typeof state.waitUntil === 'function') state.waitUntil(pending)
        } catch {}
      })
      this.game = new Game(':memory:', db)
    })
  }

  async fetch(request) {
    if (request.headers.get('Upgrade')?.toLowerCase() !== 'websocket') {
      return new Response('WebSocket upgrade required', { status: 426 })
    }
    if (this.peers.size >= 64) return new Response('Room is full', { status: 503 })
    const pair = new WebSocketPair()
    const [client, server] = Object.values(pair)
    server.accept()
    const budget = new Budget()
    const peer = {
      close: () => { try { server.close(4001, 'Reconnected') } catch {} },
      send: message => { try { server.send(JSON.stringify(message)) } catch {} }
    }
    this.peers.set(server, peer)
    let cleaned = false
    const cleanup = () => {
      if (cleaned) return
      cleaned = true
      this.peers.delete(server)
      try { this.game.disconnect(peer) } catch {}
    }
    server.addEventListener('close', cleanup)
    server.addEventListener('error', cleanup)
    server.addEventListener('message', event => {
      try {
        budget.take('frames', 120)
        check(typeof event.data === 'string', 'BINARY_FORBIDDEN')
        if (event.data.length > 12_000) budget.take('large', 4)
        const msg = parse(event.data)
        switch (msg.type) {
          case 'move': budget.take('move', 65); break
          case 'mic': budget.take('mic', 30); break
          case 'voice': budget.take('voice', 4, 10_000); break
          case 'chat': budget.take('chat', 8); break
          case 'join': budget.take('join', 8, 10_000); break
          default: budget.take('commands', 60)
        }
        this.game.handle(peer, msg)
      } catch (err) {
        const code = err instanceof Rejection ? err.message : 'INTERNAL'
        if (code === 'INTERNAL') console.error('[net] handler', err instanceof Error ? err.name : 'failure')
        const en = peer.member?.profile?.target !== 'zh'
        const message = help[code]?.[en ? 1 : 0] ?? (en ? 'Action unavailable.' : '当前无法执行该操作。')
        peer.send({ type: 'error', code, message })
        if (code === 'RATE_LIMIT') {
          try { budget.take('excess', 10) } catch { try { server.close(1008, 'Rate limit') } catch {} }
        }
      }
    })
    return new Response(null, { status: 101, webSocket: client })
  }
}
