import {execFileSync} from 'node:child_process'
import {readFileSync,existsSync,statSync} from 'node:fs'
import {createHash} from 'node:crypto'
const cli=process.env.ORCA_CLI_COMMAND || 'orca'
const query=(...args)=>JSON.parse(execFileSync(cli,[...args,'--json'],{encoding:'utf8',maxBuffer:33554432,timeout:15000})).result
const root=process.cwd().replaceAll('\\','/')
const workspace=query('worktree','ps').worktrees.find(w=>w.path.replaceAll('\\','/')===root)
if(!workspace) throw Error('workspace missing')
const agents=query('agent','list').agents.filter(a=>a.worktreeId.endsWith('::'+root))
const read=f=>readFileSync(f,'utf8')
const hand='local-nexus/GAME-HANDOFF-v06.md'
const sha=createHash('sha256').update(readFileSync(hand)).digest('hex').toUpperCase()
const lock=read('docs/WRITER_LOCK.md')
const bad=[]
for(const name of ['WRITER_LOCK','STATUS','CHECKPOINTS','FALLBACK_PROTOCOL']){
  const s=read('docs/'+name+'.md')
  if(!s.includes(hand)||!s.includes('CHECKPOINTS.md')||!s.includes('只读')) bad.push(name)
}
for(const role of ['Lead','Net','Web','AI','QA']){
  const path='local-nexus/ACK-'+role+'.md'
  if(!existsSync(path)||!read(path).toUpperCase().includes(sha)) bad.push(role)
}
console.log(new Date().toLocaleString('zh-CN'),lock.split('\n').slice(1,3).join(' '),read('docs/CHECKPOINTS.md').split('\n')[1])
for(const a of agents){
  const b=workspace.agents.find(x=>x.orcaSessionId===a.orcaSessionId)
  console.log(a.title.slice(0,22),a.orcaSessionId,a.agent,a.state,b?.state)
  if(!b||b.state!==a.state||a.orcaSessionId.startsWith('53d61567')&&a.state==='working') bad.push(a.orcaSessionId)
}
const watch='local-nexus/WATCH.md'
console.log('WATCH mtime',existsSync(watch)?statSync(watch).mtime.toLocaleString('zh-CN'):'missing')
if(!lock.split('\n')[1].includes('ACTIVE')||!lock.includes('当前唯一写入者 = CODEX-6.3-ASTRA')) bad.push('lock')
if(agents.filter(a=>a.agent==='codex').length!==5) bad.push('codex count')
console.log('review',bad)
if(bad.length) process.exitCode=1
