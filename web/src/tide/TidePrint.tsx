import {animateSurface,paintPostMotion} from '../sceneMotion'
import {useLayoutEffect, useRef, type ReactNode} from 'react'
import './TidePrint.css'
// Node serves only same-origin assets. Keep even small PNGs out of data URIs.
import dusk from './assets/dusk.png?no-inline'
import night from './assets/night.png?no-inline'

type Props = {
  route: 0 | 1
  heading: ReactNode
  stamp: ReactNode
  label: string
  description: string
  lang: string
}
const W = 122, H = 74

/** Only inside a completed, already authorized album entry. Parent supplies all copy. */
export function TidePrint({route, heading, stamp, label, description, lang}: Props) {
  const box = useRef<HTMLDivElement>(null)
  const sea=useRef<HTMLCanvasElement>(null)
  useLayoutEffect(()=>{
    const node=sea.current!,ctx=node.getContext('2d')!
    return animateSurface(node,timeMs=>paintPostMotion(ctx,route===1,timeMs,true))
  },[route])
  const photo = useRef<HTMLImageElement>(null)
  useLayoutEffect(() => {
    const host = box.current!, img = photo.current!
    let query: MediaQueryList | undefined
    function fit() {
      const d = window.devicePixelRatio || 1
      const width = host.getBoundingClientRect().width
      if (width === 0) return
      // Use a whole number of physical pixels per texel, even at fractional DPR.
      const k = Math.min(Math.floor(width * d / W), Math.max(1, Math.round(2.25 * d)))
      sea.current!.hidden = img.hidden = k < 1
      if (k < 1) { host.style.height = '0'; return }
      host.style.height = H * k / d + 'px'
      const rect = host.getBoundingClientRect()
      // Centred dialogs can gain a half-pixel compositing offset. Bias the
      // sampling origin within a device pixel to avoid nearest-neighbour ties.
      const align = (n: number) => (Math.round(n*d)+.25)/d
      const dx = align(rect.x + rect.width / 2 - W*k/(2*d)) - rect.x
      const dy = align(rect.y) - rect.y
      sea.current!.style.transform = img.style.transform = 'translate3d(' + dx + 'px,' + dy + 'px,0) scale(' + k/d + ')'
    }
    function observeDpr() {
      query?.removeEventListener('change', observeDpr)
      query = window.matchMedia('(resolution: ' + window.devicePixelRatio + 'dppx)')
      query.addEventListener('change', observeDpr)
      fit()
    }
    // fit writes the observed height. Defer that write out of the current
    // ResizeObserver cycle when the album opens or the viewport changes.
    let frame = 0
    const observer = new ResizeObserver(() => {
      cancelAnimationFrame(frame)
      frame = requestAnimationFrame(fit)
    })
    observer.observe(host)
    observeDpr()
    window.addEventListener('resize', fit)
    return () => {
      observer.disconnect()
      cancelAnimationFrame(frame)
      window.removeEventListener('resize', fit)
      query?.removeEventListener('change', observeDpr)
    }
  }, [])
  const src = route === 1 ? night : dusk
  return <details data-tide-print="">
    <summary>
      {stamp}{heading}{' '}<span>{label}</span>
    </summary>
    <div ref={box}>
      <img ref={photo} src={src} alt={description} lang={lang} width={W} height={H}
        draggable={false} />
      <canvas ref={sea} aria-hidden="true" width={W} height={H} data-post-sea=""
        style={{position:'absolute',top:0,left:0,width:W,height:H,transformOrigin:'0 0',
          pointerEvents:'none',imageRendering:'pixelated'}}/>
    </div>
  </details>
}
