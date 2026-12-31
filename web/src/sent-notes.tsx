import type {Session,T} from './session'

export function SentNotes({s,t}:{s:Session;t:T}){
 const list=s.sentNotes
 const fetchPage=(offset:number)=>s.send({type:'myVoice',offset})
 return <details className="sent-notes" onToggle={e=>{if(e.currentTarget.open)fetchPage(0)}}>
   <summary data-testid="my-voice">{t('我的已发语音','My sent notes')}</summary>
   <small>{t('离开频道后仍可撤回。这里不提供旧频道回放。已被听过或另存的内容无法收回。','Recall even after leaving. No replay of past channels here. This cannot undo listening or copying.')}</small>
   <small>{t('新旧录音均从发送起最多保留 24 小时。无法核实发送时间的旧录音会在升级时过期。','All notes expire within 24 hours of sending. Older notes without a reliable send time expire at upgrade.')}</small>
   <button onClick={()=>fetchPage(0)}>{t('刷新','Refresh')}</button>
   {list&&!list.notes.length&&<small data-testid="no-notes">{t('此页没有可撤回的语音','No notes to recall on this page')}</small>}
   {list?.notes.map(n=><article key={n.id}>
     {n.home?t('家园群聊','Group chat'):t('小队群聊','Team chat')} · {new Date(n.at).toLocaleString()} · {n.seconds.toFixed(1)}s
     <small> · {t('到期','Expires')} {new Date(n.until).toLocaleString()}</small>
     <button data-testid="recall-note" onClick={()=>s.send({type:'recall',id:n.id})}>{t('撤回','Recall')}</button>
   </article>)}
   {!!list?.offset&&<button onClick={()=>fetchPage(Math.max(0,list.offset-20))}>{t('上一页','Previous')}</button>}
   {list?.more&&<button onClick={()=>fetchPage(list.offset+20)}>{t('下一页','Next page')}</button>}
 </details>
}
