import {shoreline} from './sceneKinetics'
import {useLayoutEffect,useRef,type ReactNode} from 'react'
import {animateSurface,paintPostMotion,sceneFrame,SCENE_FRAMES} from './sceneMotion'

// Pure decoration. No extra line in the dialog, no controls or hit targets.
export function PostTide({night}:{night:boolean}){
  const ref=useRef<HTMLCanvasElement>(null)
  useLayoutEffect(()=>{
    const node=ref.current!,ctx=node.getContext('2d')!
    return animateSurface(node,timeMs=>paintPostMotion(ctx,night,timeMs))
  },[night])
  return <canvas ref={ref} width={96} height={3} aria-hidden="true" data-post-tide=""
    style={{position:'absolute',pointerEvents:'none',left:'12px',top:'1px',
      width:'calc(96 * var(--icon-cell, 2px))',height:'calc(3 * var(--icon-cell, 2px))',
      imageRendering:'pixelated'}}/>
}

// Environmental landmarks only. Same outer dimensions as the original icon.
// They move regardless of which gift or direction the player was assigned.
export function PostLandmark({index}:{index:5|12}){
  const ref=useRef<HTMLCanvasElement>(null)
  useLayoutEffect(()=>{
    const canvas=ref.current!,ctx=canvas.getContext('2d')!
    const pixel=(x:number,y:number,w:number,h:number,color:string)=>{
      ctx.fillStyle=color;ctx.fillRect(Math.round(x),Math.round(y),w,h)
    }
    const ink='#2c223c',light='#fff3d4'
    return animateSurface(canvas,ms=>{
      const t=2*Math.PI*sceneFrame(ms)/SCENE_FRAMES
      ctx.clearRect(0,0,10,8)
      if(index===5){
        pixel(0,2,8,3,ink);pixel(1,4,7,2,ink);pixel(2,6,5,1,ink)
        pixel(8,3,2,2,ink);pixel(7,5,2,1,ink)
        pixel(1,3,6,1,'#d8754e');pixel(1.8+1.35*Math.sin(t),3,3,1,'#ffde91');pixel(2,4,5,1,light);pixel(3,5,3,1,'#fe9246')
        for(let i=0;i<2;i++){
          const u=t+i*1.4
          pixel(2+i*3+Math.sin(u)*.7,1,1,1,'#896065')
          ctx.globalAlpha=.58+.29*Math.cos(u)
          pixel(2+i*3+Math.sin(u-.83)*1.7,0,2,1,'#4f3e55')
          ctx.globalAlpha=1
        }
      }else{
        pixel(3,3,4,5,ink);pixel(4,4,2,2,light);pixel(4,6,2,1,'#d14d4d')
        pixel(2,7,6,1,ink)
        for(let i=0;i<4;i++){
          const a=t+i*Math.PI/2+.22*Math.sin(t-.7)
          const x=Math.cos(a),y=Math.sin(a)
          for(let j=1;j<=3;j++)pixel(4.5+x*j,3+y*j,1,1,ink)
          pixel(4+x*2.8,3+y*2.8,2,1,ink)
          pixel(4.5+x*2.4-y*.85,3+y*2.4+x*.85,1,1,'#704353')
          pixel(4.5+x*2.8,3+y*2.8,1,1,[light,'#dd6253','#ffd363',light][i])
        }
        pixel(4,3,2,1,'#ffd363')
      }
    })
  },[index])
  return <canvas className="tidal-icon" width={10} height={8} aria-hidden="true" ref={ref}
    style={{pointerEvents:'none'}}/>
}

// The flex title retains its own text layout. Use only the empty interval
// before the adjacent controls; on a wrapped title the decorative bay hides.
export function PostHeading({children,night}:{children:ReactNode,night:boolean}){
  const label=useRef<HTMLSpanElement>(null),art=useRef<HTMLCanvasElement>(null)
  useLayoutEffect(()=>{
    const canvas=art.current!,text=label.current!,parent=text.parentElement!
    const ctx=canvas.getContext('2d')!
    function fit(){
      const rect=parent.getBoundingClientRect(),area=text.getBoundingClientRect()
      const d=devicePixelRatio||1,gap=rect.right-area.right-10
      const w=gap*d>=86?86:42
      const k=Math.floor(Math.min(2*d,gap*d/w))
      canvas.hidden=k<1||text.getClientRects().length!==1
      canvas.style.display=canvas.hidden?'none':'block'
      if(!canvas.hidden){
        if(canvas.width!==w){canvas.width=w;shoreline(ctx,night,performance.now())}
        canvas.style.width=w*k/d+'px';canvas.style.height=18*k/d+'px'
        canvas.style.marginTop=-9*k/d+'px'
      }
    }
    const ro=new ResizeObserver(fit)
    ro.observe(parent)
    ro.observe(parent.parentElement!)
    window.addEventListener('resize',fit)
    fit()
    const stop=animateSurface(canvas,ms=>shoreline(ctx,night,ms))
    return ()=>{stop();ro.disconnect();window.removeEventListener('resize',fit)}
  },[night,children])
  return <strong style={{position:'relative'}}>
    <span ref={label}>{children}</span>
    <canvas data-post-bay="" ref={art} width={86} height={18} aria-hidden="true" hidden
      style={{position:'absolute',right:0,top:'50%',imageRendering:'pixelated',pointerEvents:'none'}}/>
  </strong>
}
