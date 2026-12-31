import type {Language} from '../../shared/index.ts'

// Only the simulated letter calls this. No access to the expected shape, colour,
// menu, player, history or network. A cue never certifies language proficiency.
export type PostCue='star'|'moon'|'colour'|'unclear'|'confirm'
export const askAgain:Record<Language,string>={
 zh:'我想确认一下。邮票上画了什么？可以再说一次，也可以点图案。',
 yue:'我想確認吓。張郵票畫咗咩？再講一次或者撳個圖案都得。',
 en:'I’m not sure I understood. Check your stamp. Tell me what you see, or tap the shape.',
 ja:'もう一度教えて。切手に何が描いてある？ 絵をタップしてもいいよ。',
 ko:'다시 알려 줄래? 우표에 어떤 그림이 있어? 그림을 눌러도 돼.'
}

// Input can be in any of the five languages. Keep the two mentions in order
// so a denial never implies the other shape by elimination.
const shapes=/(星(?!期|座|球)星?|ほし(?!い)|별(?!로|도)|[★☆⭐🌟]|\bstars?\b)|(月(?!曜|份|末|初|台)(?:亮|牙|光)?|つき|달(?!라|리|력)|[☾☽🌙🌕]|\b(?:moons?|crescent(?: moon)?)\b)/gu
const colour=/何色|なにいろ|色は|무슨\s*색|어떤\s*색|색깔|颜色|顏色|咩色|乜色|什么色|甚麼色|哪種色|哪种色|\bcolou?rs?\b/u
const colourQuestion=/何色|なにいろ|色は|(?:무슨|어떤)\s*색|(?:什么|甚麼|哪[个個种種]?|咩|乜)(?:顏|颜)?色|\b(?:what|which)\s+colou?r\b/u

function uncertain(s:string){
 return /也许|也許|大概|可能|好像|好似|似乎|仿佛|像是|好象|應該|应该|估計|估计|我估|我猜|我[諗谂]|我[觉覺]得|我[认認][为為]|似[系係]|大约|大約|或許|或许|未必|唔知|唔清楚|唔肯定|唔确定|唔確定|不知|不確定|不确定|不太|不肯定|看不|睇唔|有啲似|有点像|怀疑|懷疑|說不準|说不准|[吧啩掛挂]|[怎点點][么樣样]|點會|点会|[確确]定[係系是]|邊個(?!顏色)|哪[个個种種](?![颜顏]?色)/u.test(s)
  || /\b(?:maybe|perhaps|probably|possibly|unsure|uncertain|unclear|think|guess|believe|suppose|might|could be|could it|should be|may be|presumably|seems?|looks? like|kind of|sort of|if|whether|apparently|doubt|hard to tell|can't tell)\b/u.test(s)
  || /たぶん|多分|おそらく|もしか|かも|っぽい|みたい|ような|ように|ようです|ようだ|らしい|と思|気が|かな|かしら|わから|分から|わかりま|分かりま|自信|っけ|だろう|でしょう|아마|혹시|글쎄|같[아은습네다]|같을|인가\s*봐|일\s*(?:거|것|수|지|까|듯)|겠[어습네지]|모르|몰라|애매|헷갈|확실하[지진]|확신이\s*안|인지\s*(?:아닌지|잘)|아닐까/u.test(s)
}
function questioning(s:string){
 return /[?]|吗|嗎|么$|[呢麼咩嘛][。.!]*$|係咪|系咪|是不是|是否|有冇|到底|难道|難道|对不对|對不對|对[吧嗎吗]|對[吧嗎吗]|[啱对對]唔[啱对對]|係唔係|系唔系|定係|或者|还是|還是/u.test(s)
  || /(?:^|[,.!]\s*)(?:is|are|do|does|did|was|can|would|could|should|what|which|how|why)\b|\b(?:right|really|sure|or|either)\s*[.!]*$|\b(?:is|are|was) (?:it|this|that|mine|my)\b/u.test(s)
  || /ですか|ますか|なの|でしょうか|だよね|ですね|(?:の|か|かな)[。.!]*$|인가|입니까|맞[나지을죠]|일까|나요|가요|까요|(?:맞지|맞죠|맞지요|거지|인걸까)[.!]*$/u.test(s)
}

// Scope a single, explicit correction. Ambiguous joins, a second negative,
// two positive statements or a retracted claim all stay on the question.
const deny=/[不非没沒唔冇無无错錯]|否[认認]|撤回|别[选給给]|別[選給]|anything but\b|\b(?:not|no|never|cannot|without|wrong|false|missing|absent|unlikely|neither|nor|nothing|except|isnt|dont|cant|arent)\b|n't\b|ない|なく|ません|じゃな|違[ういっ]|ちが|以外|아녀|아녜|아냐|아님|아닌|아니|아닙|아닐|없|말고|말구|잘못|틀[렸리]|안\s*(?:보|그)|못\s*보/u
const retract=/讲错|講錯|说错|說錯|改口|更正|撤回|收返|算错|打错|睇錯|看错|\b(?:mistake|mistaken|oops|sorry|misspoke|scratch that|take (?:it|that) back|meant|i mean|correction)\b|間違|訂正|勘違い|잘못|정정|착각/u
const deniedBefore=/(?:不是|並非|并非|唔[係系]|沒有|没有|冇|沒|没|(?:\bnot|\bno|n't)\s*(?:see\s+|have\s+)?(?:an?\s+|the\s+)?)(?:一[颗顆个個粒弯彎]?|[颗顆个個粒])?\s*$/u
// In Japanese and Korean the negator follows the entire noun phrase, including
// "picture/pattern" and any case particle, rather than just the shape word.
const deniedAfter=/^\s*(?:(?:の(?:絵|柄|模様|マーク|形))?(?:で(?:は|も)?(?:なくて?|ありません|ない)|じゃ(?:なくて?|ない|ありません))|(?:(?:모양|무늬|그림|문양)\s*)?[이가은는]?\s*(?:아니라|아니고|아니에요|아닙니다|아냐|말고|말구))/u

// Only a separate, shape-free self-retraction can relinquish its scope.
// Keep the polarity of the new claim. Don't remove a named shape, a denial
// of the retraction, a conditional or a question to manufacture an assertion.
const selfEdit=/[说說讲講打写寫睇看][错錯]|改口|更正|撤回|收返|\b(?:i was wrong|i misspoke|my mistake|i take (?:it|that) back|scratch that|correction|sorry|oops)\b|間違[いえ]|訂正|勘違い|잘못|정정|착각|틀렸/u
function currentClaim(s:string){
 const cut=s.search(/[,;:!.。、]/u)
 if(cut<1)return s
 const lead=s.slice(0,cut)
 if(!selfEdit.test(lead)||lead.search(shapes)>=0)return s
 const rest=lead.replace(selfEdit,'')
 if(deny.test(rest)||retract.test(rest)||questioning(lead)||/如果|假[设設]|要是|若果|もし|なら|만약|않|안\s|경우/u.test(lead))return s
 return s.slice(cut+1).trimStart()
}
function repair(pre:string,mid:string,end:string):'first'|'second'|undefined{
 if(retract.test(end)||/\bor\b|但又|也有|都有|就是|定係|둘\s*다|両方/u.test(mid))return
 // A final negative can scope over both nouns (e.g. 星でも月でもない).
 // Only separate it from an earlier assertion at a clause boundary.
 if(/[,、;.!。]/u.test(mid)&&!/(?:でも|も|と|랑|하고|와|과|도)\s*[,、;.!。]?\s*$/u.test(mid)&&deniedAfter.test(end)&&!deny.test(pre+mid)&&!deny.test(end.replace(deniedAfter,'')))return 'first'
 if(deny.test(end))return
 if(deniedBefore.test(pre)&&!deny.test(pre.replace(deniedBefore,''))&&!deny.test(mid)&&
    /[,;.!。]|\b(?:but|instead|it'?s|rather)\b|而是|係|系|是/u.test(mid))return 'second'
 if(deny.test(pre)||retract.test(pre))return
 const after=mid.match(deniedAfter)
 if(after&&!deny.test(mid.slice(after[0].length))&&
    /なく|아니[라고]|말[고구]|[,;.!。]/u.test(mid))return 'second'
 if(deniedBefore.test(mid)&&!deny.test(mid.replace(deniedBefore,''))&&
    /[,;.!。]|而非|而不|但[唔不]/u.test(mid))return 'first'
 if(/(?:^|[,;.!。])\s*(?:不对|不對|講錯咗|講錯|说错了|說錯了|哦不|唔啱|違った|違う|아니|아니지|no|sorry)\s*[,;.!。]\s*(?:是|係|系|it['’]s |it is |i mean )?(?:an? )?$/u.test(mid))
  return 'second'
 if(!deny.test(mid)&&/(?:其实是|其實係|改口|更正|\bi mean\b|\bactually\b|\bcorrection\b|いや[、,]|정정)/u.test(mid))return 'second'
}

function normalize(message:string){
 return message.normalize('NFKC').toLowerCase().replace(/[’‘]/g,"'").replace(/[\u200b-\u200d\ufeff]/gu,'').replace(/\s+/gu,' ').replace(/(?<=[\p{Script=Han}ぁ-ん]) (?=[\p{Script=Han}ぁ-ん])/gu,'').trim()
}

// A question about the colour can follow an assertion about the stamp.
// Do not let an unrelated colour token cancel a denial or a shape question.
export function cue(message:string):PostCue{
 const input=normalize(message)
 if(!input||input.length>200)return 'unclear'
 if(uncertain(input))return 'confirm'
 const s=currentClaim(input)
 const hits=[...s.matchAll(shapes)]
 if(!hits.length){
  if(deny.test(s)||retract.test(s))return 'confirm'
  return colour.test(s)&&(colourQuestion.test(s)||/[?]/.test(s)||s.length<=7)?'colour':'unclear'
 }
 const last=hits.at(-1)!,tail=last.index!+last[0].length
 const request=s.slice(tail).search(colourQuestion)
 const assertion=request>=0?s.slice(0,tail+request):s
 if(questioning(assertion)||hits.length>2)return 'confirm'
 const first=hits[0],shape=first[1]?'star':'moon'
 if(hits.length===1)return deny.test(s)||retract.test(s)?'confirm':shape
 if(Boolean(first[1])===Boolean(last[1])){
  // A label beside its matching glyph is one cue, not two incompatible claims.
  const gap=s.slice(first.index!+first[0].length,last.index)
  return !gap.trim()&&!deny.test(s)&&!retract.test(s)?shape:'confirm'
 }
 const which=repair(s.slice(0,first.index),s.slice(first.index!+first[0].length,last.index),s.slice(tail))
 return which==='first'?shape:which==='second'?(last[1]?'star':'moon'):'confirm'
}

// A guess can only select a clarification line. It never enters the branch
// that checks the envelope. Keep cue() conservative even for a unique guess.
type Guess='guessStar'|'guessMoon'
export function tentativePrompt(message:string):Guess|'confirm'{
 const s=normalize(message)
 if(!uncertain(s)||questioning(s)||s.length>200)return 'confirm'
 const direct=s.replace(/(?:应该|應該)(?=[是係系])|(?:可能|大概)(?=[是係系])|\b(?:maybe|perhaps|probably|should be)\b|たぶん|多分|아마/u,'')
 if(direct===s)return 'confirm'
 const candidate=cue(direct)
 return candidate==='star'?'guessStar':candidate==='moon'?'guessMoon':'confirm'
}

// Echo a fixed shape name in the selected practice language, never raw input.
export const checkGuess:Record<Language,Record<Guess,string>>={
 zh:{guessStar:'你指的是星星吗？点图案确认吧。',guessMoon:'你指的是月亮吗？点图案确认吧。'},
 yue:{guessStar:'你指星星呀？撳個圖案確認吓。',guessMoon:'你指月亮呀？撳個圖案確認吓。'},
 en:{guessStar:'Do you mean a star? Tap the shape to confirm.',guessMoon:'Do you mean a moon? Tap the shape to confirm.'},
 ja:{guessStar:'星のことかな？ 絵をタップして教えてね。',guessMoon:'月のことかな？ 絵をタップして教えてね。'},
 ko:{guessStar:'별을 말하는 거야? 그림을 눌러서 알려 줘.',guessMoon:'달을 말하는 거야? 그림을 눌러서 알려 줘.'}
}
