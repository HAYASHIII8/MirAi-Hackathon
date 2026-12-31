import {voiceText} from './voiceText'
import type {GameState,Language} from '../../shared'
import type {Session,T} from './session'
import {useCopy} from './journey'
import {memberTag,useHub} from './Hub'

export function AudioWarning({s,t,menu}:{s:Session;t:T;menu:Language}){
 if(!s.reason)return null
 const notice={
  denied:t('麦克风不可用，请检查权限后重试。也可以直接打字。','Mic unavailable. Check permission and retry, or type instead.'),
  device:t('麦克风已断开，请选择设备后重新开启','Mic disconnected. Select a device and restart.'),
  audience:t('听众已变化，已关麦。请核对名单后再开麦。','Audience changed. Mic off. Review the list before speaking again.'),
  background:voiceText(menu).stopped+' '+voiceText(menu).resume,
  disconnected:t('通话因断线暂停，重连后可重新开麦','Mic paused. Turn it on after reconnecting.'),
  channel:voiceText(menu).channel,
  unavailable:t('开麦未确认，请重试或打字。','Mic not confirmed. Retry or type.')
 }
 return <small role="status" data-testid="mic-reason">{notice[s.reason]}</small>
}

// The shared Chat is hidden on Me and in lists. Leaving a thread must never
// hide a live microphone or turn the group subscription into a private call.
export function GroupAudio({s,g,t,menu}:{s:Session;g:GameState;t:T;menu:Language}){
 const c=useCopy(),hub=useHub(),words=voiceText(menu)
 const elsewhere=hub.page!=='game'&&(hub.page==='profile'||hub.folder!=='talk'||!hub.reading)
 const listeners=g.hearing?.listeners??[]
 const group=g.phase==='home'?c('家园群聊','Home chat','家園群組'):c('小队群聊','Party chat','小隊群組')
 const outside=elsewhere||!!hub.to
 if(!s.mode&&!((s.listening||s.joining)&&outside)&&!(s.reason&&elsewhere))return null
 return <div className="group-audio" data-testid="group-audio">
  {s.mode&&<>
   <span role="status">{!s.capturing?s.mode==='mic'&&!s.permitted?words.pending:words.permission:s.mode==='voice'?t('仅本机录音，尚未发送','Recording locally, not sent'):t('已开麦','Mic live')}
    {s.mode==='mic'&&<> · {group} · {listeners.map(p=>p.name+' '+memberTag(p.id,listeners)).join('、')||t('暂无收听者，可先打字。','No listeners. You can type instead.')}</>}
   </span>
   <button type="button" className="hub-capture" onClick={()=>s.record(s.mode!,g.hearing?.scope)}>{!s.capturing?words.cancel:s.mode==='mic'?t('关麦','Mic off'):t('停止录音','Stop recording')}</button>
  </>}
  {s.joining&&outside&&<><span>{words.joining}</span><button type="button" onClick={()=>s.subscribe()}>{words.cancel}</button></>}
  {s.listening&&outside&&<>
   <span role="status">{group} · {s.locked?t('点击收听解锁播放','Tap Listen to enable audio'):t('正在收听群聊','Listening to group')}</span>
   <button type="button" data-testid="mute-group" onClick={()=>s.subscribe()}>{t('暂停收听','Mute playback')}</button>
  </>}
  {elsewhere&&<AudioWarning {...{s,t,menu}}/>}
 </div>
}
