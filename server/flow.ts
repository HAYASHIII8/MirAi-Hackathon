import type {ServerMessage} from '../shared/index.ts'

// Some Worker sockets do not expose bufferedAmount. A per-connection
// watermark limits in-flight data even when the kernel accepts every write.
// It proves only that JS read a frame, never that audio was audible.
export class Flow {
  private sent=0
  private read=0
  private probe=0
  private stopped=false
  receive(mark:number){
    if(mark!==this.probe)return
    this.read=mark
    this.probe=0
  }
  send(message:ServerMessage,delta:boolean,buffered:number,write:(payload:string)=>void,drop:()=>void){
    if(this.stopped)return
    const pending=Math.max(buffered||0,this.sent-this.read)
    if(message.type==='mic'&&pending>128_000)return
    try{
      const value=JSON.stringify(message)
      const size=Buffer.byteLength(value)
      if(pending+size>1_000_000)throw Error('Slow client')
      write(value)
      if(!delta)return
      this.sent+=size
      if(!this.probe&&this.sent-this.read>=48_000){
        this.probe=this.sent
        write(JSON.stringify({type:'probe',mark:this.probe}))
      }
    }catch{
      this.stopped=true
      queueMicrotask(drop)
    }
  }
}
