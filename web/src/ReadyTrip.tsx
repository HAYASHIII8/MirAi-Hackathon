import type {Player} from '../../shared/index.ts'
import type {T} from './session'

// Remount on a different offer or mode. A changed roster must never inherit
// the open confirmation (or focus on its departure button).
export function ReadyTrip({players,prepared,t,depart}:{
  players:Player[],prepared:string[],t:T,depart:()=>void
}){
  const going=players.filter(p=>prepared.includes(p.id))
  const staying=players.filter(p=>!prepared.includes(p.id))
  const names=(group:Player[])=>group.map(({id,name},i)=>
    <span key={id}>{i?' · ':''}<bdi>{name}</bdi></span>)
  return <details onToggle={e=>{
    if(e.currentTarget.open)e.currentTarget.scrollIntoView({block:'nearest'})
  }}>
    <summary data-testid="ready-trip">{t('已准备的人先出发','Go with ready players')} · {going.length} ▾</summary>
    <p data-testid="trip-going"><b>{t('同行','Party')}</b> · {names(going)}</p>
    <p data-testid="trip-staying"><b>{t('留在家园','Staying home')}</b> · {names(staying)}</p>
    <div className="row">
      <button type="button" data-testid="trip-cancel" onClick={e=>{e.currentTarget.closest('details')!.open=false}}>{t('再等等','Wait')}</button>
      <button type="button" className="primary" data-testid="trip-start" onClick={depart}>{t('按名单出发','Depart with this party')} →</button>
    </div>
  </details>
}
