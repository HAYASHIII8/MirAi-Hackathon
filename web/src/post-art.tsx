// Tide Post artwork, drawn on integral cells. Art indices match the gift
// order first and then the nine landmarks in reading order.
const inks:Record<string,string>={k:'#2c223c',r:'#d14d4d',o:'#fe9246',y:'#ffd363',w:'#fff3d4',g:'#37927b',m:'#8ed676',b:'#55a6bb',s:'#896065'}
const sprites=[
 ['....kk....','...krk....','..kork....','.kyyrk....','kkkkkkkkkk','.kwyyyywk.','..kbbbbk..','...kkkk...'],
 ['...kkkk...','..kyyyyk..','.krrrrrrk.','.kroyyork.','.kroyyork.','..krrrrk..','...kyyk...','....kk....'],
 ['...kkkk...','..kwyywk..','.kywyywyk.','kywywwywyk','kywywwywyk','.kyyyyyyk.','..korrok..','...kkkk...'],
 ['...kk.kk..','..krkkyyk.','.koyryok..','..krrok...','.kgkkgmkk.','..kmkgmk..','...kgkk...','....k.....'],
 ['..kk......','..kwkkkk..','..krrrrk..','..kkkkkk..','..kk......','kkkkkkkkkk','.ksk..ksk.','.kkk..kkk.'],
 ['...k..k...','..k..k....','kkkkkkkk..','kwyyyywkkk','kwwwwwkk.k','.kwooowkkk','..kkkkk...','.kkkkkkk..'],
 ['...kkkk...','..kmmmgk..','.kmgmmmgk.','kmgmmmmggk','kgggmgmggk','.kkkggkkk.','...ksk....','..ksssk...'],
 ['..kk..kk..','.korkkyrk.','.kyrkkrok.','..kkggkk..','kkkkkkkkkk','.kooyyook.','.krrrrrrk.','..kkkkkk..'],
 ['....kk....','...krrk...','..koorkk..','.kkkkkkkk.','..kykkyk..','..kyyyyk..','..kwwwwk..','..kkkkkk..'],
 ['..kkkkkk..','.koooorrk.','kkkkkkkkkk','.kk.k..kk.','.kk....kk.','kssssssssk','kwwwwwwwwk','.kkkkkkkk.'],
 ['...kyyk...','..kkkkkk..','..kwwwwk..','..krrrrk..','..kwwwwk..','.krrrrrrk.','.kwwkkwwk.','kkkkkkkkkk'],
 ['...kkk....','..kyyykk..','.kyoyyyyk.','kyyoyoyyyk','koyyyoyyok','koyyyyyook','.koooorrk.','..kkkkkk..'],
 ['.kk....kk.','.kwk..kwk.','..kwkkwk..','...kyyk...','..kwkkwk..','.kwkyykwk.','.kkwrrwkk.','..kkkkkk..']
]
export function Icon({index}:{index:number}){
 return <svg aria-hidden="true" className="tidal-icon" viewBox="0 0 10 8" shapeRendering="crispEdges">
  {sprites[index].map((row,y)=>Array.from(row,(c,x)=>inks[c]&&<rect key={x} x={x} y={y} width="1" height="1" fill={inks[c]}/>))}
 </svg>
}
export function WallPost({route}:{route:0|1}){
 return <svg className="tidal-wall" viewBox="0 0 36 25" aria-hidden shapeRendering="crispEdges">
  <path fill="#2c223c" d="M0 2h36v23H0z"/><path fill="#ffe2a4" d="M2 4h32v19H2z"/>
  <path fill={route?'#51437f':'#ff9162'} d="M4 6h28v15H4z"/>
  <path fill="#fff3bb" d="M21 8h5v1h1v4h-7V9h1z"/>
  <path fill="#46658a" d="M4 14h28v7H4z"/><path fill="#76bfc0" d="M4 15h15v1H4zm18 2h10v1H22zM8 19h15v1H8z"/>
  {route?<><path fill="#302545" d="M6 11h13v7H6z"/><path fill="#e96673" d="M5 11h15v2H5zM7 9h11v2H7zM8 15h2v2H8zm5 0h3v2h-3z"/><path fill="#ffec94" d="M8 10h2v3H8zm5 0h2v3h-2zm-2 4h2v2h-2z"/></>:<>
   <path fill="#332e51" d="M8 10h8v2H8zm2-3h4v10h-4zM6 17h13v4H6z"/>
   <path fill="#ffcb6a" d="M11 8h2v2h-2zm0 5h2v2h-2z"/>
  </>}<path fill="#ec6051" d="M17 0h3v5h-3z"/>
 </svg>
}
export function Postmark({route}:{route:0|1}){
 return <svg className="tidal-mark" viewBox="0 0 36 22" shapeRendering="crispEdges" aria-hidden>
  <g fill={route?'#78436c':'#af4143'}>
   <path fillRule="evenodd" d="M21 0h8v2h4v3h2v3h1v6h-1v3h-2v3h-4v2h-8v-2h-4v-3h-2v-3h-1V8h1V5h2V2h4zM21 2v2h-3v3h-1v8h1v3h3v2h8v-2h3v-3h1V7h-1V4h-3V2z"/>
   <path d="M0 7h4V6h5v1h5v2H8V8H5v1H0zm0 4h4v-1h5v1h5v2H8v-1H5v1H0zm0 4h4v-1h5v1h5v2H8v-1H5v1H0z"/>
   <path d={route?'M23 5h4v3h3v4h-3v2h-1v3h-2v-3h-2v-2h-2V8h3z':'M24 5h2v8h-2zM22 8h1v4h-4v-1h1v-1h1V9h1zm5 1h1v1h1v1h1v1h-3zm-8 5h12v1h-1v1h-1v1h-8v-1h-1v-1h-1z'}/>
  </g>
 </svg>
}
