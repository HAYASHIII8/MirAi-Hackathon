import {useState,useEffect,useRef} from 'react'
import type {Session,T} from './session'

import {clean,expression,practiceLanguage} from './expression'

async function translate(text:string,source:string,target:string){
 const offline=expression(text,source,target)
 if(offline)return offline
 const api=(window as any).Translator
 if(!api||source===target)throw Error()
 const options={sourceLanguage:source,targetLanguage:target}
 if(await api.availability(options)!=='available')throw Error()
 const model=await api.create(options)
 try{
   const result=await model.translate(text)
   if(!result||clean(result)===clean(text))throw Error()
   return result
 }finally{model.destroy()}
}

export function Practice({s,t,target}:{s:Session,t:T,target:string}){
 const language=practiceLanguage(target)
 const [lang,setLang]=useState(language==='en'?'zh-CN':'en-US')
 const [canInstall,offerInstall]=useState(false)
 const speech=(window as any).SpeechRecognition??(window as any).webkitSpeechRecognition
 const [text,edit]=useState('')
 const [status,set]=useState('')
 const cancel=useRef(()=>{})
 const version=useRef(0)
 const reset=()=>{version.current++;cancel.current();set('')}
 useEffect(()=>{
   set('')
   return()=>{version.current++;cancel.current()}
 },[language])
 const recognize=async()=>{
   reset()
   const n=version.current
   set(t('正在本机识别…','Transcribing locally…'))
   try{
     const api=speech
     const options={langs:[lang],processLocally:true}
     const available=await api?.available?.(options)
     if(n!==version.current)return
     offerInstall(false)
     if(available!=='available')throw Error()
     const rec=new api()
     if(!('processLocally' in rec))throw Error()
     rec.lang=lang;rec.processLocally=true
     const buffer=await s.sound.decode(s.draft)
     if(version.current!==n)return
     const ctx=s.sound.context!
     const source=ctx.createBufferSource(),dest=ctx.createMediaStreamDestination()
     const track=dest.stream.getAudioTracks()[0]
     source.buffer=buffer;source.connect(dest)
     let done=false
     const finish=(value='')=>{
       if(done)return
       done=true;clearTimeout(timer);track.stop();source.disconnect();rec.abort()
       if(n!==version.current)return
       if(value){edit(value);set(t('识别草稿，请核对后翻译','Draft transcript. Check before translating.'))}
       else set(t('未识别到语音，可重试或手填','No speech detected. Retry or type.'))
     }
     const timer=setTimeout(()=>finish(),18000)
     cancel.current=()=>finish()
     rec.onresult=(event:any)=>finish(event.results[0][0].transcript)
     rec.onerror=rec.onend=()=>finish()
     rec.onstart=()=>{if(!done)source.start()}
     source.onended=()=>{if(!done)rec.stop()}
     try{rec.start(track)}catch{finish();throw Error()}
   }catch{
     if(n===version.current)set(t('本机识别不可用，请安装浏览器离线语音包或手填','Local recognition unavailable. Install an offline speech pack or type.'))
   }
 }
 return <fieldset><legend>{t('仅自己可见 · 本机练习','Private · On-device practice')}</legend>
 <select data-testid="source-language" aria-label={t('原话语言','Spoken language')} value={lang} onChange={e=>{reset();offerInstall(false);setLang(e.target.value)}}>
 <option value="zh-CN">普通话</option><option value="yue-HK">廣東話</option><option value="en-US">English</option><option value="ja-JP">日本語</option><option value="ko-KR">한국어</option></select>
 <button data-testid="transcribe" onClick={recognize}>{t('识别 / 重试','Transcribe / retry')}</button>
 {canInstall&&<button onClick={async()=>{
   reset()
   const n=version.current
   set(t('正在下载离线包…','Downloading offline pack…'))
   try{
     if(!await speech.install({langs:[lang],processLocally:true}))throw Error()
     if(n===version.current){offerInstall(false);set(t('已安装，请重试识别','Installed. Retry transcription.'))}
   }catch{if(n===version.current)set(t('安装失败，可手动输入','Install failed. Type instead.'))}
 }}>{t('下载离线语音包','Download offline speech pack')}</button>}
 {lang==='zh-CN'&&['127.0.0.1','localhost'].includes(location.hostname)&&
 <button data-testid="local-speech" onClick={async()=>{
   reset()
   const n=version.current
   set(t('正在本机识别…','Transcribing locally…'))
   try{
     const response=await fetch('/local-speech',{method:'POST',redirect:'error',signal:AbortSignal.timeout(20000),
       headers:{'Content-Type':'application/octet-stream'},body:Uint8Array.from(atob(s.draft),c=>c.charCodeAt(0))})
     const {text}=await response.json()
     if(!text)throw Error()
     if(n===version.current){edit(text);set(t('识别草稿，请核对后翻译','Draft transcript. Check before translating.'))}
   }catch{if(n===version.current)set(t('未识别，请重试或手填。需本机 Windows 普通话引擎','Retry or type. Requires local Windows Mandarin speech engine.'))}
 }}>Windows · {t('本机普通话识别','Local Mandarin')}</button>}
 <input data-testid="transcript" placeholder={t('编辑或输入原话，如「等等我」','Edit or type, e.g. Wait for me')} value={text} maxLength={300} onChange={e=>{reset();edit(e.target.value)}}/>
 <button data-testid="translate" disabled={!text.trim()} onClick={async()=>{
   reset();const n=version.current
   if(practiceLanguage(lang)===language){
     set(t('原话已是练习语言，请选择另一种源语言','Already in your practice language. Choose another input language.'))
     return
   }
   set(t('正在本机翻译…','Translating on device…'))
   try{const out=await translate(text,practiceLanguage(lang),language)
     if(version.current===n)set(out)
   }catch{if(version.current===n)set(t('本机无可用译文，请检查语言包或换个说法','No local translation. Check language packs or rephrase.'))}
 }}>{t('翻译成','Translate to')} · {language==='ja'?'日本語':language==='ko'?'한국어':language==='yue'?'廣東話':language==='zh'?'中文':'English'}</button>
 <p role="status">{status}</p>
 </fieldset>
}
