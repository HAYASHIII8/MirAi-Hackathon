// This screen precedes authenticated assets. Keep it script-free and never
// include the UILanguage controls in the credential submission.
const line=(zh,en,yue)=>`<span lang="zh">${zh}</span><span lang="en">${en}</span><span lang="yue">${yue}</span>`
// Shared rendering only. Credentials never enter the template.
export const gate = failed => `<!doctype html><html lang=zh><meta charset=utf-8><meta name=viewport content="width=device-width,initial-scale=1,viewport-fit=cover"><title>MirAi · 试玩入口</title>
<style>
*{box-sizing:border-box}body{margin:0;min-height:100dvh;display:grid;place-items:center;background:linear-gradient(#161932 60%,#342944 60% 61%,#261f38 61%);color:#fff1ce;font:16px/1.6 monospace;padding:max(22px,env(safe-area-inset-top)) max(20px,env(safe-area-inset-right)) max(22px,env(safe-area-inset-bottom)) max(20px,env(safe-area-inset-left))}
main{position:relative;width:min(100%,390px);padding:32px 24px;background:#302944;border:4px solid #121225;box-shadow:inset 0 0 0 3px #966477,0 8px #100e21}
main:before,main:after{content:"";position:absolute;top:0;bottom:0;width:10px;border-block:10px solid #ffc777}main:before{left:0}main:after{right:0}
small{color:#97e0cc;letter-spacing:2px}h1{font: bold 44px monospace;color:#ffd287;text-shadow:0 4px #924858;margin:14px 0}p{margin-bottom:0;color:#ffca99}input,button{display:block;width:100%;padding:12px;margin-top:12px;border:3px solid #17152c;background:#18162b;color:inherit;font:18px monospace;border-radius:0}button{background:#ffcf80;color:#322338;box-shadow:inset 0 -5px #cd7653;cursor:pointer}
main{width:min(100%,400px);min-width:0;padding:22px}
body{grid-template-columns:minmax(0,1fr);background:linear-gradient(#161932 46%,#302953 46% 53%,#59385b 53% 60%,#291e38 60%)}
nav{display:flex;align-items:center;flex-wrap:wrap;gap:12px;border-bottom:2px dashed #75516a}
nav label{display:flex;align-items:center;min-height:44px;font-size:14px;cursor:pointer}
nav input{display:inline-block;width:14px;height:14px;margin:0 4px 0 0;accent-color:#80e2c4}
span[lang]{display:none}
main:has(#zh:checked) [lang=zh],main:has(#en:checked) [lang=en],main:has(#yue:checked) [lang=yue]{display:inline}
@supports not selector(:has(*)){span[lang=zh]{display:inline}}
h1{font-size:36px;margin:15px 0 12px}
.trestle{width:100%;height:44px;display:block;margin-bottom:12px}
p{font-size:14px}button:active{background:#90e0bf}
</style><main>
<nav><label><input type=radio name=lang id=zh checked>简中</label><label><input type=radio name=lang id=yue>粵語</label><label><input type=radio name=lang id=en>EN</label></nav><h1><svg aria-hidden="true" width="44" height="36" viewBox="0 0 11 9" shape-rendering="crispEdges"><path fill="#ffd287" d="M2 0h7v1h1v6H1V1h1zM2 7h2v1H2zm5 0h2v1H7zM1 8h2v1H1zm7 0h2v1H8z"/><path fill="#bd5260" d="M2 1h7v5H2z"/><path fill="#fff6da" d="M3 2h2v2H3zm3 0h2v2H6zM2 5h1v1H2zm6 0h1v1H8z"/></svg> MirAi</h1><svg class="trestle" aria-hidden="true" shape-rendering="crispEdges" viewBox="0 0 160 22"><path fill="#191933" d="M0 19h160v3H0zM4 9h18v10H4zM1 6h24v3H1zM135 8h19v11h-19zM140 5h8v3h-8z"/><path fill="#eea764" d="M6 11h3v5H6zm6 0h6v8h-6zm126 0h4v3h-4zm7 0h4v3h-4z"/><path fill="#ffedc3" d="M43 2h1v5h-1zM41 4h5v1h-5zM108 6h2v2h-2zM122 1h6v2h-6v5h6v2h-6V8h-2V3h2z"/><path fill="#d96554" d="M52 8h45v2h4v3h3v6H52z"/><path fill="#ffcd83" d="M54 10h6v5h-6zm9 0h6v5h-6zm9 0h6v5h-6zm9 0h6v5h-6zm11 0h5v5h-5zm-40 7h52v1H52z"/></svg>
<form method=post><label>${line('夜行列车 · 试玩口令','Night Express · Playtest pass','夜行列車 · 試玩口令')}<input name=p type=password required autocomplete=current-password></label><button>${line('进入车站','Enter station','入車站')} →</button></form><p role=status>${failed?line('口令不正确，请重试','Incorrect pass. Try again.','口令唔啱，請再試。'):line('进站后，输入六位房间码与朋友汇合。','Use a six-character room code inside to meet friends.','入站後輸入六位房間碼，同朋友會合。')}</p></main></html>`
