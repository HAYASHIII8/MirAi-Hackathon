import { Flow } from '../server/flow.ts'
import { History } from '../server/history.ts'
import { Game } from '../server/game.ts'
import { parse } from '../server/protocol.ts'
import { Budget, check, Rejection } from '../server/guard.ts'
import { loadCheckpoint } from './cloud-checkpoint.mjs'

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
      const db=await loadCheckpoint(state.storage)
      const history=new History((q,...params)=>[...state.storage.sql.exec(q,...params)],
        write=>state.storage.transactionSync(write))
      this.game = new Game(db,history)
      history.schedule=due=>state.waitUntil(state.storage.setAlarm(due))
      history.wake()
    })
  }

  async alarm(){this.game.expireVoices()}

  get upgradeHeaders() {
    return { 'X-MirAi-Protocol':'motion-v1' }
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
      flow:new Flow(),
      close: () => { try { server.close(4001, 'Reconnected') } catch {} },
      send: message => {
        peer.flow.send(message,!!peer.delta,server.bufferedAmount,value=>server.send(value),expire)
      }
    }
    this.peers.set(server, peer)
    let cleaned = false
    let seen=Date.now()
    const expire=()=>{
      try{server.close(1011,'Reconnect')}catch{}
      cleanup()
    }
    const timer=setInterval(()=>{
      if(!peer.member||peer.delta&&Date.now()-seen>90000)expire()
    },20000)
    const cleanup = () => {
      if (cleaned) return
      cleaned = true
      clearInterval(timer)
      this.peers.delete(server)
      try { this.game.disconnect(peer) } catch {}
    }
    server.addEventListener('close', cleanup)
    server.addEventListener('error', cleanup)
    server.addEventListener('message', event => {
      if(cleaned)return
      seen=Date.now()
      let nonce;
      try {
        budget.take('frames', 120)
        check(typeof event.data === 'string', 'BINARY_FORBIDDEN')
        if (event.data.length > 12_000) budget.take('large', 4)
        check(event.data.length<=430000,'INVALID_INPUT')
        const msg = parse(event.data,value=>{nonce=value})
        switch (msg.type) {
          case 'move': budget.take('move', 65); break
          case 'mic': budget.take('mic', 30); break
          case 'replay': budget.take('replay',8,10_000); break
          case 'voice': budget.take('voice', 4, 10_000); break
          case 'chat': budget.take('chat', 8); break
          case 'join': budget.take('join', 8, 10_000); break
          default: budget.take('commands', 60)
        }
        this.game.handle(peer, msg)
      } catch (err) {
        const code = err instanceof Rejection ? err.message : 'INTERNAL'
        if (code === 'INTERNAL') console.error('[net] handler', err instanceof Error ? err.name : 'failure')
        const en = peer.member?.profile?.target === 'en'
        const message = help[code]?.[en ? 1 : 0] ?? (en ? 'Action unavailable.' : '当前无法执行该操作。')
        peer.send({ type: 'error', code,message,nonce})
        if (code === 'RATE_LIMIT') {
          try { budget.take('excess', 10) } catch { try { server.close(1008, 'Rate limit') } catch {} }
        }
      }
    })
    return new Response(null, { status: 101, webSocket: client, headers: this.upgradeHeaders })
  }
}
