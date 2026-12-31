import type {Language} from '../../shared/index'
export const display:Record<Language,string>={zh:'简体中文',en:'English',yue:'廣東話',ja:'日本語',ko:'한국어'}
export const choices=['zh','en','yue','ja','ko'] as const
// Composition sessions are per input. Keep IME confirmation away from form default submit.
const composing=new WeakSet<EventTarget>()
document.addEventListener('compositionstart',e=>{if(e.target)composing.add(e.target)},true)
for(const ev of ['compositionend','blur'])document.addEventListener(ev,e=>{if(e.target)composing.delete(e.target)},true)
document.addEventListener('keydown',e=>{
 if(e.key==='Enter'&&(e.isComposing||e.keyCode===229||e.target&&composing.has(e.target))){
   e.preventDefault()
   e.stopPropagation()
 }
},true)
document.addEventListener('submit',e=>{
 const field=document.activeElement
 if(field&&composing.has(field)){e.preventDefault();e.stopPropagation()}
},true)
