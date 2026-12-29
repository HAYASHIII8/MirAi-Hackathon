import {SAMPLE_RATE} from '../../shared/index.ts'
import type {ClientMessage} from '../../shared/index.ts'
export type Mode = 'mic'|'voice'
export class Sound {
  context?:AudioContext
  stream?:MediaStream
  capture?:AudioWorkletNode
  chunks:string[]=[]
  generation=0
  queue=new Map<string,number>()
  async unlock(){
    if(!this.context){
      this.context=new AudioContext({sampleRate:SAMPLE_RATE})
    }
    await this.context.resume()
    return this.context
  }
  async play(audio:string,from?:string){
    const ctx=await this.unlock()
    const raw=atob(audio)
    const view=new DataView(Uint8Array.from(raw,c=>c.charCodeAt(0)).buffer)
    const buffer=ctx.createBuffer(1,raw.length/2,SAMPLE_RATE)
    const data=buffer.getChannelData(0)
    for(let i=0;i<data.length;i++)data[i]=view.getInt16(i*2,true)/32768
    const source=ctx.createBufferSource()
    source.buffer=buffer
    source.connect(ctx.destination)
    const start=from?Math.max(ctx.currentTime,this.queue.get(from)??0):ctx.currentTime
    if(start>ctx.currentTime+0.65)return
    if(from)this.queue.set(from,start+buffer.duration)
    source.start(start)
  }
  async begin(mode:Mode,send:(m:ClientMessage)=>void,done:()=>void){
    const id=++this.generation
    const ctx=await this.unlock()
    await ctx.audioWorklet.addModule('/pcm.js').catch(e=>{throw Error('worklet '+e)})
    if(id!==this.generation)return
    const stream=await navigator.mediaDevices.getUserMedia({audio:{channelCount:1,echoCancellation:true}}).catch(e=>{throw Error('device '+e)})
    if(id!==this.generation){stream.getTracks().forEach(t=>t.stop());return}
    this.stream=stream
    stream.getAudioTracks()[0].onended=done
    const capture=this.capture=new AudioWorkletNode(ctx,'capture')
    capture.port.onmessage=({data}:{data:Int16Array})=>{
      if(id!==this.generation)return
      const raw=String.fromCharCode(...new Uint8Array(data.buffer))
      if(mode==='mic')send({type:mode,audio:btoa(raw)})
      else if(this.chunks.push(raw)>=62)done()
    }
    ctx.createMediaStreamSource(stream).connect(capture).connect(ctx.destination)
  }
  stop(){
    this.generation++
    this.stream?.getTracks().forEach(t=>t.stop())
    this.capture?.disconnect()
    this.capture?.port.close()
    return btoa(this.chunks.splice(0).join(''))
  }
  dispose(){
    this.stop()
    void this.context?.close()
    this.context=undefined
    this.queue.clear()
  }
}
