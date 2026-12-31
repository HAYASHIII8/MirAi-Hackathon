// Optional selector adapter. No routing, state changes, unlock checks or private clues.
import {paint} from './H1Backdrop'
import {animateSurface,paintSceneMotion,type SceneOptions} from './sceneMotion'
export function mountScenePreview(node:HTMLCanvasElement,scene:SceneOptions & {memories?:number},active=false){
  const still=document.createElement('canvas'),buffer=document.createElement('canvas')
  still.width=buffer.width=360
  still.height=buffer.height=210
  const bg=still.getContext('2d')!,frame=buffer.getContext('2d')!,out=node.getContext('2d')!
  const s={...scene,preview:false}
  paint(bg,s.phase as Parameters<typeof paint>[1],s.room??null,!!s.theatre,s.memories??0,!!s.hasPost,s.storyChapter)
  out.imageSmoothingEnabled=false
  const draw=(ms:number)=>{
    frame.clearRect(0,0,360,210)
    frame.drawImage(still,0,0)
    paintSceneMotion(frame,s,ms)
    out.clearRect(0,0,node.width,node.height)
    out.drawImage(buffer,0,0,node.width,node.height)
  }
  if(active)return animateSurface(node,draw)
  draw(0)
  return ()=>{}
}
