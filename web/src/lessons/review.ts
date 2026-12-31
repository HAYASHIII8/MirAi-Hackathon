import type {Language} from '../../../shared/index.ts'

// Only explicit local form checks on an open card. No scores, model, chat or game state.
// "review" points out a recognizable conflict. "other" withholds a decision.
type Kind='form'|'review'|'indirect'|'other'
export type Feedback={kind:Kind;message:string}
const form=(message:string):Feedback=>({kind:'form',message})
const review=(message:string):Feedback=>({kind:'review',message})
const other=(message:string):Feedback=>({kind:'other',message})

// Only use a known, written Hangul reading. Never guess how a numeral or a foreign label ends.
export function particle(noun:string,kind:'direction'|'topic'|'subject'){
 const last=noun.normalize('NFC').trim().at(-1)
 if(!last||!/[가-힣]/u.test(last))return undefined
 const coda=(last.charCodeAt(0)-0xac00)%28
 if(kind==='direction')return coda===0||coda===8?'로':'으로'
 if(kind==='topic')return coda?'은':'는'
 return coda?'이':'가'
}

function zh(input:string){
 const s=input.replace(/\s/g,'').replaceAll('冊','册').replaceAll('詞','词').replaceAll('辭','辞').replaceAll('漢','汉').replaceAll('書','书')
 const quantities=[...s.matchAll(/([零〇一二两兩三四五六七八九十百千万\d]+)(本|册|张|張|把|只|份|个|個|套|部|支|件|卷|台|条|條|双|块|本儿)/gu)]
 const dict=/(词典|辞典|字典)/
 if(/没(有|貨|货)|沒有|不(?:是|要|用)|並非|并非|改成|而非|不要|换成/.test(s)||quantities.length>1)
  return review('发现否定、改动或多组数量。请核对最后实际递出的物品和数量。')
 if(!quantities.length)return other('还没识别出数量和量词的搭配。可试着把数量、量词和物品连起来说。')
 const [q]=quantities,[span,num,unit]=q,rest=s.slice(q.index!+span.length)
 if(!/^(?:三|3)$/.test(num))return review('找到的数量不是三。请核对客人需要的册数。')
 if(!/^[本册]$/.test(unit))return review('认出了数量，请再核对这种物品通常搭配的量词，例如「本」或「册」。')
 if(/^(?:新|旧|大|小|数学|語文|语文|英语|英文|中文)?(?:练习册|練習册|作业本|作業本|笔记本|書包|雨伞|课本|杂志|小说|漫画|地图|邮票)/.test(rest))
  return review('量词可以用在别的物品上。请核对实际交给客人的是词典还是别的物品。')
 if(!/^(?:新版|新的|旧的|简明|学生|双语|英汉|汉英|汉语|汉字|英语|英文|中文|日语|法语|日汉|韩语|成语|现代|电子|纸质|小型|便携|儿童|儿童用|雙語|國語|國文|現代|漢語|語文|汉語){0,3}(?:词典|辞典)/u.test(rest)){
  if(dict.test(rest))return other('看到了字典或词典的说法。请自行核对具体品种和数量，或试试题中的物品名称。')
  return other('只识别到数量与量词。请自行核对品名，也可以试试把物品放在量词后。')
 }
 // Only flag the book or a blocked handover, not unrelated stock elsewhere.
 if(/(?:词典|辞典)[已经經都全部早刚剛暂時暫时，,]{0,10}(?:售罄|售完|卖[光完]|賣[光完]|缺[货貨]|断[货貨]|斷貨)|(?:无法|無法|不能|没法|沒法|未能)(?:把.{1,8})?(?:交|递|遞|给|給|提供|送|出借)|(?:交|递|遞|给|給)不了/u.test(s))
  return review('看到缺货或交付受阻的说法。请核对你是在把词典递给客人，还是在说明暂时无法交付。')
 if(/(?:售罄|售完|缺[货貨]|賣完|卖完|不一定|未必|或许|可能)/u.test(s))return other('数量和量词可以辨认，但我拿不准是否已经交付。请核对你想表达的意思。')
 return form('识别到「三」和「'+unit+'」后接词典类名称。请自行核对物品是否符合要求，递给客人的话是否完整。')
}

function yue(input:string){
 const s=input.replace(/\s/g,'').replaceAll('边','邊').replaceAll('唔系','唔係')
 const dirs=[...s.matchAll(/([左右])(?:手)?(?:邊|面|方|側|侧)/g)]
 const question=/邊(?:一|個)?(?:張|张|把)|邊[個只隻](?:凳|椅)|(?:張|张|凳|椅|嗰個).{0,12}(?:定係|定系|抑或|定).{0,12}(?:張|张|凳|椅|嗰個)/.test(s)
 const chair=/凳|櫈|椅/.test(s)
 const last=dirs.at(-1)
 if(!last)return other('仲未認到方位講法。可以試吓講返張凳嘅邊一面，再追問係邊張。')
 const before=s.slice(0,last.index)
 const negated=/(?:唔係|唔喺|唔在|冇喺|並非|不是|不在|唔好)[^，,。？！?!；;]{0,10}$/.test(before)
 if(negated)return review('見到方向前面有否定講法。對一對你最後想講嘅位置，係咪真係喺右邊？')
 if(last[1]==='左')return review('最後提到左邊。請對返毛巾實際喺邊一面，留意前面有冇否定。')
 if(dirs.length>1&&!/(?:唔係|唔喺|不是|不在|並非)[^，,。？！?!；;]{0,8}左/.test(s))
  return other('見到幾個方向，未分到你最後揀邊面。可以試吓分開講位置同追問。')
 const after=s.slice(last.index!+last[0].length)
 if(/(?:講|講得|讲|話|话|寫|写|指|睇|記|记|搞|說|说)[錯错]|收(?:返|翻|回)|撤[回銷销]|(?:唔[係系啱]|不[对對]|更正|改口)/u.test(after))
  return review('你好似收返咗頭先嘅講法。對一對毛巾最後喺邊一面，再問清楚係邊張凳。')
 if(!question||!chair)return other('認到右邊嘅講法。你有冇再問清楚係邊張凳？可以試吓用「邊張」或者畀兩張人揀。')
 return form('認到右邊同追問邊張凳嘅講法。請自己對返毛巾嘅位置同否定語氣。')
}

function en(input:string){
 const s=input.toLowerCase().replace(/\b(mon|tue|wed|thu|fri|sat|sun)\b\.?/g,x=>({mon:'monday',tue:'tuesday',wed:'wednesday',thu:'thursday',fri:'friday',sat:'saturday',sun:'sunday'} as Record<string,string>)[x.slice(0,3)]).replace(/[,\s]+/g,' ').trim()
 const days=[...s.matchAll(/\b(?:monday|tuesday|wednesday|thursday|friday|saturday|sunday)\b/g)]
 const question=/\?|\b(?:confirm|double-check)\b|^(did|does|is|are|has|have|can|could|was|will|would)\b/.test(s)
 if(days.length!==2){
  if(days.length>2)return review('I see several days. Check which one is the new practice day, then try one change at a time.')
  return other('Try naming the old day and the new day in one question. Other ways of asking can work too.')
 }
 const [a,b]=days,before=s.slice(0,a.index),link=s.slice(a.index!+a[0].length,b.index).trim()
 if(/\b(?:not|never|no longer|isn’t|isn't|didn't|didn’t)\s+(?:on |to )?$/.test(before))return other('I see a negative before the first day. Check which day you mean, or ask with “from … to …”.')
 if(/\b(?:didn't|didn’t|wasn't|wasn’t|not|never)\b.{0,25}\b(?:move|change|shift|switch|reschedule|postpone)/.test(before))return other('I see a possible negation. Check whether the change happened, then try a direct question.')
 // A question about whether a statement is false can challenge or confirm it.
 // Day order alone is not enough evidence for either reading.
 if(/\b(?:false|wrong|untrue|incorrect|mistaken|lie|deny|doubt|mistake|misheard|misunderstood|misleading)\b/.test(s)||
    /\b(?:isn['’]?t|wasn['’]?t|didn['’]?t|hasn['’]?t|not|never)\b/.test(before))
  return other('I can see both days, but I’m not sure which claim you want to check. Try asking directly which day replaced the other.')
 const forward=/^(?:to|to next|to this|to the following)$/.test(link)&&/\b(?:from|move|moved|change|changed|switch|switched|shift|shifted|reschedule|rescheduled|postpone|postponed)\b/.test(before)
 const reverse=/^(?:instead of|rather than|not|from|in place of)(?: on)?$/.test(link)
 if(!forward&&!reverse)return other('I found two days, but the direction is unclear. Try “from … to …” or “… instead of …”.')
 const [oldDay,newDay]=forward?[a[0],b[0]]:[b[0],a[0]]
 const dayName=(d:string)=>d[0].toUpperCase()+d.slice(1)
 if(oldDay!=='monday'||newDay!=='friday')return review('This wording points from '+dayName(oldDay)+' to '+dayName(newDay)+'. Check the direction of the change. Friday is the new day.')
 if(!question)return other('I found the change of days. Could you turn it into a question to confirm the schedule?')
 return form('I found a question pattern with Monday → Friday. Check that you are asking about the revised practice day.')
}

function ja(input:string){
 const s=input.replace(/\s/g,'')
 const clocks=[...s.matchAll(/(午前|午後|朝の?|夜の?|夕方の?|深夜|AM|PM)?([0-9〇零一二三四五六七八九十]+)(?:時(半|[0-9〇零一二三四五六七八九十]+分)?|:([0-9]{2}))/gi)]
 if(clocks.length!==1)return other('時刻を一つに絞って「何時までに」の形で試してみてください。別の表現でも伝わることがあります。')
 const [clock,period='',hour,min='',colon='']=clocks[0]
 if(/午後|夜|夕方|pm/i.test(period)||/^(?:22|二十二)$/.test(hour))return review('午後または夜の時刻が見えます。返却期限は午前か午後か、もう一度確認しましょう。')
 if(!/^(?:10|十|一〇)$/.test(hour)||(min&&!/^(?:0{1,2}|零|〇)分$/.test(min))||(colon&&colon!=='00'))
  return review('時刻の数字や「半」に注意して、返却期限の時と分を確認しましょう。')
 if(!s.slice(clocks[0].index!+clock.length).startsWith('までに')){
  if(s.includes('まで'))return review('「まで」は続ける動作の終点です。返却を終える期限には「までに」が合います。')
  return other('時刻は見つかりました。今回は期限を表す「までに」を使ってみましょう。')
 }
 if(!period)return other('「十時までに」の形は見つかりました。午前か午後かを自分で確かめ、必要なら付け加えましょう。')
 if(/(?:返|かえ|戻|もど|渡|預|届け|持).{0,12}(?:必要(?:は|が|も)?(?:ありません|ございません|ない|無い)|なくても(?:いい|よい|構いません|大丈夫)|なくて(?:いい|よい)|なくても結構|不要|なくて大丈夫|ないように)/u.test(s))
  return review('返さなくてもよいという意味にも読めます。お客様に鍵を返してほしいのか、依頼の意味を確認しましょう。')
 // A negative polite request (いただけませんか) still asks for the key.
 if(/(?:返|かえ|戻|もど).{0,8}(?:ない|なく|ません|ずに)/u.test(s)&&!/ないで|(?:いただけ|頂け|もらえ|ください|くれ)ませんか/u.test(s))
  return other('期限の形は見つかりましたが、依頼の意味までは判断できません。鍵をどうしてほしいか、自分で確認しましょう。')
 if(/ではなく|じゃなく|ませんでした|ないで|なくて|禁止|不要/.test(s))return review('否定や訂正が含まれています。実際の返却期限と依頼の内容を確かめましょう。')
 if(!/(鍵|かぎ|キー)/.test(s)||!/(返|かえ|戻|持[ちっ]|も[ちっ]|届け|預け|渡し|渡す|置いて)/.test(s))return other('午前の期限は読み取れました。鍵を返してほしいことが伝わるか確認しましょう。')
 return form('午前十時の期限を示す「までに」と鍵に関する表現を検出しました。時刻と依頼の意味は自分でも確認しましょう。')
}

function ko(s:string):Feedback{
 const parts=[...s.matchAll(/(학교|교실|은행)\s*(쪽\s*)?(으로|로)/g)]
 for(const [,noun,side,suffix] of parts){
  const base=side?'쪽':noun
  const expected=particle(base,'direction')
  if(suffix!==expected){
   const reason=base==='교실'?'끝 글자에 ㄹ 받침이 있어서':base==='학교'?'끝 글자에 받침이 없어서':'끝 글자에 ㄹ 이외의 받침이 있어서'
   return review(reason+' ‘'+base+expected+'’가 어울려요. 방향 조사를 다시 확인해 보세요.')
  }
 }
 const compact=s.replace(/\s/g,'')
 if(parts.length&&/(?:오|가|들어오|들어가|이동하|방문하|가시|오시)(?:지(?:는)?(?:마|말)|면안(?:돼|되|됩))|(?:출입|입장|이동|방문)금지/u.test(compact))
  return review('이동을 금지하는 표현이 보여요. 손님에게 오거나 가라고 안내하는지, 가지 말라고 하는지 다시 확인해 보세요.')
 if(parts.length&&/(?:오|가|이동하)지(?:않|못)|(?:안|못)(?:오시|가시|가세요|오세요)/u.test(compact))
  return other('방향 표현은 보이지만 이동을 부탁하는 뜻인지는 모르겠어요. 손님이 어디로 가야 하는지 직접 확인해 보세요.')
 if(parts.some(m=>m[2]))return {kind:'indirect',message:'‘쪽으로’도 자연스러운 방향 표현이에요. 여기서는 조사가 ‘쪽’에 붙어서 장소 이름의 받침은 확인할 수 없어요. 이번에는 장소 이름에 직접 붙여 보세요.'}
 if(parts.length!==2||!parts.some(m=>m[1]==='학교')||!parts.some(m=>m[1]==='교실'))return other('장소 이름 바로 뒤에 방향 조사를 붙여 두 장소를 안내해 보세요. 다른 표현도 가능해요.')
 if(parts[0][1]!=='학교')return review('교실이 먼저 나왔어요. 손님이 학교에 온 뒤 교실로 가는 순서인지 확인해 보세요.')
 if(parts.some(m=>/\s/.test(m[0])))return review('장소 이름과 방향 조사는 띄어 쓰지 않아요. 붙여 써 보세요.')
 if(!/(?:세요|시오|니다|요)[.?!。？！~]*$/.test(s))return other('장소 이름 뒤의 두 조사를 찾았어요. 처음 만난 분께 쓰는 공손한 말로 마무리했는지 확인해 보세요.')
 return form('‘학교로’, ‘교실로’와 높임말 어미를 찾았어요. 실제 이동 순서와 길 안내가 맞는지 직접 확인해 보세요.')
}
const handlers={zh,yue,en,ja,ko}
export function checkForm(language:Language,raw:string):Feedback{
 return handlers[language](raw.normalize('NFKC').trim())
}
