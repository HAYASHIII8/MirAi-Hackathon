/* MirAi · Tidepost / original integer grid artwork. No loaded textures. */
const C={ink:'#21233D',deep:'#313458',slate:'#46537A',sea:'#216C72',lagoon:'#419694',foam:'#9FDDC9',ivory:'#FFF4D8',pearl:'#F3DFB9',red:'#AC4143',coral:'#F47B58',sun:'#FFC56F',ember:'#D48655',bark:'#67404B',earth:'#99534A',leaf:'#447665',moss:'#84AF66',lime:'#D3D678',blue:'#8BB2D3',lilac:'#B3A2D6'}
const {ink,deep,slate,sea,lagoon,foam,ivory,pearl,red,coral,sun,ember,bark,earth,leaf,moss,lime,blue,lilac}=C
function sheet(w=360,h=210){
 let cv=document.createElement('canvas');cv.width=w;cv.height=h;return cv
}
function pen(cv){
 const c=cv.getContext('2d')
 c.imageSmoothingEnabled=false
 let seed=1723,rand=(n)=>{seed=seed*16807%2147483647;return Math.floor(seed*n/2147483647)}
 const r=(x,y,w,h,a)=>{c.fillStyle=a;c.fillRect(Math.round(x),Math.round(y),Math.round(w),Math.round(h))}
 const rim=(x,y,w,h,a,b=ink)=>{r(x,y,w,h,b);r(x+1,y+1,w-2,h-2,a)}
 const line=(x,y,u,v,a,z=1)=>{let n=Math.max(1,Math.abs(u-x),Math.abs(v-y));for(let i=0;i<=n;i++)r(x+(u-x)*i/n,y+(v-y)*i/n,z,z,a)}
 const oval=(x,y,w,h,a)=>{for(let j=-h;j<=h;j++){let n=Math.round(w*Math.sqrt(1-j*j/(h*h)));r(x-n,y+j,n*2+1,1,a)}}
 const stamp=(arr,x,y,p)=>arr.forEach((row,j)=>[...row].forEach((v,i)=>{if(p[v])r(x+i,y+j,1,1,p[v])}))
 const star=(x,y,v=ivory)=>{r(x-2,y,5,1,v);r(x,y-2,1,5,v);r(x,y,1,1,sun)}
 const tag=(x,y)=>{rim(x,y,12,9,ivory);line(x+1,y+1,x+6,y+5,coral);line(x+6,y+5,x+10,y+1,coral);r(x+5,y+4,2,2,red)}
 function human(x,y,hair=0,coat=0,skin=0,f=0,dir=1){
  const a=[bark,deep,earth,slate][hair],b=[lagoon,coral,lilac,sun][coat],s=['#FFD5A0','#CC845B','#94544D'][skin]
  let px=x-8,py=y-18
  const p={k:ink,h:a,c:b,s,g:sun,w:ivory,d:deep,z:earth}
  const rows=[
   '.....kkkkkk.....','...kkhhhhhhkk...','..khhwwhhhhhhk..','..khhhhhhhhhhhk.','..khhhhhhhhhwhk.','..khhhsshhsshhk.','..khsssssssshkk.','..ksssksssskssk.','..ksssksssskssk.','...kssszsssssk..','....kkkkkkkkk...','...kggggggggk...','..kcchccccgckk..','..kskcccccgkck..','..kkkcccccgksk..','....kddddddkk...']
  if(hair===1){rows[0]='..kk.kkkkkk.....';rows[5]='..khshshshshhhk.'}
  if(hair===2){rows[1]='.kkkkhhhhhhkk...';rows[9]='.khkssszsssskkh.'}
  if(hair===3){rows[0]='..kkkkkkkkkkk...';rows[3]='.kggggggggggggk.'}
  if(dir<0)rows.forEach((q,i)=>rows[i]=[...q].reverse().join(''))
  stamp(rows,px,py-(f%2),p)
  for(let j=0;j<2;j++){let u=px+4+5*j+(f===1?-j:f===3?j:0),v=y-(f===1&&j===0||f===3&&j===1?1:0);r(u,py+15,3,3,deep);r(u-1,v-1,5,2,ink);r(u,v-1,3,1,earth)}
 }
 function pet(x,y,i=0,f=0){
  let a=[ember,ivory,slate,ivory,ember,earth][i],b=[bark,earth,blue,pearl,ivory,sun][i]
  let rows=['.kk...kk.....','.khkkkhk.....','.kahhaak...kk','kaaaaaaak.kak','kakaaakak.ka.','kaaabwaahhak.','.kccccaaaak..','.kawkakwakk..','.kkk..kkk....']
  if(i===1)rows[3]='khhaaaaak.kak'
  if(i===2)rows[2]='kaaaaaaak..kk'
  if(i>=3){rows[0]='..kkkkk......';rows[1]='.khhaaahk....';rows[2]='khhaaaahhk.kk';rows[3]='khaaaaaahkkak';rows[5]='.kaawkwahhak.'}
  if(i===3){rows[0]='.kkkkkkk.....';rows[2]='kaaaaaaaak.kk';rows[4]='kakaaakakk.ak'}
  if(i===4){rows[0]='.kk...kk.....';rows[3]='kaawawaakkkak';rows[2]='khaaaaahk..kk'}
  if(f===1||f===3){rows[1]=rows[1].slice(0,10)+'kk.';rows[2]=rows[2].slice(0,10)+'kak';rows[8]=f===1?'..kk.kk......':'kk.....kk....'}
  if(f===4)rows[4]='kwwaawwakk.ka'
  stamp(rows,x-6,y-8,{k:ink,a,h:b,b:ink,w:ivory,c:i%2?coral:foam})
 }
 function seal(x,y){
  stamp(['.kkk......kkk.','.kgwkkkkkkwtk.','.kgggggggtttk.','kgggggwwgttttk','kggggwwwwttttk','kgkkwwwwwkktwk','kwkkwwwwwkkwwk','kwwwwwkkwwwwwk','.kwwwwwwwwwwk.','..kkrrrrrrkk..','...krwwwwrk...','....krrrrk....'],x,y,{k:ink,g:sun,t:lagoon,w:ivory,r:coral})
 }
 function pot(x,y){
  rim(x-5,y-7,11,8,earth);r(x-6,y-8,13,3,ember);r(x-2,y-5,2,4,coral)
  for(let i=-2;i<=2;i++){let u=x+i*3,v=y-16+Math.abs(i)*2;line(x,y-8,u,v,leaf);oval(u,v,3,4,i%2?moss:leaf);r(u-2,v-2,2,2,lime)}
 }
 function light(x,y){
  r(x-2,y-7,5,12,ink);rim(x-4,y-5,9,9,ember);r(x-2,y-4,5,7,sun);r(x-1,y-3,3,5,ivory)
 }
 function tree(x,y,k=1){
  r(x-3*k,y-21*k,7*k,22*k,bark);r(x-3*k,y-18*k,2*k,17*k,earth)
  for(const [dx,dy] of [[-7,-17],[6,-18],[0,-26]]){
   oval(x+dx*k,y+dy*k,10*k,8*k,sea);oval(x+dx*k-1,y+dy*k-3,9*k,7*k,leaf)
   oval(x+dx*k-2,y+dy*k-5,8*k,5*k,moss)
   for(let j=0;j<9;j++)r(x+(dx+rand(12)-7)*k,y+(dy+rand(7)-9)*k,k*2,k,j%3?lime:leaf)
  }
 }
 return {c,r,rim,line,oval,rand,stamp,star,tag,human,pet,seal,pot,light,tree}
}
function paint(cv,kind='bay',t=0,opt={}){
 const {r,rim,line,oval,star,rand,tag,human,pet,tree,pot,light,seal}=pen(cv)
 const night=['night','clue','chart'].includes(kind),inside=['home','chat','wardrobe','finish','pet','shelf'].includes(kind)
 const sky=night?[ink,deep,slate,'#52638B',blue]:['#527C92','#82B6BB','#FFBE94','#FFD195',ivory]
 const seaColors=night?[slate,sea,'#274665',deep]:[foam,lagoon,sea,'#255664']
 for(let j=0;j<5;j++)r(0,j*21,360,22,sky[j])
 for(let i=0;i<48;i++){let x=rand(360),y=rand(83);if(night)r(x,y,1,1,ivory);else r(x,y,rand(22)+4,rand(2)+1,y<45?blue:ivory)}
 oval(245,52,20,20,ivory);if(night)oval(252,46,18,18,slate)
 for(let i=0;i<3;i++)for(let x=0;x<360;x+=3){
  let h=12+Math.round(Math.sin(x/26+i*5)*8+Math.sin(x/9+i)*3)+rand(4)-i*4
  r(x,99-h,3,50,[night?deep:blue,night?slate:lagoon,sea][i])
 }
 for(let i=0;i<4;i++)r(0,99+i*28,360,28,seaColors[i])
 for(let i=0;i<230;i++){let x=rand(363),y=100+rand(110);r((x+Math.floor(t/2)*(i%3))%360,y,rand(12)+1,1,Math.abs(x-245)<(y-89)/2?sun:i%3?lagoon:foam)}
 for(let i=0;i<5;i++){let x=151+i*9+Math.floor(t/5)%20,y=35+Math.round(6*Math.sin(i));line(x-2,y-1,x,y+1,deep);line(x,y+1,x+2,y-1,deep)}
 // Light house on a distant outcrop
 oval(302,101,38,6,deep);oval(302,97,34,5,leaf)
 rim(296,48,14,49,pearl);r(297,58,12,9,red);r(297,78,12,9,red);r(304,49,4,46,earth)
 rim(292,36,22,13,deep);r(295,38,16,9,sun);r(298,39,9,7,ivory);r(302,37,2,11,earth)
 for(let j=0;j<7;j++)r(301-2*j,29+j,4+4*j,1,red)
 if(night)for(let x=225;x<295;x+=2){let rad=Math.floor((300-x)/10);r(x,42-rad,2,rad*2+1,'#FFD07C44')}
 // jetty
 for(let j=0;j<5;j++){let y=144+j*9;r(0,y,301,9,ink);for(let x=0;x<300;x+=30){r(x,y+1,29,8,night?bark:earth);r(x,y+1,29,1,night?earth:ember);r(x+rand(10),y+3,14,1,bark)}}
 for(let x of [20,59,106,251,291]){rim(x,179,9,31,bark);r(x+1,180,7,4,ember);r(x,185,9,2,pearl)}
 if(!inside){
  tree(34,146,3);tree(92,119,2)
  rim(47,76,94,72,earth);for(let j=79;j<146;j+=6)r(49,j,90,4,ember)
  rim(100,95,22,53,ink);r(102,98,18,48,sea);r(105,101,12,24,sun);r(105,107,12,2,bark);r(108,101,1,23,bark);r(115,131,2,2,ivory)
  rim(56,96,32,32,bark);r(59,99,26,25,sun);r(61,101,22,14,ivory);r(70,97,3,28,earth);r(58,111,28,2,earth)
  rim(67,39,12,24,red);rim(65,37,16,5,earth)
  for(let j=0;j<21;j++){let x=54-Math.floor(j*.84);r(x,47+j*2,80+2*Math.floor(j*.84),2,j%3===0?ink:night?deep:sea);for(let i=0;i<8;i++)r(x+2+i*11,47+j*2,4,1,night?slate:lagoon)}
  r(35,87,119,5,bark);r(35,87,119,2,sun)
  for(let i=0;i<6;i++)oval(71-i*5,31-i*5,2+i,1+Math.floor(i/2),night?slate:pearl)
  for(let x of [56,67,78,89])pot(x,145)
  rim(152,107,5,42,bark);rim(146,103,17,17,red);tag(148,106)
  rim(265,97,5,63,bark);r(250,97,20,3,earth);r(253,99,1,9,ink);light(253,111)
  for(let x=129;x<267;x++){let y=Math.round(78+(x-129)*.14+Math.sin((x-129)/138*Math.PI)*16);r(x,y,1,1,ink);if(x%13===0)r(x-1,y+1,3,4,x%2?sun:ivory)}
  if(kind==='clue'||kind==='chart'){rim(188,100,42,42,bark);rim(190,102,38,31,pearl);tag(203,107);for(let i=0;i<3;i++)r(196,119+4*i,23-i*4,2,earth)}
  tree(329,202,2);tree(3,211,2)
 }else{
  // beam wall, boards, storage and light pools
  r(0,0,360,142,bark)
  for(let x=0;x<360;x+=10){r(x+1,0,9,129,earth);r(x+2,16,1,90,ember)}
  for(let j=0;j<10;j++)for(let x=-j%2*30;x<360;x+=60){
    r(x,120+j*9,60,9,bark);r(x+1,121+j*9,59,8,j%3?earth:'#AF634E');r(x+2,121+j*9,58,1,ember)
    r(x+rand(22),124+j*9,rand(20)+3,1,bark);r(x+3,127+j*9,1,1,sun)}
  for(let x of [0,106,244,349])rim(x,0,11,124,bark)
  for(let y of [3,15,103,114]){r(0,y,360,5,bark);r(0,y,360,1,ember)}
  for(let x of [33,267]){
    rim(x,34,61,60,bark);rim(x+3,37,55,52,sea)
    for(let j=0;j<3;j++)r(x+4,38+j*13,53,13,[deep,slate,blue][j])
    oval(x+42,52,7,7,ivory);for(let i=0;i<25;i++)r(x+rand(52)+4,39+rand(40),1,1,ivory)
    for(let i=1;i<5;i++)r(x+i*12,37,2,52,bark)
    r(x,61,59,3,bark);r(x-3,89,67,4,ember)
    for(let i=0;i<4;i++){r(x+i*3,31,3,54-9*i,red);r(x+58-i*3,31,3,54-9*i,coral)}
  }
  rim(134,47,91,76,bark);rim(145,79,69,42,ink)
  for(let i=0;i<15;i++){let h=8+Math.round(9*(1+Math.sin(i*2+t/3)));r(150+i*4,118-h,4,h,coral);r(151+i*4,118-Math.floor(h*.6),3,Math.floor(h*.6),sun)}
  rim(128,70,103,9,earth);r(130,71,99,2,sun)
  for(let x of [145,211]){r(x,50,3,20,pearl);star(x+1,47)}
  rim(163,30,32,34,ember);rim(166,33,26,28,deep);if(kind==='finish'||opt.gift)tag(173,43);else seal(172,40)
  for(let x of [20,328]){r(x,0,1,38,ink);light(x,42)}
  rim(98,136,169,61,sea);rim(102,140,161,53,lagoon,foam);rim(107,144,151,44,sea,foam)
  for(let i=110;i<255;i+=7){r(i,146,4,2,foam);r(i,184,4,2,foam)}
  rim(32,110,65,27,bark);rim(29,100,71,24,red);rim(34,105,28,16,coral);rim(66,105,28,16,coral);rim(31,119,67,14,earth);r(33,120,62,4,ember)
  for(let i=0;i<3;i++){let x=267+i*20;rim(x,99,22,38,bark);for(let k=0;k<4;k++)r(x+2+k*4,105+k,3,16,[leaf,red,blue,pearl][k]);rim(x+1,123,20,8,earth)}
  for(let x of [15,114,245,340])pot(x,133)
  if(kind==='home'){for(let j=0;j<3;j++)if(opt.pots?.includes(j))pot(129+50*j,147)}
  for(let i=0;i<36;i++)r(rand(357),rand(126),1,1,pearl)
  for(let i=0;i<4;i++){pot(7+i*13,208);pot(311+i*13,208)}
 }
 const x=opt.x??(inside?166:173),y=inside?175:169
 if(kind==='shelf'){rim(121,131,119,49,earth);rim(126,135,109,36,sun);for(let i=0;i<3;i++){rim(132+35*i,140,28,27,deep);tag(140+i*35,149)}}
 else{
   oval(x,y,10,2,ink);human(x,y,opt.hair,opt.coat,opt.skin,t%4)
   oval(x+18,y,7,1,bark);pet(x+18,y,opt.breed,Math.floor(t/3)%4)
   if(!opt.alone&&!['wardrobe','pet','clue'].includes(kind)){let other=opt.linked?x+16:224;oval(other,y-8,9,2,ink);human(other,y-8,2,1,1,0,-1);if(!opt.linked)pet(other+15,y-8,4,1);else star(x+8,y-25)}
 }
 if(kind==='finish')for(let i=0;i<20;i++)star(95+rand(170),30+(rand(135)+t*2)%145,[sun,foam,ivory][i%3])
}
function showAt(canvas,src,limit=99){
 let d=devicePixelRatio||1,host=canvas.parentElement
 const step=[1,2,3,4,5,8,10,20].find(n=>Math.abs(d*n-Math.round(d*n))<1e-6)||1
 const available=Math.floor((host.getBoundingClientRect().width-step)*d)
 let k=Math.max(1,Math.min(Math.floor(available/src.width),Math.floor(limit*d)))
 if(src.width===360&&available>=320*(k+1)&&k<limit*d)k++
 let cols=Math.min(src.width,Math.floor(available/k))
 while(cols>1&&cols<src.width&&Math.abs(cols*k/d-Math.round(cols*k/d))>0.00001&&step*d%1===0)cols--
 const start=Math.floor((src.width-cols)/2)
 if(cols<1)return
 canvas.width=cols*k;canvas.height=src.height*k
 canvas.style.width=canvas.width/d+'px';canvas.style.height=canvas.height/d+'px'
 // Round the layout origin itself before rasterization. An after-paint
 // fractional transform can shift the bottom row out of the clip.
 canvas.style.cssText+=';display:block;transform:none;margin:0;position:relative;left:0;top:0'
 const b=canvas.getBoundingClientRect()
 const left=Math.max(Math.ceil(b.left/step),Math.round((b.left+(available-canvas.width)/d/2)/step))*step
 const dy=Math.ceil(b.top/step)*step-b.top
 canvas.style.left=left-b.left+'px'
 canvas.style.top=dy+'px'
 canvas.style.marginBottom=Math.ceil(dy+1)+'px'
 let c=canvas.getContext('2d');c.imageSmoothingEnabled=false
 c.drawImage(src,start,0,cols,src.height,0,0,canvas.width,canvas.height)
 canvas.dataset.scale=k;canvas.dataset.offset=start
}
function branded(){document.querySelectorAll('[data-seal]').forEach(el=>{let a=sheet(14,12);pen(a).seal(0,0);el.replaceChildren(a);a.style.width='42px';a.style.height='36px'})}
