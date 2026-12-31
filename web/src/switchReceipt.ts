import type {GameState} from '../../shared/index.ts'

// One tracker per live socket. Never infer a success from input, a local
// choice, a marker inspection, a rendered dialog or another seat's action.
export class SwitchReceipt {
 private serial=0
 private scope=''
 private on=false
 private at:number|null=null
 accept(g:GameState,now:number,visible=true){
  if(g.snapshotNo!==undefined){
   if(g.snapshotNo<=this.serial)return undefined
   this.serial=g.snapshotNo
  }
  const story=g.phase==='split'?g.story:undefined
  const scope=story?JSON.stringify([g.me,g.code,g.channel,g.walk,g.room,g.chapter,
    story.step,g.party?.revision,story.ribbon?.batch]):''
  const on=!!story?.activated
  if(!on||scope!==this.scope||!visible||story?.relayOnly)this.at=null
  else if(!this.on)this.at=now
  this.on=on
  this.scope=scope
  return {at:this.at}
 }
}
