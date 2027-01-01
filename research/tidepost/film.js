branded()
const get=id=>document.getElementById(id), film=get('movie'), tape=sheet(),f=film.getContext('2d'),bar=get('scrub')
const words=['一封寄不出去的信','你来读，我来问。','Three ripples. What colour is the lamp?', "Lin    /    It's amber.",'两个人，补全一封信。','潮汐信社     /     下一封，一起拆。']
function frame(t){
 let j=Math.min(5,Math.floor(t/4)), a=t-j*4, tick=Math.floor(a*8),dx=Math.round(Math.min(1,a/3)*41)
 paint(tape,['bay','home','clue','night','shelf','finish'][j],tick,{x:[125+dx,144+dx,155+dx,190,164,164][j],coat:3,breed:1,linked:j===1&&a>2})
 const {tag,r,rim,star,seal,line}=pen(tape)
 if(j===1&&a>1.3){tag(173,144-Math.floor(Math.min(a-1.3,1)*10));star(189,134)}
 if(j===2)for(let k=0;k<3;k++)if(a>.4+k*.35)line(191,116+k*5,225,116+k*5,sun,2)
 if(j===3){
   rim(77,68,206,58,pearl);rim(80,71,200,52,ivory,bark);seal(91,89);tag(254,79)
   for(let k=0;k<3;k++)r(119,84+k*11,Math.round(Math.min(Math.max(0,a*1.3-.5*k),1)*(112-k*15)),3,sea)
   if(a>2)star(248,102,coral)
 }
 if(j===4){let v=Math.min(69,Math.round(40*a));tag(105+v,142);tag(243-v,142);if(a>2){seal(173,140);star(158,145);star(199,145)}}
 if(j===5&&a>1){star(165,38);star(194,47)}
 if(j<5&&a>3.55)for(let x=0;x<360;x+=8)r(x,0,8,Math.max(0,Math.round((a-3.55)*530)-(x%24)),ink)
 f.imageSmoothingEnabled=false;f.fillStyle=ink;f.fillRect(0,0,1152,648);f.drawImage(tape,36,9,1080,630)
 const text=(s,x,y,size,a='center',col=ivory)=>{f.textAlign=a;f.font='bold '+size+'px "Segoe UI","Microsoft YaHei",sans-serif';f.fillStyle=col;f.fillText(s,x,y)}
 f.fillStyle=ink;f.fillRect(36,552,1080,87);f.fillRect(36,9,276,41)
 text('MIRAI   /   概念演示   •   0'+(j+1),56,37,19,'left',sun)
 text(words[j],576,598,j===2?38:43)
 f.fillStyle=coral;f.fillRect(36,633,Math.floor(t*45),6)
 get('time').textContent=t.toFixed(1)+' / 24s';bar.value=t
}
let playing=false,start=0,id,t=0
function run(now){if(!playing)return;t=Math.min(24,(now-start)/1000);frame(t);if(t>=24)stopFilm();else id=requestAnimationFrame(run)}
function stopFilm(){playing=false;cancelAnimationFrame(id);get('play').textContent=t===24?'重播':'播放'}
function playFilm(){if(playing){stopFilm();return}playing=true;if(t>=24)t=0;start=performance.now()-t*1000;get('play').textContent='暂停';id=requestAnimationFrame(run)}
bar.oninput=()=>{t=+bar.value;stopFilm();frame(t)}
get('play').onclick=playFilm
B.shots.forEach(([range,title],j)=>{let b=document.createElement('button');b.textContent=range+' '+title;b.onclick=()=>{t=4*j+1.5;stopFilm();frame(t)};get('shots').append(b)})
frame(0)
