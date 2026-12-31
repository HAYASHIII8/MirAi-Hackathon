import type {ChatMessage,SentNote} from '../shared/index.ts'

export type Query=(sql:string,...args:string[])=>Record<string,unknown>[]

// Keep media out of snapshots and movement frames. Only fetch PCM on demand.
export const VOICE_TTL=24*60*60*1000
export class History {
  // The active database enforces expiry both at read time and on a scheduled wake.
  schedule?:(at:number)=>void
  private query:Query
  private write:(fn:()=>void)=>void
  constructor(query:Query,write:(fn:()=>void)=>void){
    this.write=write
    this.query=query
    query('CREATE TABLE IF NOT EXISTS chats (seq INTEGER PRIMARY KEY, room TEXT, id TEXT UNIQUE, sender TEXT, nonce TEXT, audience TEXT, entry TEXT, pcm TEXT, UNIQUE(room,sender,nonce))')
    query('CREATE INDEX IF NOT EXISTS timeline ON chats(room,seq)')
    query('CREATE INDEX IF NOT EXISTS receipts ON chats(room,sender,seq)')
    query('CREATE INDEX IF NOT EXISTS byAuthor ON chats(sender,seq)')
    query('CREATE TABLE IF NOT EXISTS voiceExpiry (id TEXT PRIMARY KEY,due INTEGER NOT NULL)')
    query('CREATE INDEX IF NOT EXISTS deadlines ON voiceExpiry(due)')
    // Only the server's original millisecond timestamp can start the clock.
    // Clamp even existing deadlines (including earlier upgrade-relative ones).
    // Invalid, missing or future timestamps fail closed. No media leaves SQL.
    query(`INSERT INTO voiceExpiry(id,due)
      SELECT id, CASE WHEN json_valid(entry) THEN
        CASE WHEN json_type(entry,'$.at')='integer'
          AND json_extract(entry,'$.at') BETWEEN 1 AND CAST(? AS INTEGER)
          THEN json_extract(entry,'$.at')+CAST(? AS INTEGER) ELSE 0 END
        ELSE 0 END FROM chats WHERE pcm IS NOT NULL AND pcm<>''
      ON CONFLICT(id) DO UPDATE SET due=MIN(voiceExpiry.due,excluded.due)
      WHERE voiceExpiry.due>excluded.due`,String(Date.now()),String(VOICE_TTL))
    query('UPDATE chats SET audience=NULL WHERE entry IS NULL AND pcm IS NULL AND audience IS NOT NULL')
    this.expire()
  }
  wake(){
    const due=this.query('SELECT MIN(due) AS due FROM voiceExpiry')[0]?.due
    if(due!=null)this.schedule?.(Number(due))
  }
  expire(){
    const now=String(Date.now())
    const rooms=this.query('SELECT DISTINCT room FROM chats JOIN voiceExpiry USING(id) WHERE due<=?',now)
    this.write(()=>{
      this.query('UPDATE chats SET entry=NULL,pcm=NULL,audience=NULL WHERE id IN (SELECT id FROM voiceExpiry WHERE due<=?)',now)
      this.query('DELETE FROM voiceExpiry WHERE due<=?',now)
    })
    this.wake()
    return rooms.map(r=>String(r.room))
  }
  mine(sender:string,offset:number){
    const rows=this.query('SELECT room,id,entry,due FROM chats JOIN voiceExpiry USING(id) WHERE sender=? AND due>? ORDER BY seq DESC LIMIT 21 OFFSET ?',sender,String(Date.now()),String(offset))
    const notes:SentNote[]=rows.slice(0,20).map(row=>{
      const {at,voice}=JSON.parse(String(row.entry))
      return {id:String(row.id),at,until:Number(row.due),home:String(row.room).endsWith('/home'),seconds:voice*.75/32000}
    })
    return {offset,more:rows.length>20,notes}
  }
  list(room:string,user:string):ChatMessage[]{
    return this.query('SELECT entry FROM chats LEFT JOIN voiceExpiry USING(id) WHERE room=? AND instr(audience,?) AND entry IS NOT NULL AND (due IS NULL OR due>?) ORDER BY seq',room,','+user+',',String(Date.now())).map(r=>JSON.parse(String(r.entry)))
  }
  seen(room:string,user:string,nonce:string){
    return this.query('SELECT id FROM chats WHERE room=? AND sender=? AND nonce=?',room,user,nonce).length>0
  }
  append(room:string,ids:string[],entry:ChatMessage,nonce:string,pcm=''){
    let expired:{id:string,audience:string[]}|undefined
    this.write(()=>{
      this.query('INSERT INTO chats(room,id,sender,nonce,audience,entry,pcm) VALUES(?,?,?,?,?,?,?)',room,entry.id!,entry.from,nonce,','+ids.join(',')+',',JSON.stringify(entry),pcm)
      if(pcm)this.query('INSERT INTO voiceExpiry VALUES(?,?)',entry.id!,String(entry.at+VOICE_TTL))
      // Keep receipts beyond the 50-message display window. A late retry must
      // not resurrect a recalled note, even after other players flood the room.
      const old=this.query('SELECT id,audience FROM chats WHERE room=? ORDER BY seq DESC LIMIT 1 OFFSET 50',room)[0]
      if(old){
        expired={id:String(old.id),audience:String(old.audience).split(',').filter(Boolean)}
        this.query('DELETE FROM voiceExpiry WHERE id=?',expired.id)
        this.query('UPDATE chats SET entry=NULL,pcm=NULL,audience=NULL WHERE id=?',expired.id)
      }
      this.query('DELETE FROM chats WHERE room=? AND sender=? AND seq < (SELECT seq FROM chats WHERE room=? AND sender=? ORDER BY seq DESC LIMIT 1 OFFSET 255)',room,entry.from,room,entry.from)
    })
    if(pcm)this.wake()
    return expired
  }
  audio(room:string,id:string,user:string){
    return this.query('SELECT sender,pcm FROM chats JOIN voiceExpiry USING(id) WHERE room=? AND id=? AND instr(audience,?) AND due>?',room,id,','+user+',',String(Date.now()))[0]
  }
  recall(room:string,id:string,user:string){
    this.write(()=>{
      this.query('DELETE FROM voiceExpiry WHERE id IN (SELECT id FROM chats WHERE room=? AND id=? AND sender=?)',room,id,user)
      this.query('UPDATE chats SET entry=NULL,pcm=NULL,audience=NULL WHERE room=? AND id=? AND sender=?',room,id,user)
    })
  }
  owned(id:string,user:string){
    return this.query("SELECT room FROM chats WHERE sender=? AND id=? AND (pcm IS NULL OR pcm<>'')",user,id)[0]?.room
  }
  private prune(){
    this.query('DELETE FROM voiceExpiry WHERE NOT EXISTS (SELECT 1 FROM chats WHERE chats.id=voiceExpiry.id)')
  }
  leave(code:string,user:string,empty:boolean,runs:string[]){
    const prefix=code+'/%'
    if(empty)this.query('DELETE FROM chats WHERE room LIKE ?',prefix)
    else {
      // A departing founder can leave a live run whose key still includes
      // their id. Preserve that run's history for the remaining recipients.
      for(const {room} of this.query('SELECT DISTINCT room FROM chats WHERE room LIKE ?',prefix)){
        const key=String(room).slice(code.length+1)
        if(key!=='home'&&!runs.includes(key))this.query('DELETE FROM chats WHERE room=?',String(room))
      }
      this.query('UPDATE chats SET audience=replace(audience,?,?) WHERE room LIKE ?',','+user+',',',',prefix)
    }
    this.prune()
  }
}
