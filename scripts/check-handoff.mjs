// Run from a Git checkout. Include new files so the same checks work before staging.
import {execFileSync} from 'node:child_process'
import {existsSync,readFileSync,readdirSync} from 'node:fs'
import {posix as path} from 'node:path'
import assert from 'node:assert/strict'

const files=execFileSync('git',['ls-files','-z','--cached','--others','--exclude-standard'],{
  encoding:'utf8',env:{...process.env,GIT_OPTIONAL_LOCKS:'0'}
}).split('\0').filter(f=>f&&existsSync(f))
const entries=new Set(files)
const text=file=>readFileSync(file,'utf8')
const json=file=>JSON.parse(text(file))
assert.equal(new Set(files.map(f=>f.toLowerCase())).size,files.length,'Paths only differ by case')
for(const file of ['README.md','AGENTS.md','CONTRIBUTING.md','docs/SETUP.md','docs/QA.md',
  'web/workshop.html','cloudflare/tools/package-lock.json','worker/playtest.mjs',
  'cloudflare/playtest/public/_worker.js','wrangler.playtest.jsonc'])assert(entries.has(file),file)
let links=0
const errors=[]
for(const file of files){
  if(!/\.(md|html|mjs|js|css|tsx?|jsonc?|csv)$/i.test(file))continue
  const s=text(file)
  if(/(?:[a-z]:[\\/]Users[\\/]|[a-z]:[\\/]neXus|\/Users\/[^/]+\/|\/home\/[^/]+\/|file:\/\/\/[a-z]:|ORCA_SESSION[_]ID|-----BEGIN (?:RSA |EC )?PRIVATE KEY-----|github_pat_[a-z0-9_]{25,}|gh[pousr]_[a-z0-9]{32,})/i.test(s))errors.push(file+' possible private path or token')
  if(!file.endsWith('.md'))continue
  for(const [,raw]of s.replace(/\x60{3}[^]*?\x60{3}/g,'').matchAll(/\[[^\]\n]*\]\(([^)\n]+)\)/g)){
    const href=raw.trim().split(/[?#]/)[0]
    if(!href||/^(?:https?:|mailto:)/.test(href))continue
    const target=path.join(path.dirname(file),decodeURIComponent(href)).replace(/\/$/,'')
    if(!entries.has(target)&&!files.some(f=>f.startsWith(target+'/')))errors.push(file+' -> '+raw)
    links++
  }
}
assert.deepEqual(errors,[],'Check private paths or unresolved references: '+errors.join(', '))

const play=json('wrangler.playtest.jsonc')
const proxy=json('cloudflare/playtest/wrangler.jsonc')
const tools=json('cloudflare/tools/package.json')
assert.equal(play.name,'mirai-5l-play')
assert.notEqual(play.name,json('wrangler.jsonc').name)
assert.equal(play.main,'worker/playtest.mjs')
assert.equal(play.assets.directory,'./dist')
assert.equal(play.assets.run_worker_first,true)
assert.equal(play.workers_dev,false)
assert.equal(play.preview_urls,false)
assert(play.durable_objects.bindings.some(b=>b.name==='ROOM'&&b.class_name==='GameRoom'))
assert(play.migrations.some(m=>m.new_sqlite_classes?.includes('GameRoom')))
assert.equal(proxy.name,play.name)
assert.equal(proxy.pages_build_output_dir,'public')
assert(proxy.services.some(b=>b.binding==='WORKER'&&b.service===play.name))
assert.deepEqual(files.filter(f=>f.startsWith('cloudflare/playtest/public/')),['cloudflare/playtest/public/_worker.js'])
assert.deepEqual(readdirSync('cloudflare/playtest/public'),['_worker.js'])
assert.match(tools.scripts['deploy:proxy'],/^cd \.\.\/playtest && wrangler pages deploy public --project-name mirai-5l-play --branch main$/)
assert(tools.scripts['deploy:play'].includes(' --config ../../wrangler.playtest.jsonc --keep-vars --name '+play.name))
for(const file of [play.main,'cloudflare/playtest/public/_worker.js'])assert(text(file).includes('https://'+play.name+'.pages.dev'))
for(const cfg of [play,proxy])assert(!JSON.stringify(cfg).includes('MIRAI_ACCESS_PASSWORD'))
if(existsSync('dist/index.html')){
  const assets=readdirSync('dist',{recursive:true,withFileTypes:true}).filter(x=>x.isFile()).map(x=>x.name)
  assert(assets.includes('pcm.js')&&assets.includes('fusion-pixel-license.txt'))
  assert.deepEqual(assets.filter(f=>/workshop|\.map$|^(?!index\.html).+\.html$/i.test(f)),[])
}
console.log('PASS '+links+' relative Markdown links, package boundaries and playtest bindings')
