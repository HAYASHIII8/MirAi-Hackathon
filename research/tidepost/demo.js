// Design sandbox. No server, recordings, persistent IDs or real puzzle content.
const $=id=>document.getElementById(id),safe=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const names=['信社入口','我的模样','同行伙伴','好友拜访','消息','共同小屋','选案','调查','收藏册','章节结算']
const en=['Entry','Portrait','Companion','Visits','Chat','Home','Cases','Inspect','Journal','Return']
const breeds=['狸花','三花','英短','比熊','柴犬','田园犬']
const languages=['中文','English','廣東話']
const S={page:/^#(?:[1-9]|10)$/.test(location.hash)?Number(location.hash.slice(1))-1:0,ui:0,target:1,test:0,name:'小满',hair:1,coat:0,skin:0,breed:1,linked:false,ask:false,chat:'',sent:'',voice:0,pots:[0],draft:1,case:0,hint:0,read:false,checked:false,framed:false,native:0}
const u=(a,b)=>S.ui?b:a, q=(a,b,c)=>[a,b,c][S.target]
const btn=(label,a,kind='',p=false)=>'<button type="button" class="'+kind+'" data-a="'+a+'" aria-pressed="'+p+'">'+label+'</button>'
const select=(label,id,a,val)=>'<label>'+label+'<select id="'+id+'">'+a.map((v,i)=>'<option value="'+i+'" '+(i===val?'selected':'')+'>'+v+'</option>').join('')+'</select></label>'
const title=(a,b)=>'<h2>'+u(a,b)+'</h2>',p=a=>'<p>'+a+'</p>', row=a=>'<div class="row">'+a+'</div>',info=a=>'<div class="note">'+a+'</div>'
const input=(id,v,ph,max=60)=>'<input autocomplete="off" maxlength="'+max+'" id="'+id+'" aria-label="'+ph+'" placeholder="'+ph+'" value="'+safe(v)+'">'
const toast=a=>$('status').textContent=a
const second=()=>S.case===1
function clue(){
 return second()?q('收件簿上的地址是东岸。','The ledger says “East Bank”.','收件簿寫住「東岸」。'):q('玻璃上刻着三道波纹。','Three ripples are etched into the glass.','玻璃上面刻咗三道水紋。')
}
function task(){
 return second()?q('向搭档确认哪一座桥。','Ask your partner which bridge to cross.','問拍檔要過邊條橋。'):q('告诉搭档你看到的数量，再问灯的颜色。','Tell your partner how many you see. Ask for the lamp colour.','講畀拍檔知你見到幾多道水紋，再問盞燈係咩色。')
}
function next(label){return btn(label,'next','primary')}
function lockPractice(){return S.page===7||S.page===8}
function drawPanel(){
 const n=S.page
 const opts=(values,id)=>row(values.map((v,i)=>btn(v,id+i,'',S[id]===i)).join(''))
 const showName=safe(S.name)
 switch(n){
 case 0:return title('海风捎来一封信','A letter on the tide')+p(u('先选一个练习语。你看到的故事和私教会跟着它走。','Choose the language of your clues and private coaching.'))+
 info(u('离线演示，无需登录。请使用虚构昵称和消息。','Offline demo. Use a fictional name and sample messages.'))+
 select(u('我想练习','I want to practise'),'practice',languages,S.target)+next(u('拆开信封 →','Open the letter →'))
 case 1:return title('画一张旅行证','Your travel pass')+'<label>'+u('昵称','Name')+input('name',S.name,u('你的昵称','Your name'),18)+'</label>'+select(u('母语 · 可不填','First language · optional'),'native',[u('不填','Skip'),...languages],S.native)+p(u('发型','Hair'))+opts(u(['短发','侧分','卷发','帽子'],['Crop','Part','Curl','Cap']),'hair')+p(u('外套与肤色','Coat & skin'))+opts(u(['海松','橘红','藤紫','蜜黄'],['Sea','Red','Iris','Gold']),'coat')+opts(['01','02','03'],'skin')+next(u('挑选伙伴 →','Find a companion →'))
 case 2:return title('需要时，轻点我','Tap me when stuck')+'<div class="faces">'+breeds.map((b,i)=>btn('<span class="art"><canvas data-pet="'+i+'"></canvas></span>'+u(b,['Tabby','Calico','Blue','Bichon','Shiba','Local dog'][i]),'breed'+i,'',S.breed===i)).join('')+'</div>'+info(u('我只看你的线索。先找词，再拆句，最后看解释。','Only your clue. First a word, then a phrase, then an explanation.'))+p(q('试试问我「灯塔」怎么说。','Ask me what “lighthouse” means.','試吓問我「燈塔」係咩。'))+next(u('和我出发 →','Travel together →'))
 case 3:return title('门廊上的邀请','A porch invitation')+p('Lin · '+u('好友 · 在线','Friend · Online'))+info(u('公共大厅可跨国见面。只有接受邀请才进家园。','Meet across borders. Visits start with consent.'))+
 (S.linked?btn(u('松手','Let go'),'release'):S.ask?row(btn(u('模拟对方接受','Simulate acceptance'),'accept','solid')+btn(u('婉拒','Decline'),'release')):row(btn(u('邀请牵手','Offer hand'),'ask')+btn(u('邀请拥抱','Offer hug'),'hug')))+
 (S.ask?p(S.ask==='hug'?u('等 Lin 同意拥抱。','Waiting for hug approval.'):u('等 Lin 同意牵手。','Waiting for hand approval.')):'')+next(u('接受拜访 · 看消息 →','Visit & read messages →'))
 case 4:return title('Lin 和 '+showName,'Lin & '+showName)+'<small>'+u('两人家园 · 自由交流','Shared home · Any language')+'</small><div class="bubble">Lin　'+u('灯塔亮了！一起去投信吗？','The beacon is lit. Deliver a letter with me?')+'</div>'+
 (S.sent?'<div class="bubble own">'+safe(S.sent)+' · '+u('仅本地','Local')+'</div>':'')+
 input('message',S.chat,u('发给 Lin · 纯文字','Tell Lin · text only'),300)+row(btn(u('发送','Send'),'send','solid')+btn(u('模拟语音','Mock voice'),'voice'))+
 (S.voice?info(u('仅自己可见 · 模拟转写','Only you · sample transcript')+'<br>Let’s meet at sunset.<br>'+q('日落时见。','Let’s meet at sunset.','日落嗰陣見。')+row(btn(u('撤回样例','Undo sample'),'undo'))):'')+next(u('进入小屋 →','Visit home →'))
 case 5:return title('把绿意留在窗边','A plant by the window')+p(u('选一个落点。相同盆栽可放多件。','Pick a spot. Place more than one pot.'))+opts(u(['左侧','中央','右侧'],['Left','Centre','Right']),'draft')+info(u('已摆 '+S.pots.length+' 盆 · 预览未写入','Placed '+S.pots.length+' · Preview only'))+row(btn(u('确认放置','Place'),'place','solid')+btn(u('取消','Cancel'),'cancel')+btn(u('重置','Reset'),'reset'))+next(u('一起选案 →','Pick a case →'))
 case 6:return title('两封退回的信','Two lost letters')+p(u('2–4 人，最多三国。家园可以跨国，调查小组须同国同练习语。','2–4 people, up to 3 countries. Each investigation room shares a country and a practice language.'))+
 btn(q('01　灯塔缺失的邮戳','01　The Missing Postmark','01　唔見咗嘅郵戳'),'case0','',!second())+
 btn(q('02　东岸的回信','02　Reply from the East Bank','02　東岸嘅回信'),'case1','',second())+info(u('新手练习 · 先读自己的线索，再问 Lin 缺少的信息。','Tutorial · Read your clue and ask Lin for what is missing.'))+next(u('出发 · 模拟分房 →','Depart · simulate split →'))
 case 7:{
 let hints=second()?[q('地址','Ledger','地址'),q('簿上写着……','The ledger says…','簿上面寫住……'),q('说出地点，再问桥名。','Name the place. Ask for the bridge.','講個地名，再問橋名。')]:[q('波纹','Ripple','水紋'),q('刻在玻璃上','Etched into the glass','刻喺玻璃上面'),q('描述数量，别把图案当成颜色。','Describe the count, not the colour.','講數量，唔好當圖案係顏色。')]
 return '<h2>'+q('灯塔 · 值班簿','Beacon · Logbook','燈塔 · 當值簿')+'</h2>'+p(task())+
 (S.read?info(clue()):btn(q('检查玻璃柜','Examine the glass case','睇吓玻璃櫃'),'read','solid'))+
 row(btn(q('问伙伴','Ask pet','問伙伴'),'hint')+btn(q('询问 Lin','Ask Lin','問 Lin'),'check'))+
 (S.hint?p('◆ '+S.hint+'/3　'+hints[S.hint-1]):'')+
 (S.checked?'<div class="bubble">Lin · '+(second()?q('走木桥。','Take the wooden bridge.','行木橋。'):q('是琥珀色的。','It’s amber.','係琥珀色。'))+'</div>':'')+
 (S.read&&S.checked?row(btn(second()?q('东岸 · 木桥','East · Wood','東岸 · 木橋'):q('三道 · 琥珀','Three · Amber','三道 · 琥珀'),'next','primary')+btn(second()?q('西岸 · 石桥','West · Stone','西岸 · 石橋'):q('两道 · 蓝','Two · Blue','兩道 · 藍'),'wrong')):'')
 }
 case 8:return title('一枚潮印','A tide seal')+info(q('纪念物 · 林与我的第一封信','Keepsake · Our first letter','紀念品 · 我同 Lin 嘅第一封信'))+p(u('只展示共同经历。私教内容留给自己。','Only shared memories go on display. Coaching stays private.'))+next(u('装框并回家 →','Frame & return →'))
 case 9:return title('灯亮着，信到了','Home, with a letter')+p(u('Lin 和你 · 海湾信社','Lin & you · Tidepost'))+info(q('试着不用提示复述刚才的发现。','Try describing your discovery without help.','試吓唔睇提示，講返你頭先嘅發現。'))+btn(u('重播盖章动画','Replay stamp'),'replay','solid')+btn(u('回小屋看相框','See the frame'),'jump5')+btn(u('从头体验','Start over'),'restart')
 }
}
let src=sheet(),clock=0,anim=0,composing=false
function paintNow(){
 const kind=['bay','wardrobe','pet','bay','chat','home','night','clue','shelf','finish'][S.page]
 const pots=[...S.pots]
 if(S.page===5&&S.draft>=0&&!pots.includes(S.draft))pots.push(S.draft)
 paint(src,kind,clock,{...S,pots,linked:S.linked&&S.page===3,gift:S.framed})
 if(S.page===5&&S.draft>=0){let {r}=pen(src);for(let j=0;j<7;j++)r(117+S.draft*50+j*4,149,2,2,sun)}
 if(S.page===9){
  let {tag,star,r}=pen(src),y=43+Math.max(0,70-clock*5)
  tag(173,y);if(clock>=14){star(163,43);star(194,55)}else r(166,33,26,28,deep);if(clock<14)tag(173,y)
 }
 if(S.page===1||S.page===2){
  const crop=sheet(120,70)
  pen(crop).c.drawImage(src,112,119,120,70,0,0,120,70)
  showAt($('world'),crop,7)
 }else showAt($('world'),src)
}
function render(){
 clearInterval(anim);clock=0;toast('')
 const n=S.page
 $('back').textContent=$('film-link').textContent=u('无声概念片 ↗','Silent film ↗')
 document.documentElement.lang=S.ui?'en':'zh-CN'
 $('opts').innerHTML=select(u('界面语','Menus'),'ui',['中文','English'],S.ui)+select(u('练习语','Practice'),'target',languages,S.target)+select(u('测试状态','Test state'),'test',u(['正常','空白','错误','断线','长文','输入法'],['Normal','Empty','Error','Offline','Long text','IME']),S.test)
 $('strip').innerHTML=names.map((a,i)=>btn('<span class="num">'+String(i+1).padStart(2,'0')+'</span>'+u(a,en[i]),'jump'+i,'',i===n)).join('')
 $('scene').textContent=n===7?q('灯塔 · 南窗','Beacon · South window','燈塔 · 南窗'):u(names[n],en[n])
 $('mode').textContent=u('离线原型 · '+(n+1)+' / 10','OFFLINE · '+(n+1)+' / 10')
 $('line').textContent=n===7?task():[u('从一封退信，找到说话的理由。','Let a lost letter start the conversation.'),u('出发之前，先让朋友认出你。','Make yourself easy to spot.'),u('伙伴在身边，解释只给你。','A friend by your side. Private help.'),u('对方同意后才靠近。','Approach only after a yes.'),u('想聊天，随时回家。','Come home for a chat.'),u('金色虚线标出预览位置。','Gold dashes mark a preview.'),u('先在一起，再分头找线索。','Meet first, then investigate.'),'',u('和谁一起找到，比稀有度重要。','The company matters more than rarity.'),u('下一次，换你来引路。','Lead the way next time.')][n]
 $('tip').textContent=u('设计试验 · 可按上方编号跳转，或沿主按钮走完全程。Lin 为脚本伙伴，场景不接入真实账号。','Design study · Jump by number or follow the main action. Lin is scripted.')
 $('notice').textContent=u('无网络、无录音、无真实存档 · 粤语为待审样稿','No network, recording or persistence · Cantonese draft')
 let body=drawPanel(),demo=S.test
 let tip=['',info(u('这里还没有记录。试试从头体验。','Nothing here yet. Start a new visit.')), '<div class="warn">'+u('这次没有成功。输入还在，检查后重试。','Could not finish. Your draft is safe. Retry.')+'</div>', '<div class="warn">'+u('连接中断 · 保留草稿，等待重新同步。','Offline · Draft kept. Awaiting sync.')+'</div>', '<div id="long" tabindex="0">'+(task()+' '+clue()+' ').repeat(8)+'</div>', info(u('组合输入中 · 回车只选字。请试用本机输入法。','Composing · Enter selects a candidate. Try a local IME.'))][demo]
 if(demo===5&&n!==4)body=input('message',S.chat,'IME',300)+body
 $('side').innerHTML='<div class="cap">TIDEPOST　/　'+('0'+(n+1)).slice(-2)+'</div>'+tip+(demo?btn(u('恢复正常','Reset state'),'clear'):'')+(demo===1?'':body)
 if(demo===3)$('side').querySelectorAll('button:not([data-a=clear])').forEach(b=>b.disabled=true)
 document.querySelectorAll('[data-pet]').forEach(e=>{let a=sheet(13,9);pen(a).pet(6,8,+e.dataset.pet);showAt(e,a,4)})
 paintNow()
 if(n===9&&!matchMedia('(prefers-reduced-motion:reduce)').matches)anim=setInterval(()=>{clock++;paintNow();if(clock>=28)clearInterval(anim)},75)
 else if(n===9){clock=28;paintNow()}
}
function jump(n){
 S.page=n;S.test=0;location.hash=n+1;render()
 if(innerWidth<750)$('scene').scrollIntoView({block:'start'})
}
document.addEventListener('compositionstart',()=>composing=true)
document.addEventListener('compositionend',()=>composing=false)
document.addEventListener('input',e=>{const a=e.target;if(a.id==='name')S.name=a.value;if(a.id==='message')S.chat=a.value})
document.addEventListener('change',e=>{
 let a=e.target;if(a.tagName!=='SELECT')return
 let k=a.id==='practice'?'target':a.id
 if(k==='target'&&lockPractice()){a.value=S.target;toast(u('回家后可更换练习语。','Change practice language after returning.'));return}
 S[k]=+a.value;render()
})
document.addEventListener('keydown',e=>{if(e.key==='Enter'&&!e.isComposing&&!composing&&e.keyCode!==229&&e.target.id==='message'&&S.page===4&&S.test!==3){e.preventDefault();action('send')}})
document.addEventListener('click',e=>{const a=e.target.closest('[data-a]');if(a&&!a.disabled)action(a.dataset.a)})
function action(a){
 if(composing)return
 let m=a.match(/^([a-z]+)([0-9]+)$/)
 if(m){if(m[1]==='jump'){jump(+m[2]);return}S[m[1]]=+m[2];if(m[1]==='case'){S.read=S.checked=false;S.hint=0}render();return}
 switch(a){
 case 'restart':location.hash='1';location.reload();return
 case 'next':
  if(S.page===1&&!S.name.trim())return toast(u('请填写昵称。','Choose a name.'))
  if(S.page===6)S.framed=false
  if(S.page===8)S.framed=true
  jump(S.page+1);return
 case 'voice':S.voice=1;break
 case 'undo':S.voice=0;break
 case 'send':if(!S.chat.trim()||/https?:|data:|blob:|image[/]|<img|[.](png|gif|jpe?g|webp)/i.test(S.chat))return toast(u('请输入纯文字。','Plain text only.'));S.sent=S.chat;S.chat='';break
 case 'ask':case 'hug':S.ask=a;break
 case 'accept':S.linked=true;S.ask=false;break
 case 'release':S.linked=S.ask=false;break
 case 'place':if(S.draft<0||S.pots.includes(S.draft))return toast(u('请选一个空位。','Pick a free slot.'));S.pots.push(S.draft);S.draft=-1;break
 case 'reset':S.pots=[0];S.draft=1;break
 case 'cancel':S.draft=-1;break
 case 'hint':S.hint=S.hint%3+1;break
 case 'read':S.read=true;break
 case 'check':S.checked=true;break
 case 'wrong':return toast(q('再和搭档核对一次。','Check again with your partner.','再同拍檔對一對。'))
 case 'clear':S.test=0;break
 }
 render()
}
for(let event of ['paste','drop','dragover'])document.addEventListener(event,e=>{if(event!=='paste'||e.clipboardData?.files.length){e.preventDefault();toast(u('只接受文字。','Text only.'))}})
window.addEventListener('resize',paintNow)
window.addEventListener('hashchange',()=>{const n=Number(location.hash.slice(1))-1;if(Number.isInteger(n)&&n>=0&&n<10&&S.page!==n){S.page=n;render()}})
branded();render()
