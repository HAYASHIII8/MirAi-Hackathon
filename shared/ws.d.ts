// Minimal declarations for the installed ws API used by this offline build.
declare module 'ws' {
  import type { IncomingMessage, Server } from 'node:http'
  import type { Duplex } from 'node:stream'
  import type { AddressInfo } from 'node:net'
  import { EventEmitter } from 'node:events'
  export type RawData = Buffer | ArrayBuffer | Buffer[]
  export class WebSocket extends EventEmitter<{
    open: []
    error: [Error]
    message: [RawData, boolean]
    close: [number, Buffer]
    ping: [Buffer]
    pong: [Buffer]
  }> {
    constructor(url: string | URL, options?: {headers?: Record<string,string>;origin?: string})
    static readonly OPEN: 1
    static readonly CONNECTING: 0
    static readonly CLOSING: 2
    static readonly CLOSED: 3
    readonly OPEN: 1
    readonly readyState: number
    readonly bufferedAmount: number
    send(data: string | Buffer, callback?: (error?: Error) => void): void
    ping(): void
    terminate(): void
    close(code?: number, reason?: string): void
  }
  export default WebSocket
  export interface ServerOptions {
    server?: Server
    host?: string
    port?: number
    path?: string
    noServer?: boolean
    clientTracking?: boolean
    maxPayload?: number
    perMessageDeflate?: boolean
    verifyClient?: (info: {origin:string;secure:boolean;req:IncomingMessage}) => boolean
  }
  export class WebSocketServer extends EventEmitter<{
    connection: [WebSocket, IncomingMessage]
    close: []
    error: [Error]
    listening: []
  }> {
    constructor(options: ServerOptions)
    clients: Set<WebSocket>
    close(callback?: (err?: Error) => void): void
    address(): AddressInfo|string|null
    handleUpgrade(req: IncomingMessage, socket: Duplex, head: Buffer, callback: (ws: WebSocket, req: IncomingMessage) => void): void
  }
}
