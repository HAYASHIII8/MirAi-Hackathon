import {SAMPLE_RATE} from '../../shared/index.ts'
import type {ClientMessage} from '../../shared/index.ts'
export type Mode = 'mic'|'voice'
export class Sound {
  // Playback does not need capture access or the PCM worklet.
  readonly canPlay=typeof window.AudioContext==='function'&&typeof window.AnalyserNode==='function'&&
    typeof AnalyserNode.prototype.getFloatTimeDomainData==='function'
  readonly canRecord=this.canPlay&&typeof navigator.mediaDevices?.getUserMedia==='function'&&
    typeof window.AudioWorkletNode==='function'&&'audioWorklet' in AudioContext.prototype
  readonly canLive=this.canRecord&&typeof WebSocket==='function'
  context?:AudioContext
  stream?:MediaStream
  capture?:AudioWorkletNode
  chunks:string[]=[]
  generation=0
  queue=new Map<string,number>()
  device=''
  outputDevice=''
  output?:AnalyserNode
  private wave=new Float32Array(2048)
  lastInput=0
  lastAudio=0
  private playing=new Map<string,AudioBufferSourceNode>()
  async selectOutput(device:string){
    const ctx=await this.unlock() as AudioContext & {setSinkId:(id:string)=>Promise<void>}
    await ctx.setSinkId(device)
    this.outputDevice=device
  }
  // Read the mixed waveform at the speaker input, not packet arrival.
  levels(){
    const now=performance.now()
    if(this.context?.state==='running'&&this.output){
      this.output.getFloatTimeDomainData(this.wave)
      if(this.wave.some(v=>Math.abs(v)>0.002))this.lastAudio=now
    }
    return {input:this.lastInput>0&&now-this.lastInput<650,output:this.lastAudio>0&&now-this.lastAudio<650}
  }
  playback=0
  sources=new Set<AudioBufferSourceNode>()
  wanted=''
  async receive(id:string,audio:string){
    if(id===this.wanted){
      await this.play(audio,undefined,id)
    }
  }
  reconcile(ids:Set<string>){
    if(!ids.has(this.wanted))this.wanted=''
    for(const [id,source] of this.playing)if(!ids.has(id))source.stop()
  }
  silence(){
    this.playback++
    this.wanted=''
    for(const source of this.sources)source.stop()
    this.sources.clear()
    this.playing.clear()
    this.lastAudio=0
    this.queue.clear()
  }
  async unlock(){
    if(!this.canPlay)throw Error('No Web Audio')
    if(!this.context||this.context.state==='closed'){
      this.context=new AudioContext({sampleRate:SAMPLE_RATE})
      this.output=this.context.createAnalyser()
      this.output.fftSize=this.wave.length
      this.output.connect(this.context.destination)
    }
    if(this.context.state!=='running')await this.context.resume()
    return this.context
  }
  async decode(audio:string){
    const ctx=await this.unlock()
    const raw=atob(audio)
    const view=new DataView(Uint8Array.from(raw,c=>c.charCodeAt(0)).buffer)
    const buffer=ctx.createBuffer(1,raw.length/2,SAMPLE_RATE)
    const data=buffer.getChannelData(0)
    for(let i=0;i<data.length;i++)data[i]=view.getInt16(i*2,true)/32768
    return buffer
  }
  async play(audio:string,from?:string,id?:string){
    const generation=this.playback
    const buffer=await this.decode(audio)
    if(generation!==this.playback||id&&id!==this.wanted)return
    if(id)this.wanted=''
    const ctx=this.context!
    const source=ctx.createBufferSource()
    source.buffer=buffer
    source.connect(this.output!)
    const start=from?Math.max(ctx.currentTime,this.queue.get(from)??0):ctx.currentTime
    if(start>ctx.currentTime+0.65)return
    if(from)this.queue.set(from,start+buffer.duration)
    this.sources.add(source)
    if(id){
      this.playing.get(id)?.stop()
      this.playing.set(id,source)
    }
    source.onended=()=>{
      this.sources.delete(source)
      if(id&&this.playing.get(id)===source)this.playing.delete(id)
      source.disconnect()
    }
    source.start(start)
  }
  async begin(mode:Mode,send:(m:ClientMessage)=>void,done:(ended?:boolean)=>void){
    const id=++this.generation
    const ctx=await this.unlock()
    await ctx.audioWorklet.addModule('/pcm.js').catch(e=>{throw Error('worklet '+e)})
    if(id!==this.generation)return
    const stream=await navigator.mediaDevices.getUserMedia({audio:{deviceId:this.device?{exact:this.device}:undefined,channelCount:1,echoCancellation:true}}).catch(e=>{throw Error('device '+e)})
    if(id!==this.generation){stream.getTracks().forEach(t=>t.stop());return}
    this.stream=stream
    stream.getAudioTracks()[0].onended=()=>{if(id===this.generation)done(true)}
    const capture=this.capture=new AudioWorkletNode(ctx,'capture')
    capture.port.onmessage=({data}:{data:Int16Array})=>{
      if(id!==this.generation)return
      if(data.some(v=>Math.abs(v)>65))this.lastInput=performance.now()
      const raw=String.fromCharCode(...new Uint8Array(data.buffer))
      if(mode==='mic')send({type:mode,audio:btoa(raw)})
      else if(this.chunks.push(raw)>=Math.floor(SAMPLE_RATE*10/data.length))done()
    }
    ctx.createMediaStreamSource(stream).connect(capture).connect(ctx.destination)
  }
  stop(){
    this.generation++
    this.stream?.getTracks().forEach(t=>t.stop())
    this.capture?.disconnect()
    this.capture?.port.close()
    this.capture=undefined
    this.stream=undefined
    this.lastInput=0
    return btoa(this.chunks.splice(0).join(''))
  }
  dispose(){
    this.silence()
    this.stop()
    void this.context?.close()
    this.context=undefined
    this.queue.clear()
  }
}
