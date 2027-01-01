import {ROOMS, type Phase, type RoomId} from '../../shared/index'
import {preset} from '../../shared/look'
import {paint} from './H1Backdrop'
import {paintSceneMotion,SCENE_STEP_MS} from './sceneMotion'
import {RIG_PERIOD_MS} from './sceneKinetics'
import {actorTiming,actorPixels,samplePose,facings,gaitFrames} from './actorMotion'
import {switchPixels,switchFrame,switchDurationMs} from './switchMotion'

const byId=<T extends HTMLElement>(id:string)=>document.getElementById(id) as T
const select=(id:string)=>byId<HTMLSelectElement>(id)
const input=(id:string)=>byId<HTMLInputElement>(id)
const area=select('area'), facing=select('direction'), scrub=input('frame')
const play=byId('play'), count=byId('count'), latch=byId('latch')
for(const direction of facings)facing.add(new Option(direction,direction))
facing.value='SE'
const frames=RIG_PERIOD_MS/SCENE_STEP_MS
scrub.max=String(frames-1)
const views=Array.from(document.querySelectorAll<HTMLCanvasElement>('#gallery canvas'),(canvas,i)=>{
  const base=document.createElement('canvas')
  base.width=canvas.width
  base.height=canvas.height
  return {base,ctx:canvas.getContext('2d')!,chapter:i+1}
})
function drawPixels(id:string,grid:string[]){
  const canvas=byId<HTMLCanvasElement>(id)
  const ctx=canvas.getContext('2d')!
  ctx.clearRect(0,0,canvas.width,canvas.height)
  grid.forEach((color,i)=>{
    if(!color)return
    ctx.fillStyle=color
    ctx.fillRect(i%canvas.width,Math.floor(i/canvas.width),1,1)
  })
}
let room:RoomId|null=null
let phase:Phase='station'
let playing=!matchMedia('(prefers-reduced-motion: reduce)').matches
let frame=0, last=performance.now(), triggered:number|undefined, lockFrame=0
function draw(){
  const timeMs=frame*SCENE_STEP_MS
  for(const {ctx,base,chapter} of views){
    ctx.clearRect(0,0,base.width,base.height)
    ctx.drawImage(base,0,0)
    paintSceneMotion(ctx,{phase,room,storyChapter:chapter},timeMs)
  }
  const look=preset(select('look').selectedIndex,0)
  look.breed=select('pet').selectedIndex
  for(const pet of [false,true]){
    const pose=samplePose({timeMs,phase:(frame%gaitFrames)/gaitFrames,
      moving:input('walk').checked,facing:facings[facing.selectedIndex]},actorTiming('studio',pet))
    drawPixels(pet?'animal':'actor',actorPixels(look,pet,pose))
  }
  count.textContent=String(frame+1).padStart(2,'0')+' / '+frames
  scrub.value=String(frame)
  play.textContent=playing?'暂停':'播放'
  play.setAttribute('aria-pressed',String(playing))
}
function drawLock(){
  drawPixels('lock',switchPixels(lockFrame,room))
  byId('switchFrame').textContent=lockFrame===0?'未激活':String(lockFrame)
}
function changeScene(){
  room=ROOMS.find(x=>x===area.value)??null
  phase=room?'split':area.value as Phase
  for(const {base,chapter} of views){
    const ctx=base.getContext('2d')!
    ctx.clearRect(0,0,base.width,base.height)
    paint(ctx,phase,room,false,0,false,chapter)
  }
  draw(); drawLock()
}
let raf=0
function schedule(){
  if(!raf&&!document.hidden&&(playing||triggered!==undefined))raf=requestAnimationFrame(tick)
}
function tick(now:number){
  raf=0
  if(playing&&now-last>=SCENE_STEP_MS){
    const steps=Math.floor((now-last)/SCENE_STEP_MS)
    frame=(frame+steps)%frames
    last+=steps*SCENE_STEP_MS
    draw()
  }
  if(triggered!==undefined){
    lockFrame=switchFrame({activated:true,timeMs:now,startedAtMs:triggered})
    drawLock()
    if(now-triggered>=switchDurationMs)triggered=undefined
  }
  schedule()
}
area.onchange=changeScene
play.onclick=()=>{playing=!playing;last=performance.now();draw();schedule()}
scrub.oninput=()=>{playing=false;frame=Number(scrub.value);draw()}
latch.onclick=()=>{triggered=performance.now();schedule()}
for(const control of [facing,select('look'),select('pet'),input('walk')])control.onchange=draw
document.addEventListener('visibilitychange',()=>{last=performance.now();schedule()})
changeScene()
schedule()
