import type {GameState,Language} from '../../../shared'

export const railIds=['ticket','map','postmark','model'] as const
export type RailId=typeof railIds[number]
export const isRail=(id:string):id is RailId=>railIds.some(k=>k===id)
export const railCount=(g:GameState)=>railIds.filter(id=>g.souvenirs.some(o=>o.id===id)).length

// Draw on the room's pixel lattice. A 42×20 outer frame keeps the original
// centre, footprint and hit target. The album and the preview use the same die.
const gold='#ffca61',ivory='#fff2bf',red='#ed674b',sea='#69e5d3',ink='#211d37',rust='#b85442'
const art={
 ticket:<>
  <path fill={gold} d="M1 2h21v3h-2v4h2v3H1V9h2V5H1z"/>
  <path fill={ivory} d="M2 2h19v1H2zm2 2h11v6H4z"/>
  <path fill={rust} d="M15 2h1v2h-1zm0 4h1v2h-1zm0 4h1v2h-1zM5 5h6v1H5zm0 3h8v1H5z"/>
  <path fill={red} d="M17 4h2v6h-2z"/><path fill={ink} d="M12 5h2v2h-2z"/>
 </>,
 map:<>
  <path fill={sea} d="M2 3h3V2h3V1h2v10H8v1H5v1H2zm12 0h3V2h3V1h2v10h-2v1h-3v1h-3z"/>
  <path fill="#3d94aa" d="M9 1h1v1h3v1h2v10h-2v-1h-3v-1H9z"/>
  <path fill={ivory} d="M2 3h3V2h3V1h1v2H6v1H2zm2 6h2V7h2V6h3v1h2v1h3v2h-4V9H9V8H7v2H4zm13-6h2V2h2v2h-4z"/>
  <path fill={red} d="M16 5h2V4h2v2h-1v2h-2V7h-1z"/>
 </>,
 postmark:<>
  <path fill={rust} d="M9 0h6v1h2v3h-2v1h-1v3h4v1h2v4H4V9h2V8h4V5H9V4H7V1h2z"/>
  <path fill={gold} d="M9 0h6v1h1v2h-2v1h-4V3H8V1h1zm2 5h2v3h-2zM6 8h12v1h1v2H5V9h1z"/>
  <path fill={ivory} d="M9 1h4v1H9zm-3 8h5v1H6z"/>
  <path fill={ink} d="M4 11h16v2H4z"/><path fill={red} d="M5 12h14v1H5zM3 13h18v1H3z"/>
  <path fill={rust} d="M9 9h6v2H9z"/><path fill={ivory} d="M10 9h1v1h-1zm3 0h1v1h-1zm-2 1h2v1h-2z"/>
 </>,
 model:<>
  <path fill={red} d="M1 2h9v7h3V6h2V4h3v2h3v3h2v2H1z"/>
  <path fill={gold} d="M0 1h11v2H0zm12 3h2v3h-2zm3-1h4v2h-4zM1 8h20v1H1zm19-2h2v2h-2z"/>
  <path fill={ink} d="M2 3h7v5H2zm7 3h8v2H9zM2 10h6v4H2zm10 0h6v4h-6z"/>
  <path fill={sea} d="M3 4h4v3H3zm7 2h5v1h-5zm7-6h3v1h-3zm3 1h3v1h-3z"/>
  <path fill={ivory} d="M3 11h4v2H3zm10 0h4v2h-4zM3 4h1v2H3z"/>
 </>
}

export function RailFrame({id}:{id:RailId}){
 return <svg className="rail-art" data-rail={id} aria-hidden="true" viewBox="0 0 42 20" shapeRendering="crispEdges">
  <path fill={ink} d="M0 0h42v20H0z"/>
  <path fill="#a55940" d="M1 1h40v18H1z"/>
  <path fill={gold} d="M1 1h40v1H2v15H1zm38 2h1v14h-1z"/>
  <path fill="#372d51" d="M3 3h36v14H3z"/><path fill={ink} d="M3 3h36v1H4v13H3z"/>
  <path fill={ivory} d="M2 1h10v1H2zm34 0h4v1h-4zm-30 8h1v2H6zm29 0h1v2h-1z"/>
  <g transform="translate(9 3)">{art[id]}</g>
 </svg>
}

// Only public, already acquired pieces have captions. Private signatures and
// dates below are optional fields from the recipient's own server projection.
const captions:Record<RailId,Record<Language,string>>={
 ticket:{zh:'车票背面，钟楼旁藏着一扇门。',en:'On the back of the ticket, a gate is hidden beside the clock tower.',yue:'張車飛背面，鐘樓隔籬收埋咗道門。',ja:'切符の裏には、時計塔のそばに隠れた門がある。',ko:'기차표 뒷면에는 시계탑 옆에 문 하나가 숨어 있어요.'},
 map:{zh:'展开地图，桥头有个小圈。',en:'A circle marks the end of the bridge.',yue:'打開地圖，橋頭畫咗個圈。',ja:'地図を開くと、橋のたもとに丸印。',ko:'지도를 펴면 다리 입구에 동그라미가 보여요.'},
 postmark:{zh:'仔细看，印记里藏着一封信。',en:'A tiny letter hides in the seal.',yue:'睇真啲，個印入面收埋咗封信。',ja:'消印の中に小さな手紙が隠れている。',ko:'소인 안에 작은 편지가 숨어 있어요.'},
 model:{zh:'车窗上留着小小的猫爪印。',en:'Little paw prints dot the windows.',yue:'車窗留低咗貓仔嘅腳印。',ja:'車窓には小さな猫の足跡。',ko:'차창에 작은 고양이 발자국이 남았어요.'}
}

export const words={
 zh:{train:'夜车',post:'邮局',out:'去程',back:'返程',frame:'装框',move:'调整位置',manage:'管理我的明信片'},
 en:{train:'Night train',post:'Tide Post',out:'Outward',back:'Return',frame:'Frame',move:'Move frame',manage:'Manage my postcard'},
 yue:{train:'夜車',post:'郵局',out:'去程',back:'回程',frame:'裝框',move:'移位',manage:'管理我嘅明信片'},
 ja:{train:'夜行列車',post:'郵便局',out:'往路',back:'帰路',frame:'額に飾る',move:'額を移動',manage:'自分のはがきを管理'},
 ko:{train:'야간 열차',post:'우체국',out:'가는 길',back:'오는 길',frame:'액자에 걸기',move:'액자 옮기기',manage:'내 엽서 관리'}
} satisfies Record<Language,Record<string,string>>

export function Leg({reverse,ui}:{reverse?:boolean;ui:Language}){
 return <b className="tidal-leg" lang={ui} data-back={!!reverse}>{reverse?'← '+words[ui].back:words[ui].out+' →'}</b>
}

export function RailShelf({g,ui,target,unknown,frame}:{g:GameState;ui:Language;target:Language;unknown:string;frame:(id:RailId)=>void}){
 return <div className="rail-shelf" data-testid="train-collection">
  {railIds.map((id,i)=>{
   const gift=g.souvenirs.find(o=>o.id===id)
   const placed=g.placements.some(o=>o.id===id)
   if(!gift)return <div className="rail-closed" key={i}><b>0{i+1}</b> {unknown}</div>
   const date=gift.earnedAt?new Date(gift.earnedAt):null
   const action=placed?words[ui].move:words[ui].frame
   return <section key={id} className="rail-piece">
    <RailFrame id={id}/>
    <strong lang={target}>{gift.name}</strong>
    <button type="button" className={placed?'relic-again':'primary'} data-testid={'frame-'+id}
      aria-label={action+' · '+gift.name} onClick={()=>frame(id)}>{action}</button>
    <p lang={target}>{captions[id][target]}</p>
    {gift.memory&&<details>
     <summary>{date&&Number.isFinite(date.valueOf())&&<time dateTime={date.toISOString()}>{date.toLocaleDateString(ui)}</time>}
      <bdi>{gift.partners?.join(' + ')||gift.name}</bdi></summary>
     <p lang={target}>{gift.memory}</p>
    </details>}
   </section>
  })}
  {g.souvenirs.filter(o=>!isRail(o.id)).map(gift=><p key={gift.id} lang={target}>{gift.name} {gift.memory}</p>)}
 </div>
}
