// One-shot repository check. Never starts services, agents or scheduled tasks.
import {execFileSync} from 'node:child_process'
import {existsSync,readFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'
const git=(...args)=>execFileSync('git',args,{encoding:'utf8',env:{...process.env,GIT_OPTIONAL_LOCKS:'0'}})
const files=git('ls-files','--cached','--others','--exclude-standard','-z').split('\0').filter(Boolean)
const banned=/(^|\/)(node_modules|\.mirai|save|saves|test-results|local-nexus|\.wrangler|proof-[^/]+|[^/]*evidence|dist|reports|screenshots|recordings|access(?:\.txt)?|\.env[^/]*|\.dev\.vars[^/]*|secret[s]?\.json|credentials\.json|checkpoint\.json|MOTION\.html|MOVEMENT\.md)(\/|$)|\.(sqlite[^/]*|db|zip|har|key|pfx|pem|log|mp4|webm|wav|pcm)$/i
assert.deepEqual(files.filter(f=>banned.test(f)),[])
const probes=['access','server/access','save/ports.json','proof-run/result.png','evidence/summary.txt','server/.mirai/history.sqlite','.dev.vars','.env.local','test-results/capture.png']
assert.deepEqual(git('check-ignore','--no-index','--',...probes).trim().split(/\r?\n/),probes)
for(const p of ['worker/index.mjs','worker/game-room.mjs','worker/cloud-checkpoint.mjs','cloudflare/pages/_worker.js','shared/gate.mjs','shared/path.ts','web/public/pcm.js','web/src/fonts/LICENSE','web/src/tide/README.md','web/src/voiceText.ts','web/src/flags/SOURCES.md','tests/voice-contract.mjs'])assert(existsSync(p)&&files.includes(p),p)
const config=JSON.parse(readFileSync('wrangler.jsonc','utf8'))
assert.equal(config.main,'worker/index.mjs')
assert.equal(config.assets.run_worker_first,true)
assert(config.durable_objects.bindings.some(b=>b.name==='ROOM'&&b.class_name==='GameRoom'))
assert(config.migrations.some(m=>m.new_sqlite_classes?.includes('GameRoom')))
if(existsSync('dist/index.html')){
 const hash=f=>createHash('sha256').update(readFileSync(f)).digest('hex')
 assert.equal(hash('dist/fusion-pixel-license.txt'),hash('web/src/fonts/LICENSE'))
 assert.equal(hash('dist/pcm.js'),hash('web/public/pcm.js'))
}
console.log('Local repository safeguards passed')