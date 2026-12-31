import {randomUUID} from 'node:crypto'
import {coastOf,exhibits,keepsake,reverseTrip,type Exhibit,type Gallery} from '../shared/gallery.ts'
import type {PostAction} from '../shared/post.ts'
import type {Home} from './model.ts'
import type {Stamp} from './post.ts'
import {check,object,plain} from './guard.ts'

export function parseGallery(raw:Record<string,unknown>):PostAction{
  object(raw,['type','op','item','version'])
  const version=plain(raw.version,64)
  const item=exhibits.find(k=>k===raw.item)
  if(raw.op==='exhibit'&&raw.item===null)return {type:'post',op:'exhibit',item:null,version}
  check(item&&(raw.op==='invite'||raw.op==='exhibit'))
  return {type:'post',op:raw.op,item,version}
}

// The public shelf is bounded by the catalogue. It never stores people,
// delivery history, counters, dates, or a link back to a particular stamp.
export function gallery(h:Home):Gallery{
  if(h.gallery)return h.gallery
  const unlocked:Exhibit[]=[]
  // Older saves can prove only the normal trips still in the four-card album.
  for(const s of h.stamps?.slice(0,4)??[]){
    if((s.route!==0&&s.route!==1)||!Array.isArray(s.owners)||s.owners.length<2||s.owners.length>4||
       s.owners.length!==new Set(s.owners).size||!s.owners.every(id=>typeof id==='string'&&id)||
       !Array.isArray(s.drops)||s.drops.length!==s.owners.length||new Set(s.drops).size!==s.drops.length||
       !s.drops.every(cell=>Number.isInteger(cell)&&cell>=0&&cell<=8))continue
    const item=keepsake(s.route)
    if(!unlocked.includes(item))unlocked.push(item)
  }
  const featured=unlocked[0]??null
  return h.gallery={unlocked,featured,version:randomUUID(),wall:featured?coastOf(featured):undefined}
}

export function galleryView(h:Home):Gallery{
  const {unlocked,featured,version,wall}=gallery(h)
  return {unlocked:[...unlocked],featured,version,wall}
}

export function choose(h:Home,item:Exhibit|null,version:string,action:'display'|'pack'){
  const shelf=gallery(h)
  check(version===shelf.version,'POST_CHANGED')
  if(action==='display'){
    check(item===null||shelf.unlocked.includes(item),'INVALID_ITEM')
    shelf.featured=item
  }else{
    check(item&&(!reverseTrip(item)||shelf.unlocked.includes(keepsake(coastOf(item)))),'INVALID_ITEM')
  }
  shelf.version=randomUUID()
}

export function collect(h:Home,stamp:Stamp){
  const shelf=gallery(h)
  const item=keepsake(stamp.route,stamp.reverse)
  if(!shelf.unlocked.length)shelf.featured=item
  if(!shelf.unlocked.includes(item))shelf.unlocked.push(item)
  shelf.wall=stamp.route
  shelf.version=randomUUID()
}

export function forgetCard(h:Home,actor:string,id:string){
  const card=h.stamps?.find(s=>s.id===id)
  check(card&&card.owners.includes(actor),'POST_CHANGED')
  gallery(h)
  // Keep the original slot numbers for other recipients. A smaller group
  // cannot inherit the old crew's agreement or resurrect an earlier ballot.
  for(const s of h.stamps!.slice(h.stamps!.indexOf(card))){
    if(s.owners.length===card.owners.length&&s.owners.every(q=>card.owners.includes(q)))s.closed=true
  }
  card.owners[card.owners.indexOf(actor)]=''
  card.votes={}
  delete card.next
  if(!card.owners.some(Boolean))h.stamps=h.stamps!.filter(s=>s!==card)
}
