// Original speech-act feature templates. Every coefficient (including these features)
// is fitted on synthetic drafts. This module can veto a draft, never select a label.
const patterns:Record<string,RegExp>={
 clock:/几点|几多点|几时|啥时|什么时候|何时|咩时间|咩时候|什么时间|多少点|几刻|几多点钟|乜时间|边个时间|哪个时间|几点钟|\b(?:when|what(?:s| is)?(?: the)? time|at what hour|time (?:of|for|is|does|do|are|will|should)|what hour|time please|starting time|how late|how early)\b/,
 span:/几耐|多[久长]|多会儿|几多.{0,2}(?:分钟|钟|日|秒|个字)|几[个多]?[分秒天钟]|多少[天秒时分]|要等|几小时|几个钟|仲有几|多阵|时长|还[要剩得]多久|\b(?:how (?:long|soon|much (?:time|longer)|many (?:more )?(?:hours?|mins?|minutes?|days?|seconds?|weeks?|months?|years?))|duration|time (?:left|remaining)|wait time|how far off)\b/,
 calendar:/几[号年月日]|几多[号年月日]|哪[一個个]?[天日月年周]|边[一個个]?[日年]|(?:星期|礼拜|周)几|[哪咩]个星期|日[期子]|乜嘢日子|咩日子|\b(?:which|what|whats|what is) (?:the )?(?:day|date|week|month|year|weekday)|\bdate (?:is|was|are|of|on)\b/,
 duration:/[一两二三四五六七八九十廿半\d几多个]个?(?:分(?:钟)?|钟头|钟|小时|秒|天|日|刻钟|周|个月|个字)|[一两三四五六七八九十]个半|\b(?:hour[s]?|minutes?|mins?|seconds?|secs?|weeks?|months?|years?|days?)\b/,
 hour:/[两一二三四五六七八九十零\d]点(?:钟|半|[一二三四五六七八九十零\d]|[前后整到见]|$)|[上中下晏朝早傍夜晚]午|朝早|[上下晏]晝|[一二三四五六七八九十\d]号|[0-2]?\d:[0-5]\d|\b(?:[0-9]{1,2} ?[ap]m|noon|midnight|oclock|half (?:past )?|quarter (?:past|to)|[a-z]+ thirty)|\b(?:by|until|around|at|from|about|after|before|till|its|between) (?:one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|\d+)\b/,
 scheduled:/(?:原定|晚点|预计|开始|出发|到达|集合|约好|截止|定在|定喺|时间|推迟|改到|迟咗|延误|迟到|押后|放假|礼拜|星期)|\b(?:schedule|arrive|arrival|departure|delayed|delay|scheduled|monday|tuesday|wednesday|thursday|friday|saturday|sunday|tomorrow|yesterday|weekend|starts?|begins?|closes?|lasts?|finishes?)\b/,
 where:/在哪(?!天)|喺[边哪](?!日)|[係系响][边哪](?!日)|到哪(?![天日年月])|放哪|去边(?!日)|[哪边][里儿处侧頭头度块层]|哪边|哪个(?:方向|角|口|出口|位置|方位)|哪条路|何处|[乜什咩].?地方|乜位|边个(?:位|方向|出口)|边面|边条|边边|搵.{0,4}边|位置|方位|方向|哪一层|站哪|哪个角落|\b(?:where(?:s|abouts)?|what (?:part|side|direction|way)|which (?:side|way|path|road|turn|exit|gate|entrance|route|floor|corner|direction|level)|location|directions? to|how far)\b/,
 navigate:/问路|点[样樣]?(?:[去行走转]|先去)|怎么.{0,8}(?:找|[到走去拐进出回])|怎[样麼么]行|咋[走去]|如何.{0,4}(?:去|走|到)|往哪|朝哪|向哪|行边|拐哪|从哪|点先.{0,4}到|\b(?:how (?:do |can |should |would )?(?:we |i |you |to )?(?:get|reach|find|go|walk|head|make my way)|way to (?:the|a)|how to (?:reach|find|go|get)|guide me to)\b/,
 motion:/[朝向顺往沿走行靠拐转掉][往向前后东南西北左右上下回直过住着里]|[左右]手?拐|[左右]转|直[走行落]|转弯|穿过|过马路|沿.{0,6}[走行]|兜.{0,2}弯|倒退|往回|路口|过了.{0,4}再|头走|[行走][到多][尽前尾]|[上下]楼|[走行转][一两几\d].?[步格]|\b(?:turn|bear|take|go|keep|stay|walk|move|proceed|head|face|look|follow|veer|step|cross|continue|drive|run|climb) (?:a |the |to |on |one |two |three |your |my |another |slightly |heading |toward )?(?:up|down|left|right|straight|north|east|south|west|towards?|ahead|back|along|past|through|across|outside|inside|into|around|forward|road|path|bridge|river|steps?|other)|\b(?:straight (?:on|ahead)|facing (?:the|north|west|east|south)|to your left|steps? (?:back|to)|go upstairs|go downstairs|left or right|right or left)\b/,
 relative:/[左右前后上下内裡外东西南北][侧边面方角头排便]|[上下]边|[左右]手|[左右][上下]|隔[离籬壁]|身后|旁边|斜?对[面过]|走去[左右]|[前背]面|背后|后头|背脊|[中入]间|附近|边上|里[面便]|入面|外[面便]|[上底]下|[东西南北]角|[东西][南北]|侧[边面]|正[上前后下中北南西东]|角落|拐角|[顶底]部|尽头|转角|对住|夹[在咗]|[桌车灯门墙柜树台椅凳床櫈桥屋箱枱架楼][旁底顶下上内外边前后里头尾]|\b(?:under(?:neath)?|over the|below|above|behind|in front of|beside|next to|by the|between|inside|outside|past the|close to|across from|opposite|around the corner|near(?:by)?|alongside|north(?:east|west)?|south(?:east|west)?|east|west|middle|top|bottom|corner|to the (?:left|right)|(?:my|your|our|the|far|upper|lower|on|to|slightly|further|then|bit) (?:left|right)|(?:left|right) of|end of|side of|back of|facing|next door|(?:right|left) side|through the|upstairs|downstairs)\b/,
 located:/(?:喺|响|就在|位于|放在|坐在|藏在|擺喺|摆在|站在|我在|插在|收埋咗|搁在|靠近|挨着|躲在|藏喺|擺咗|我企|我坐|我站)|\b(?:its|im|i am|we are|we re|were|it is|youll find it|stand|wait|sitting|located|placed) (?:just |right )?(?:near|by|in|on|at|outside|inside|beside|across|along)\b/,
 verify:/核[实对]|确认|对一下|对一对|对吓|肯定[是係]|你确定|确定一下|没[听搞弄记]错|没搞反|没弄反|听错|冇.{0,3}错|[听讲说]得[对啱]|理解.{0,6}[对错啱]|理解成|係咁解|理解[的得]是|真係|有冇.{0,4}错|是否[是理]|核[實對]|\b(?:verify|confirm(?:ing)?|double[ -]?check|just (?:to )?(?:check|sure|be sure|make sure|checking)|make sure|is (?:it|this|that) (?:right|correct|true)|did i (?:hear|understand|get|catch|follow|mix)|am i (?:right|understanding)|understood (?:right|correctly)|if i (?:understand|got|follow)|are you sure|have i (?:got|understood|misunderstood)|can i check|my understanding|understand you|my reading)\b/,
 echo:/你.{0,5}(?:意思|指[嘅的着紧]|[话说讲](?:的|嘅)?(?:係|是|指|紧))|你指|也就是说|换句话说|即[係系]|係咪|系咪|是不是|是说|我理解|我咁理解|意思[係系是]|你话.{1,5}吖|\b(?:did you (?:say|mean)|you (?:mean|meant|said)|youre saying|you are saying|are you (?:saying|talking)|does (?:it|that|this) mean|what you meant|you told me|if i heard|if i got|got that right|is that what)\b/,
 tag:/(?:对吧|对不对|对么|对吗|对嘛|对不|对呀|是吗|是吧|没错吧|没错吗|没错呀|没错嘛|吖嘛|㗎嘛|啱嘛|啱唔啱|啱[呀嘛吗]|啱冇|係咪呀|冇错[啊呀呵]|是这样吗|理解错|没弄错吧)(?:啊|呀|呢|啦|吧|喎|嘛)?$|\b(?:correct|yeah|right|isnt it|wasnt it|arent we|is that it|is that so|didnt you|right then|is that right|did i get that|is that correct)$/,
 again:/重复|再.{0,6}[说讲读报念]|[说讲念读报].{0,5}(?:多[一两]?[次遍轉转]|[一1][遍次回]|重新|过一次)|重[讲说念读报覆]|[讲说]过|讲返|[讲说]多次|头先.{0,4}[讲说话][乜咩]|再解释|刚[才刚]?.{0,4}(?:说|讲)[什么啥]|你话[咩乜]|\b(?:repeat(?:ing)?|(?:say|tell|read|speak|pronounce|hear|go over|run|explain|go through|ask).{0,30}(?:again|once more|one more time)|pardon|come again|again please|once more please|one more time please|what (?:did you|was that)|what was the last|say again|go back over)\b/,
 lost:/[听聽].{0,3}(?:[不唔][清明懂见切到]|漏|唔切|不大清)|[没冇].{0,3}听|漏听|听得唔清|跟不上|听唔明|\b(?:didnt|couldnt|cant|did not|cannot|could not).{0,12}(?:hear|catch|follow|make out|understand|get (?:it|that))|(?:i |sorry )?(?:missed|lost you|lost the last|didnt get that|didnt quite get)\b/,
 pace:/说[得话的]?慢|讲[得嘢話]?慢|慢.{0,5}[讲读说念]|[讲说读念].{0,4}太快|唔好讲咁快|慢[少啲]|慢一点|放慢|慢点|语速|换.{0,5}(?:讲|[说讲]法|方式|表达)|另一.{0,5}(?:说|讲)|[说讲]白|简单.{0,4}[讲说]|[讲说].{0,3}简单|易明|\b(?:slow down|slowly|slower|rephrase|repeat yourself|speaking too fast|too fast|in other words|simpler|more simply|plain english|another way|different way|differently|simplify|break .+ down)\b/,
 together:/一起|一[唔不]?一?齐|一块|咱俩|一同|约埋|预埋|跟埋|同我|拍档|组[队局]|跟我|你跟|约你|一齐|約埋|\b(?:with (?:me|us)|together|join|team up|pair up|meet up|hang out|catch up|tag along|come (?:back|over|along|by)|reunite|meet again|get together|invite)\b/,
 meetup:/约[个下你唔饭我吗多好一埋返过定]|再约|见[个吓見一]?面|见见|碰个头|聚[聚一下吓个餐]|碰[面个头]|聚$|出来|出嚟|再见一|做客|饮茶|飲茶|邀[请你]|约.{0,5}见|来我|来[找坐]|嚟搵|一块儿?去|\b(?:meet(?:ing)?|grab (?:a |some )?(?:bite|tea|coffee|a drink|lunch|dinner)|get (?:lunch|dinner|food)|hang (?:tomorrow|again)|see each other|join|tag along|come over|come along|get together|invite)\b/,
 encore:/再.{0,4}(?:玩|来|战|嚟|打|开|约|见|聚|搭|组)|[来玩开打嚟]多?[一两1个]?[铺局盘场把轮]|下次.{0,4}(?:接着|继续|拉你)|[下第][把局盘場场铺轮趟转]|接着玩|继续玩|再玩过|再战|玩唔玩|约唔约|来不来|嚟唔嚟|再一起|再一齐|还玩|\b(?:rematch|another (?:one|round|go|session|run|game|match|try|hand|time)|next (?:game|round|one|session|match)|one more (?:game|round)|(?:play|do (?:it|this)|go|meet|try (?:it|this)|team|join|come|hang out|see you|give it a go|pair).{0,14}(?:again|more|next|sometime|tomorrow|later|together)|again (?:soon|sometime|tomorrow))\b/,
 proposal:/不如|要不要|想不想|愿意|邀请|有.{0,2}兴趣|好唔好|好[不冇吗]|制唔制|得唔得|一唔一齐|来[吗不嘛]|嚟唔嚟|行吗|出来.{0,5}不|咱|行不行|可唔可以|你来|預埋|预埋|有空|得闲|有时间|搵[一日天晚]|找[一天个]|\b(?:lets|let us|shall we|should we|why dont we|we should|we could|want to|wanna|up for|down for|fancy|how about|like to|feel like|(?:would|will|can|could) (?:you|we)|are you (?:in|coming|free|available)|you in|free (?:on|for|to)|what about|interested in|any interest|invite you)\b/,
 future:/改[天日]|明[儿早晚天]|下[周礼次一回个星期趟次铺局轮]|以后|搵日|第日|周[末六日]|星期.|今晚|听[晚日朝]|得闲|下回|再来|再嚟|改期|到时|找天|哪天|\b(?:next|again|later|one day|sometime|some time|tomorrow|tonight|soon|weekend|after work|week|weeknight|monday|tuesday|wednesday|thursday|friday|saturday|sunday)\b/,
 activity:/打机|打牌|玩|参加|参[与加]|来|嚟|去|行山|出门|集合|打卡|看[场电]|一[盘铺局回轮把]|聚|约|做客|搭[档伴]|吃|食|飲|喝|散步|唱歌|组队|爬山|登山|逛|参赛|\b(?:play(?:ing)?|game|round|match|hang|team|join|meet|come|visit|go|run|walk|drink|dinner|lunch|coffee|show|see|return|trip|outing|adventure|practice|session|try|pair|getting|grab|going|something|bite|food|watch|replay|hike|hiking|playing)\b/,
 casual:/喜欢|好看|好靓|好靚|得意|[钟鍾]意|想学|好[开心贵玩吃听]|玩得|多谢|好攰|好累|心情|好难|好冷|讨厌|天气|唔想|我不爱|冇兴趣|我自己|我会|我来|好想|我想玩|我想去|听过|我听到|我听见|我知道|我明白|有点|我懂|上次|刚才我|为什么|点解|难怪|点算|好耐冇|\b(?:i love|i know|prefer|hate|nice|looks?|beautiful|better|worse|cool|i wish|i hope|last time|already|yesterday|i will|ill|i want to|fun|tired|great|i understand|i heard|can hear|hear me|lost my|long day|how old|why is|just kidding|i am lost|im lost|broke|broken|on time|too late|check (?:your|the)|i left)\b/,
}
function measure(t:string){
 const f=new Set<string>()
 for(const [k,p] of Object.entries(patterns))if(p.test(t))f.add(k)
 if(/(?:the|to|a|my|your|our|turn|walk|go|keep|move|head|then|bear|take|on|bottom|top|far|slightly) right$/.test(t)||/只有|没错就是|你说得对/.test(t))f.delete('tag')
 if(/没[有]?听错|冇听错|有冇听错/.test(t))f.delete('lost')
 if(/(?:你|我)的意思|即係/.test(t))f.add('echo')
 if(/(?:几点|几时|哪[天里儿]|边度|何时|几耐)$/.test(t)&&!f.has('verify'))f.delete('echo')
 if(/\b(?:repeat|say|ask|speak|tell|go over|explain|read).{0,18}again\b/.test(t))f.delete('encore')
 const any=(...x:string[])=>x.some(k=>f.has(k))
 const askTime=any('clock','span','calendar'),askPlace=any('where','navigate')
 const clock=askTime||any('duration','hour'),space=askPlace||any('motion','relative','located')
 const repair=any('again','lost','pace'),check=any('verify','tag','echo')
 const invitation=any('encore')||any('together','meetup')&&any('proposal','future','activity')||
  any('proposal')&&any('activity')&&any('future')||
  /再约|搵日|约饭|约吗|约下|聚聚|下回.{0,7}[吗吧不呀嘛]|改天.{0,5}见|约.{0,4}聚|嚟多|再聚|\b(?:lets meet|you in|wanna hang|wanna join|lets play|join me|join us|meet up|come over|shall we meet|would you like to come)\b/.test(t)
 if(askTime)f.add('askclock')
 if(askPlace)f.add('askroute')
 if(space)f.add('spatial')
 if(clock)f.add('temporal')
 if(repair)f.add('repair')
 if(check)f.add('restate')
 if(invitation)f.add('proposalContext')
 if(invitation&&any('proposal','encore'))f.add('proposalStrong')
 return {f,askTime,askPlace,space,clock,repair,check,invitation}
}
export function structure(t:string,raw:string){
 const a=measure(t)
 if(a.askPlace&&/^(?:where|which|what|哪|边度|喺边|在[哪边])/.test(t)&&!a.f.has('encore')){a.f.delete('proposalStrong');a.f.delete('proposalContext');a.f.add('whereMeeting')}
 if(a.repair&&a.clock)a.f.add('repairValue')
 if(a.check&&(a.clock||a.space))a.f.add('checkValue')
 if(a.invitation&&a.clock&&!a.askPlace)a.f.add('meetValue')
 // Separate requests vs. a single request with a time/location argument.
 const explicitMultiple=/(?:也想|并想|同时想|仲想|又想|以及|顺便|also|and (?:i |we )?(?:want|wanna|wish)).{0,8}(?:问|约|邀|确认|知道|请|ask|meet|join|repeat|confirm)|(?:问|讲|确认|查|问下).{0,5}(?:时间|日期|几点|位置|方向).{0,6}(?:还|又|和|再|并|同埋|也)(?:想|约|确认|邀请|要问)|(?:when|where|time|way).{0,14}(?:also|and|plus) (?:invite|repeat|join|play|meet|confirm|say that)|[几哪].{0,8}(?:同时|然后|还有|同埋|以及|顺便).{0,6}(?:再|玩|问|去|约|确认|核对|一齐|一起)/.test(t)
 const independent=explicitMultiple||a.askTime&&a.askPlace||a.askTime&&a.f.has('motion')||
  a.repair&&a.invitation&&a.f.has('encore')||a.askTime&&a.space&&!a.invitation&&!a.check&&!a.repair||
  /时间.{0,3}(?:地点|位置)|地点.{0,3}时间|先.{0,10}再(?:约|邀请|确认|重[复讲])|几点.{0,6}在哪|往哪.{0,5}几分|which way and when|where and when|when and where/.test(t)
 const parts=raw.normalize('NFKC').toLowerCase().split(/[,;?!。；，、]|顺便|順便|仲有|另外|同埋|还想|還想|然[后後]|还有|還有|以及|并且|再邀|再约|加上|再問|再问|再确认|再確認|同时|同時|\b(?:and|also|plus|then|but|or|as well as)\b/)
 let conflict=independent
 if(parts.length>1){
  const groups=new Set<string>()
  for(const u of parts){
   const v=u.trim().replace(/幾/g,'几').replace(/時/g,'时').replace(/邊/g,'边').replace(/點/g,'点').replace(/講/g,'讲').replace(/說/g,'说').replace(/聽/g,'听').replace(/齊/g,'齐').replace(/約/g,'约')
   if(!v)continue
   const x=measure(v)
   if(x.repair)groups.add('repair')
   else if(x.invitation&&!x.askTime&&!x.askPlace)groups.add('activity')
   else if(x.check&&!/^(?:对吗|对吧|係咪|是吗|right|correct|yeah)$/.test(v))groups.add('verify')
   else if(x.askTime||x.askPlace||x.f.has('motion')||x.f.has('relative'))groups.add(x.askTime?'clock':'route')
  }
  if(groups.size>1)conflict=true
 }
 return {features:[...a.f],conflict,rich:a.space||a.clock||a.repair||a.check||a.invitation}
}
