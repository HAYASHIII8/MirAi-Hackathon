import {useCopy} from './journey'
import {useState,useLayoutEffect,useRef} from 'react'
import {createPortal} from 'react-dom'
import {Mirror} from './TicketStudio'
import {limits,preset,type Look} from '../../shared/look'
import type {Profile} from '../../shared'
import type {Prefs} from './main'
import {forbidden,type T} from './session'
import {yue} from '../../shared/yue'
import {hair,skin,dye,fur} from './layers'
import './editor.css'

import {choices,display} from './lang'
import {menu5} from '../../shared/ui5'
export const languages=<>{choices.map(k=><option key={k} value={k} lang={k}>{display[k]}</option>)}</>
const labels:Record<keyof Look,string>={
 presentation:'性别呈现/Gender expression/中性,柔美,阳刚/Neutral,Feminine,Masculine',skin:'肤色/Skin',build:'体型/Build/纤细,标准,宽肩/Slim,Regular,Broad',
 hair:'发型/Hair/短发,长发,侧辫,双丸子,发髻/Crop,Long,Braid,Buns,Knot',fringe:'刘海/Fringe/无,碎发,侧分,齐发/None,Choppy,Side,Straight',hairColor:'发色/Hair dye',
 face:'脸部/Face/素颜,腮红,胡须/Plain,Blush,Beard',eyes:'眼型/Eyes/圆,细,翘/Round,Narrow,Wing',iris:'眼色/Iris',
 top:'上衣/Top/短袖,外套,条纹,背带/Tee,Jacket,Stripe,Overalls',shirt:'衣色/Top dye',bottom:'下装/Bottom/长裤,短裙,长裙/Pants,Skirt,Maxi',pants:'下装色/Bottom dye',
 shoe:'鞋/Shoes/便鞋,靴子,球鞋/Flats,Boots,Trainers',boots:'鞋色/Shoe dye',accessory:'配饰/Accessory/无,眼镜,发带,围巾/None,Glasses,Band,Scarf',accent:'配饰色/Accent',
 breed:'种类与品种/Breed/狸花猫,三花猫,英短,比熊,柴犬,田园犬/Tabby,Calico,British shorthair,Bichon,Shiba,Village dog',fur:'毛色/Coat',pattern:'花纹/Pattern/纯色,虎纹,斑点,双色/Solid,Stripe,Spot,Piebald',mark:'纹色/Marking',ears:'耳朵/Ears/尖耳,垂耳,圆耳/Pointed,Floppy,Round',tail:'尾巴/Tail/直尾,卷尾,蓬尾/Straight,Curly,Fluffy',petEye:'眼色/Eye dye',collar:'项圈/Collar/无,织带,铃铛/None,Ribbon,Bell',band:'项圈色/Collar dye'
}
const keys=Object.keys(limits) as (keyof Look)[]
export function Editor({p,t,apply,close}:{p:Profile,t:T,apply:(v:Profile)=>void,close:()=>void}){
 const base=preset(p.avatar,p.cat)
 const [v,set]=useState(p.look??base),[dir,turn]=useState(0),[tab,choose]=useState(0)
 const groups=[0,keys.indexOf('top'),keys.indexOf('breed'),keys.length]
 const modal=useRef<HTMLDialogElement>(null)
 const list=useRef<HTMLDivElement>(null)
 const rail=useRef<HTMLDivElement>(null)
 const tabs=[t('样貌','Face'),t('穿搭','Outfit'),t('宠物','Pet')]
 const title=t('定制角色与宠物','Style character & pet')
 useLayoutEffect(()=>{
   const dialog=modal.current!
   const trigger=document.querySelector<HTMLButtonElement>('[data-testid=custom]')
   dialog.showModal()
   dialog.querySelector<HTMLButtonElement>('.studio-tabs button')?.focus({preventScroll:true})
   return ()=>{
     dialog.close()
     if(trigger?.isConnected)requestAnimationFrame(()=>{
       if(!trigger.isConnected||document.querySelector('dialog[open]'))return
       trigger.focus({preventScroll:true})
       trigger.scrollIntoView({block:'center',behavior:'instant'})
     })
   }
 },[])
 useLayoutEffect(()=>{
   const area=list.current!,track=rail.current!,bar=track.firstElementChild as HTMLElement
   const update=()=>{
     const room=area.clientHeight,content=area.scrollHeight
     track.hidden=room>=content||area.offsetWidth-area.clientWidth>5
     if(track.hidden)return
     const span=Math.max(10,100*room/content)
     bar.style.height=span+'%'
     bar.style.top=(100-span)*Math.max(0,Math.min(1,area.scrollTop/(content-room)))+'%'
   }
   const observer=new ResizeObserver(update)
   observer.observe(area)
   for(const el of area.children)observer.observe(el)
   area.addEventListener('scroll',update);update()
   return ()=>{observer.disconnect();area.removeEventListener('scroll',update)}
 },[tab])
 return createPortal(<dialog className="atelier ticket-studio" ref={modal} aria-label={title}
  onCancel={e=>{e.preventDefault();close()}}>
 <div className="studio-bar"><h2>{title}</h2><i className="pass-bars" aria-hidden="true"/></div>
 <Mirror {...{p,v,dir,turn,t}}/>
 <div className="tools studio-tabs" role="group" aria-label={title}>{tabs.map((s,i)=>
  <button type="button" key={i} aria-pressed={tab===i} onClick={()=>choose(i)}>{s}</button>)}</div>
 <div key={tab} ref={list} className="parts" role="region" aria-label={tabs[tab]}>{keys.slice(groups[tab],groups[tab+1]).map(k=>{
 const [z,e,zn,en]=labels[k].split('/')
 const palette=k==='skin'?skin:k==='hairColor'?hair:['fur','mark'].includes(k)?fur:dye
 return <div key={k} role="group" aria-label={t(z,e)}><small>{t(z,e)} <span>{zn?t(zn.split(',')[v[k]],en.split(',')[v[k]]):v[k]+1}</span></small><div className="tools">{Array.from({length:limits[k]},(_,i)=>
 <button type="button" data-testid={k+i} key={i} aria-label={zn?t(zn.split(',')[i],en.split(',')[i]):t(z,e)+(i+1)} aria-pressed={v[k]===i} onClick={()=>set({...v,[k]:i})}>{zn?t(zn.split(',')[i],en.split(',')[i]):<i style={{background:palette[i]}}/>}</button>)}</div></div>
 })}</div>
 <div className="parts-rail" ref={rail} aria-hidden="true"><i/></div>
 <div className="tools studio-actions">{[t('随机','Shuffle'),t('重置','Reset'),t('取消','Cancel'),t('保存','Save')].map((s,i)=><button key={i} data-testid={'design'+i} className={i===3?'primary':''} type="button" onClick={()=>{
 if(!i){const next={...v};for(const k of keys.slice(groups[tab],groups[tab+1]))next[k]=Math.floor(Math.random()*limits[k]);set(next)}
 else if(i===1)set(base)
 else if(i===2)close()
 else apply(!p.look&&keys.every(k=>v[k]===base[k])?p:{...p,look:v})
 }}>{s}</button>)}</div></dialog>,document.body)
}
export function PracticeTip({target,t}:{target:Profile['target'],t:T}){
 return <details className="practice-tip"><summary>{t('伙伴 · 怎样向同伴追问？','Pet · How can I ask a follow-up?')}</summary>
 <p lang={target}>{{
   en:'Try “I noticed … What did you see on your side?” If a word is unclear, ask “Could you say that another way?”',
   zh:'可以说“我注意到……你那边看到了什么？”没听懂时可以问“你能换个说法吗？”',
   ja:'「…に気づいた。そっちはどう？」と聞こう。分からなければ「別の言い方でお願いできる？」',
   ko:'“눈에 띄는 게 있어. 너는 뭘 봤어?”라고 물어보세요. 잘 모르겠다면 “다르게 말해 줄래?”라고 해 보세요.',
   yue:'試吓講「我留意到……你嗰邊見到啲咩？」聽唔明可以問「可唔可以換個講法？」'
 }[target]}</p></details>
}
export function Preferences({prefs:q,change,t,target,compact}:{prefs:Prefs,change:(p:Prefs)=>void,t:T,target:Profile['target'],compact?:boolean}){
 const c=useCopy()
 const put=(k:keyof Prefs,v:string)=>{if(!forbidden(v))change({...q,[k]:v})}
 const input=(k:keyof Prefs,label:string,example='',value=q[k])=><label>{label}<input maxLength={64} data-testid={'pref-'+k} value={value} placeholder={example} onChange={e=>put(k,e.target.value)}/></label>
 const select=(k:keyof Prefs,label:string,values:string[])=><label>{label}<select data-testid={'pref-'+k} value={q[k]} onChange={e=>put(k,e.target.value)}>{values.map((v,i)=><option key={i} value={k==='tone'?['','gentle','curious'][i]:v}>{v||'—'}</option>)}</select></label>
 const tags=(k:keyof Prefs,label:string,choices:(string|[string,string])[])=>{
 const options=choices.map(c=>typeof c==='string'?c:t(...c))
 const display=(s:string)=>{
   for(const [i,c] of choices.entries())if(Array.isArray(c)&&[...c,yue(c[0]),menu5('ja',...c),menu5('ko',...c)].includes(s.trim()))return s.replace(s.trim(),options[i])
   return s
 }
 const value=q[k].split(/([,，])/).map(display).join('')
 const list=value.split(/[,，]/).map(s=>s.trim()).filter(Boolean)
 return <div>{input(k,label,t('多选或用逗号自填','Choose or type comma-separated tags'),value)}<div className="tools">{options.map(v=><button type="button" key={v} aria-pressed={list.includes(v)} onClick={()=>put(k,(list.includes(v)?list.filter(x=>x!==v):[...list,v]).join(', ').slice(0,64))}>{v}</button>)}</div></div>}
 const langs=['中文','English','廣東話','日本語','한국어']
 const group=(label:string,children:React.ReactNode)=>compact?<details className="more-tags"><summary>{label}</summary>{children}</details>:children
 return <div className="personal">
 <p>{t('宠物是私人语言助教。冒险中点「问伙伴」，用本地规则提示用词和问法，不代答。','Your pet is a private language coach. Ask during a case for local, rule-based guidance without solutions.')}</p>
 <PracticeTip target={target} t={t}/>
 {input('catName',t('伙伴昵称','Pet name'))}{select('tone',t('性格','Personality'),[t('默认','Default'),t('温柔','Gentle'),t('好奇','Curious')])}
 <label>{t('辅助强度','Hint depth')}<select value={q.support} onChange={e=>put('support',e.target.value)}>{[1,2,3].map(n=><option key={n}>{n}</option>)}</select></label>
 <details><summary>{t('怎样选辅助强度？','How much support?')}</summary>{t('1 抓关键词，2 学习句型，3 解释推理步骤。只设定默认提示深度，局内可再选。','1 Key words, 2 phrases, 3 reasoning guidance. Change this default during play.')}</details>
 {group(c('母语与熟练语言','Native & fluent languages','母語同熟練語言'),<>{tags('native',t('母语','Native languages'),langs)}{tags('fluent',t('熟练语言','Fluent languages'),langs)}</>)}
 {select('level',t('能力自评','Self-assessment'),['','A1','A2','B1','B2','C1','C2',...(!/^(?:[ABC][12])?$/.test(q.level)?[q.level]:[])])}
 <details><summary>{t('等级说明','Level guide')}</summary>{t('A 基础交流，B 独立对话，C 灵活表达。自评和考试仅自己可见，不影响配对。','A basic, B independent, C proficient. Private, no effect on matching.')}</details>
 {input('exam',t('考试水平（可选）','Exam (optional)'),'IELTS 6.5 / HSK 5')}
 {group(c('兴趣与游戏风格','Interests & play style','興趣同遊戲風格'),<>{tags('interest',t('兴趣','Interests'),[['旅行','Travel'],['音乐','Music'],['推理','Mystery']])}
 {tags('style',t('游戏风格','Play style'),[['慢慢探索','Explore'],['聊天','Chat'],['速通','Speedrun']])}</>)}
 {input('goal',t('学习目标','Goal'))}</div>
}
