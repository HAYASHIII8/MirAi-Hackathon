import {generateCase, getLocalizedCase, validateCase, validateAnswer, type CaseInput, type GeneratedCase, type Consent} from './dynamic.ts'
import {themes} from './dynamic.ts'
import type {Learner} from '../ai/profile.ts'

export type Generator = (input:CaseInput)=>GeneratedCase
export interface Preferences {
  interests:Learner['interests']
  lastChoice?:'garden'|'station'
}

// Only include explicitly selected team preferences. Never read messages or infer language from country.
export function adapt(input:CaseInput, preferences:Preferences):CaseInput {
  const offset = preferences.interests.includes('theatre') ? 12 :
    preferences.interests.includes('maps') ? 3 : 0
  return {...input, seed:((input.seed??0)+offset+(preferences.lastChoice==='garden'?2:0))>>>0}
}

export function openCase(input:CaseInput, generator:Generator=generateCase) {
  // Reject invalid membership and missing permission before invoking a replacement rule.
  const canonical = generateCase(input)
  let data = canonical
  let fallback = false
  try {
    const proposal = generator(structuredClone(canonical.input))
    if (!validateCase(proposal) || JSON.stringify(proposal.input)!==JSON.stringify(canonical.input))
      throw new Error('Invalid proposal')
    data = structuredClone(proposal)
  } catch { fallback = true }
  const inspected = new Set<string>()
  let solved = false
  return {
    mode:'offline-rules' as const, fallback,
    snapshot:()=>structuredClone(data),
    view:(actor:string)=>getLocalizedCase(data,actor),
    inspect(actor:string,room:string) {
      const scene = getLocalizedCase(data,actor)
      if (scene.items[0]?.id!==room) return false
      inspected.add(actor)
      return true
    },
    submit(actor:string,answer:string) {
      if (solved || !inspected.has(actor) || inspected.size!==data.input.players.length ||
        !validateAnswer(data,answer)) return false
      solved=true
      return true
    },
    revoke(actor:string) {
      if (!data.input.material?.subjects.includes(actor)) throw new Error('Not a subject')
      delete data.input.material
    }
  }
}

// A draft holds a fictional theme only. Editing resets every previous confirmation.
export function createDraft(subjects:string[], theme:Consent['theme'], expiry:number) {
  const members = [...new Set(subjects)]
  if (!members.length) throw new Error('Missing subjects')
  const approved = new Set<string>()
  let deleted=false
  function check(actor:string) {
    if (deleted || !members.includes(actor) || !Number.isSafeInteger(expiry) || expiry<=Date.now() ||
        (theme!=='garden' && theme!=='campus')) throw new Error('Unavailable draft')
  }
  return {
    preview(actor:string) {
      check(actor)
      return {...themes[theme]}
    },
    edit(actor:string,next:Consent['theme']) { check(actor); theme=next; approved.clear() },
    confirm(actor:string) { check(actor); approved.add(actor) },
    revoke(actor:string) { check(actor); approved.delete(actor) },
    remove(actor:string) { check(actor); approved.clear(); deleted=true },
    export(actor:string):Consent {
      check(actor)
      if (approved.size!==members.length) throw new Error('Missing consent')
      return {theme,subjects:[...members],authorizedBy:[...approved],expiry,consent:true}
    }
  }
}
