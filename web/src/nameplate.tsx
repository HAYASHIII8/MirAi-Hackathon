import {memo,useLayoutEffect,useRef} from 'react'

// Browser text compositing can smooth even a bitmap font inside a scaled layer.
// Render once at the font's native grid and snap ink to two opaque colours.
export const Nameplate=memo(function Nameplate({name,self=false}:{name:string;self?:boolean}){
 const ref=useRef<HTMLCanvasElement>(null)
 useLayoutEffect(()=>{
   const canvas=ref.current!
   const ctx=canvas.getContext('2d',{willReadFrequently:true})!
   const font='12px "Fusion Pixel 12px Monospaced SC", sans-serif'
   let current=true
   function draw(){
     if(!current)return
     ctx.font=font
     const chars=Array.from(name)
     while(chars.length>1&&ctx.measureText(chars.join('')+(chars.length<Array.from(name).length?'…':'')).width>60)chars.pop()
     const text=chars.join('')+(chars.join('')===name?'':'…')
     canvas.width=Math.ceil(ctx.measureText(text).width/2)*2+6
     canvas.height=16
     ctx.font=font
     ctx.textBaseline='middle'
     ctx.fillText(text,3,8)
     const data=ctx.getImageData(0,0,canvas.width,canvas.height)
     const ink=self?[255,218,126,255]:[255,248,219,255],paper=[25,19,41,255]
     for(let i=0;i<data.data.length;i+=4)data.data.set(data.data[i+3]>=110?ink:paper,i)
     ctx.putImageData(data,0,0)
   }
   draw()
   void document.fonts.load(font,name).then(draw,()=>{})
   return()=>{current=false}
 },[name,self])
 return <span title={name} className="nameplate"><canvas ref={ref} role="img" aria-label={name}>{name}</canvas></span>
})
