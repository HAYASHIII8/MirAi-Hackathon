import {useState} from 'react'
import type {Language} from '../../shared/index.ts'
import {storyThread,travelBook} from './storyThread.ts'
import './travelNote.css'

type Props={step:number; chapter:number; target:Language; menu:Language; practice:boolean; finished:boolean}

export function TravelNote({step,chapter,target,menu,practice,finished}:Props) {
  if (practice || chapter<1 || chapter>4 || !Number.isInteger(chapter)) return null
  const labels=travelBook[menu]
  const index=chapter-1
  if (finished) return <Postscript key={chapter+'-'+target+'-'+menu} chapter={chapter} target={target} menu={menu}/>
  const line=storyThread(step,target,practice)
  if (!line || Math.floor(step/3)!==index) return null
  const translation=storyThread(step,menu,practice)
  return <details className="travel-note" key={step+'-'+target+'-'+menu} data-testid="passage">
    <summary onClick={e=>{
      // Before native details activation, open means this pointer click closes the outer note.
      if(!e.detail||e.defaultPrevented||e.altKey||e.ctrlKey||e.metaKey||e.shiftKey||
        !e.currentTarget.parentElement?.hasAttribute('open')||document.querySelector('dialog[open],[aria-modal=true]'))return
      const action=e.currentTarget.closest('#map')?.querySelector<HTMLButtonElement>('[data-testid=interact][data-target]:enabled')
      if(action?.getClientRects().length)action.focus()
    }}>
      <span lang={target}>{line[0]}</span>
      <span className="travel-tab" lang={menu}>{labels.ask}</span>
    </summary>
    <div className="travel-inner">
      <span className="travel-label" lang={menu}>{labels.focus[index]}</span>
      <div lang={target} className="travel-quote">{line[1]}</div>
      {target!==menu && translation && <details lang={menu}><summary>{labels.meaning}</summary>
        <div>{translation[0]}</div><div>{translation[1]}</div>
      </details>}
    </div>
  </details>
}

function Postscript({chapter, target,menu}:Pick<Props,'chapter'|'target'|'menu'>) {
  const [choice,choose]=useState<number>()
  const [flip]=useState(()=>Math.random()<0.5)
  const labels=travelBook[menu],note=travelBook[target].notes[chapter-1]
  const [scene,question,yes,no,why]=note
  return <details className="travel-note" data-testid="postscript">
    <summary>
      <span lang={target}>{scene}</span>
      <span lang={menu} className="travel-tab">{labels.tryIt}</span>
    </summary>
    <div className="travel-inner">
      <span className="travel-label" lang={menu}>{labels.focus[chapter-1]}</span>
      <div className="travel-quote" lang={target}>{question}</div>
      <div className="travel-replies" lang={target}>{(flip?[no,yes]:[yes,no]).map((text,i)=>
        <button type="button" key={i} aria-pressed={choice===i}
          data-result={choice===i?(text===yes?'right':'retry'):undefined}
          onClick={()=>choose(i)}>
          {choice===i && <span aria-hidden="true">{text===yes?'✓ ':'↺ '}</span>}{text}
        </button>)}</div>
      <div aria-live="polite" role="status" className="travel-result">{choice!==undefined &&
        <><b>{(flip?choice===1:choice===0)?'✓':'↺ '+labels.again}</b> <span lang={target}>{why}</span></>}</div>
      {target!==menu && <details lang={menu}><summary>{labels.meaning}</summary>
        <div>{labels.notes[chapter-1][0]}</div>
        <div>{labels.notes[chapter-1][1]}</div>
        {choice!==undefined && <div>{labels.notes[chapter-1][4]}</div>}
      </details>}
    </div>
  </details>
}
