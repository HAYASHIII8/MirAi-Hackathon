import {restore} from '../server/restore.ts'

// Durable-Object backed checkpoint: same maps/commit contract as server/checkpoint.ts,
// but persistence is delegated to DO storage via the callback.
export class CloudCheckpoint {
  homes = new Map();
  members = new Map();
  constructor(save, persist) {
    this.persist = persist;
    if (save!==undefined) restore(save,this.members,this.homes)
  }
  commit() {
    const snapshot = { version: 1, homes: [...this.homes.values()], members: [...this.members.values()] };
    this.persist(snapshot);
  }
}

// No single KV value grows with the entire player population. The first
// successful commit imports the v1 save, leaving the original backup intact.
export async function loadCheckpoint(storage) {
  const {sql}=storage
  sql.exec('CREATE TABLE IF NOT EXISTS game_records (kind TEXT, id TEXT, value TEXT, PRIMARY KEY(kind,id))')
  const version=[...sql.exec("SELECT value FROM game_records WHERE kind='schema'")][0]?.value
  if(version!==undefined&&version!=='1')throw Error('Unsupported record version')
  let save, previous=new Map()
  if(version===undefined&&[...sql.exec('SELECT 1 FROM game_records LIMIT 1')].length)
    throw Error('Missing record version')
  if(version){
    save={version:1,members:[],homes:[]}
    for(const {kind,id,value} of sql.exec("SELECT kind,id,value FROM game_records WHERE kind!='schema'")){
      if(kind!=='members'&&kind!=='homes')throw Error('Unknown game record')
      const record=JSON.parse(value)
      if((kind==='members'?record.id:record.code)!==id)throw Error('Checkpoint identifier mismatch')
      save[kind].push(record)
      previous.set(kind+':'+id,value)
    }
  }else save=await storage.get('save')
  return new CloudCheckpoint(save,snapshot=>{
    const next=new Map()
    for(const kind of ['members','homes'])for(const record of snapshot[kind]){
      next.set(kind+':'+(kind==='members'?record.id:record.code),JSON.stringify(record))
    }
    storage.transactionSync(()=>{
      if(!previous.size)sql.exec("INSERT OR IGNORE INTO game_records VALUES('schema','','1')")
      for(const [key,value] of next)if(previous.get(key)!==value){
        const i=key.indexOf(':'),kind=key.slice(0,i),id=key.slice(i+1)
        sql.exec('INSERT OR REPLACE INTO game_records VALUES(?,?,?)',kind,id,value)
      }
      for(const key of previous.keys())if(!next.has(key)){
        const i=key.indexOf(':'),kind=key.slice(0,i),id=key.slice(i+1)
        sql.exec('DELETE FROM game_records WHERE kind=? AND id=?',kind,id)
      }
    })
    previous=next
  })
}
