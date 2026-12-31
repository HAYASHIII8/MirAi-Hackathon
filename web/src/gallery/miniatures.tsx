import type {Exhibit} from '../../../shared/gallery'

// Original 22-cell miniatures. All silhouettes, reflections and highlights
// share the same grid in the catalogue and the 360 × 210 room.
const ink='#201d38',sun='#ffbd59',light='#fff3c2',red='#f16a55',mint='#79ecc9',sea='#4388a3'
const pieces={
  beacon:<>
    <path fill={ink} d="M8 3h2V1h2v2h2v1h2v2h-1v3h1v2h-2v4h2v2h3v3H3v-3h3v-2h2v-4H6V9h1V6H6V4h2z"/>
    <path fill={red} d="M8 5h1V4h4v1h1v1H8zM9 12h4v2H9zM8 16h6v1H8z"/>
    <path fill={sun} d="M8 7h6v2H8zM2 7h4v1H2zm14 0h4v1h-4zM4 4h2v1H4zm12 0h2v1h-2z"/>
    <path fill={light} d="M9 7h2v2H9zm0 4h4v1H9zm0 3h4v2H9zM7 9h8v1H7z"/>
    <path fill={sea} d="M4 18h5v1H4zm9 0h5v1h-5z"/>
    <path fill={mint} d="M2 19h4v1H2zm13-2h2v1h-2zm-7 3h5v1H8z"/>
  </>,
  gardenia:<>
    <path fill={ink} d="M5 6V4h2V2h8v2h2v2h2v4h2v3h-2v4h-2v3H5v-3H3v-4H1v-3h2V6z"/>
    <path fill={sun} d="M6 6V5h2V3h6v2h2v2h-1V6h-2V4H9v2H7v2H6zm-2 7h14v2H4zm1 3h12v1H5zm2 2h8v1H7z"/>
    <path fill={red} d="M6 15h10v1H6zm1 2h8v1H7zm8-5h2v3h-2zm1 3h2v2h-2z"/>
    <path fill={mint} d="M2 11h4V9h2v3H2zm12-4h3V6h1v3h-4zm3 4h3v1h-3zm-8 0h3v2H9z"/>
    <path fill="#ff96a1" d="M5 7h3v1h2v3H8v1H5v-1H4V8h1zm9 2h3v1h1v2h-5v-2h1z"/>
    <path fill={light} d="M10 5h3v2h2v2h-2v2h-3V9H8V7h2zM5 13h7v1H5z"/>
    <path fill={sun} d="M10 7h3v2h-3zM6 9h2v1H6zm9 1h1v1h-1z"/>
  </>,
  bottle:<>
    <path fill={ink} d="M8 1h6v3h1v2h-1v1h3v2h2v9h-2v2H5v-2H3V9h2V7h3V6H7V4h1z"/>
    <path fill={sea} d="M9 6h4v2h3v2h2v7h-2v2H6v-2H4v-7h2V8h3z"/>
    <path fill="#354e79" d="M7 9h8v1h2v6H5v-5h2z"/>
    <path fill={sun} d="M9 2h4v2H9zm2 7h1v5h-1zm2 2h1v1h1v2h-2z"/>
    <path fill={mint} d="M8 5h6v1H8zm-3 11h5v1H5zm7 1h4v1h-4zM6 9h1v2H6z"/>
    <path fill={light} d="M10 10v4H7v-1h1v-1h1v-2zM5 11h1v3H5zm5-9h2v1h-2z"/>
    <path fill={red} d="M7 14h9v1h-1v1H9v-1H7z"/>
  </>,
  chime:<>
    <path fill={ink} d="M10 1h2v3h3v1h2v2h1v4h-1v2h-4v3h-1v5H8v-6h1v-2H5v-2H4V7h1V5h2V4h3z"/>
    <path fill={red} d="M7 6h2V5h5v1h2v1H7zm2 10h2v4H9z"/>
    <path fill={sun} d="M10 2h1v2h-1zm-4 9h10v1H6zm4 2h2v2h-2z"/>
    <path fill={mint} d="M6 7h10v1h1v2H5V8h1zM1 7h2v1H1zm1 3h2v1H2zm17-5h2v1h-2z"/>
    <path fill={light} d="M7 7h3v1H7zm-1 1h2v2H6zm6 1h2v1h-2zm-3 7h1v2H9zm9-1h2v1h-2zm-2 1h1v2h-1z"/>
  </>
}
export function Mini({item}:{item:Exhibit}){
 return <svg className="relic" aria-hidden="true" viewBox="0 0 22 22" shapeRendering="crispEdges">{pieces[item]}</svg>
}
export function Mantel({item}:{item:Exhibit}){
 return <div className="relic-mantel" data-testid="home-exhibit" data-piece={item} aria-hidden="true">
   <Mini item={item}/>
   <svg viewBox="0 0 22 6" shapeRendering="crispEdges">
    <path fill={ink} d="M0 0h22v4h-3v2h-4V4H7v2H3V4H0z"/>
    <path fill="#c77d52" d="M1 1h20v2H1z"/><path fill={light} d="M2 1h9v1H2z"/>
    <path fill={mint} d="M16 1h3v1h-3z"/>
   </svg>
 </div>
}
