import {useEffect,useLayoutEffect,useRef,useState} from 'react'
import {FURNITURE,type GameState,type Placement,type Position} from '../../shared/index.ts'
import {fits,nextSlot,piece,previewPosition} from '../../shared/decor.ts'
import type {Session,T} from './session'
import {Tile} from './living'
import {isRail,RailFrame} from './gallery/Rail'

type Selection=Pick<Placement,'id'|'slot'>&{version:number}
const furniture=(id:string)=>FURNITURE.some(k=>k===id)
const at=(id:string)=>'prop '+(furniture(id)?id:'frame '+id)

export function useDecor(g:GameState,t:T,send:Session['send'],recall:(id:string)=>void){
 const [selection,setSelection]=useState<Selection>()
 const [draft,preview]=useState<Placement>()
 const actions=useRef<HTMLDivElement>(null)
 const framing=selection&&isRail(selection.id)
 // Only explicit selection moves focus. Keep the real preview and the action
 // row visible on rotation, without following unrelated room snapshots.
 useLayoutEffect(()=>{
   if(!framing||!actions.current)return
   const row=actions.current,map=row.closest('#map')!
   row.focus({preventScroll:true})
   let request=0
   function reveal(){
     cancelAnimationFrame(request)
     request=requestAnimationFrame(()=>{
       if(document.querySelector('dialog[open]')||!row.getClientRects().length)return
       const stage=map.querySelector('.track')!,preview=stage.querySelector('.draft')
       const bounds=stage.getBoundingClientRect(),controls=row.getBoundingClientRect()
       const dock=document.querySelector('.hub-dock')?.getBoundingClientRect()
       const bottom=dock?.height&&dock.width>dock.height?dock.top:innerHeight
       const room=bottom-(controls.bottom-bounds.top)
       window.scrollBy(0,Math.round(bounds.top-(room>20?Math.min(room/2,90):room-8)))
       if(preview){
         const rect=preview.getBoundingClientRect()
         if(rect.left<bounds.left||rect.right>bounds.right)
           stage.scrollLeft+=(rect.left+rect.right-bounds.left-bounds.right)/2
       }
     })
   }
   const observer=new ResizeObserver(reveal)
   observer.observe(map.querySelector('.track')!)
   observer.observe(row)
   window.addEventListener('resize',reveal)
   reveal()
   return ()=>{observer.disconnect();cancelAnimationFrame(request);window.removeEventListener('resize',reveal)}
 },[framing,selection])
 const version=g.decor?.version??0
 const names:Record<string,string>=Object.fromEntries([
   ...FURNITURE.map((id,i)=>[id,t(['沙发','桌子','盆栽','立灯','地毯','木椅','书架','花瓶'][i],
     ['Sofa','Table','Plant','Lamp','Rug','Chair','Bookshelf','Vase'][i])]),
   ...g.souvenirs.map(i=>[i.id,i.name])
 ])
 const cancel=()=>{setSelection(undefined);preview(undefined)}
 useEffect(cancel,[g.phase,g.code])
 const select=(o:Pick<Placement,'id'|'slot'>)=>{
   setSelection({id:o.id,slot:o.slot,version})
   // Offer a free wall spot, never send until confirmation. Existing keepsakes
   // start at their saved coordinates and moving one replaces that piece only.
   const suggested=isRail(o.id)?g.placements.find(p=>piece(p)===piece(o))??
     [22,78,8,92].map(x=>({...o,x,y:16})).find(p=>fits(p,g.placements)):undefined
   preview(suggested)
   recall(furniture(o.id)?'':o.id)
 }
 const position=(pos:Position)=>{
   if(!selection)return
   const {id,slot}=selection
   preview({id,slot,...previewPosition(id,pos)})
 }
 const stale=selection&&version!==selection.version
 const valid=draft&&!stale&&fits(draft,g.placements)
 const confirm=()=>{
   if(selection&&draft&&valid&&send({type:'place',...draft,version:selection.version}))cancel()
 }
 const key=(e:KeyboardEvent,dir?:[number,number])=>{
   if(!selection)return false
   if(dir){
     const o=draft??g.placements.find(q=>piece(q)===piece(selection))??{x:50,y:74}
     position({x:o.x+dir[0]*3,y:o.y+dir[1]*3})
   }else if(e.key==='Escape')cancel()
   else if(e.key==='Enter'&&!e.repeat&&draft&&(e.target as Element)?.tagName!=='BUTTON')confirm()
   else return false
   e.preventDefault()
   return true
 }
 const artwork=(id:string)=>isRail(id)&&g.souvenirs.some(gift=>gift.id===id)
   ?<RailFrame id={id}/>:<Tile id={id}/>
 const props=(point:(p:Position)=>{left:string;top:string},visit:(k:string)=>void)=><>
   {g.placements.map(o=><button data-piece={piece(o)} key={piece(o)} title={names[o.id]+' #'+(o.slot??1)}
    aria-pressed={!!selection&&piece(selection)===piece(o)} className={at(o.id)} style={point(o)} onClick={e=>{
      e.stopPropagation()
      if(framing)position(o)
      else if(selection)select(o)
      else visit(piece(o))
    }}>{artwork(o.id)}</button>)}
   {draft&&<div className={at(draft.id)+' draft'+(valid?'':' bad')} style={point(draft)}>{artwork(draft.id)}</div>}
 </>
 const palette=<div className="row rail-palette">{Object.entries(names).map(([id,label])=>{
   const slot=furniture(id)?nextSlot(id,g.placements):undefined
   const active=selection?.id===id&&selection.slot===slot
   return <button key={id} data-testid={'place-'+id} aria-pressed={active}
     onClick={()=>active?cancel():select({id,slot})}>
     {isRail(id)&&<RailFrame id={id}/>}
     {furniture(id)?'':t('装框 · ','Frame · ')}{label}{slot&&slot>1?' #'+slot:''}
   </button>
 })}</div>
 const placement=selection&&<>
   {stale?<small role="status">{t('房间有变化，请取消后重选','Layout changed. Cancel and select again.')}</small>
    :!draft&&framing?<button disabled>{t('确认摆放','Confirm placement')}</button>:draft&&<button className={framing?'primary':undefined} data-testid="confirm-place" disabled={!valid} onClick={confirm}>{valid?t('确认摆放','Confirm placement'):t('位置重叠','Overlap')}</button>}
   <button data-testid="cancel-place" onClick={cancel}>{t('取消','Cancel')}</button>
 </>
 const controls=framing?<div ref={actions} className="rail-action" tabIndex={-1} role="group"
   aria-label={names[selection.id]}>{placement}</div>:placement
 const label=selection&&names[selection.id]+(framing?'':' #'+(selection.slot??1))
 return {position,select,key,props,palette,controls,names,label}
}
