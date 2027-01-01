// Local checks only. Don't create a game, log credentials or edit user files.
import {createServer} from 'node:net'
import {resolve} from 'node:path'
import {access,constants,readFile} from 'node:fs/promises'
import {createRequire} from 'node:module'
import {fileURLToPath} from 'node:url'
import {basename,dirname} from 'node:path'

const root = fileURLToPath(new URL('../',import.meta.url))
const require = createRequire(import.meta.url)
const check = (ok,description) => {
  console.log(ok ? 'OK  ' : 'FAIL',description)
  if(!ok) process.exitCode=1
}
const note = text => console.log('INFO',text)
const [major,minor]=process.versions.node.split('.').map(Number)
check(major>24 || major===24 && minor>=12, 'Node '+process.version+' (>=24.12, tested 26.13.0)')
try{
  const {DatabaseSync}=await import('node:sqlite')
  const db=new DatabaseSync(':memory:')
  check(db.prepare('SELECT 1 AS ready').get().ready===1,'SQLite')
  db.close()
}catch{check(false,'Use the standard Node.js distribution with node:sqlite.')}
const pkg=JSON.parse(await readFile(resolve(root,'package.json'),'utf8'))
for(const [name,version] of Object.entries({...pkg.dependencies,...pkg.devDependencies})){
  try{
    const json=JSON.parse(await readFile(resolve(root,'node_modules',name,'package.json'),'utf8'))
    check(json.version===version,name+' '+json.version+' (expected '+version+')')
  }catch{check(false,name+' missing. Run npm run setup.')}
}
if(!process.exitCode){
  try{
    await import('vite')
    check(true,'Vite and native dependencies')
  }catch{check(false,'Vite failed to load. Install dependencies locally including optional platform packages.')}
}
const variables=['PORT','WEB_PORT','MIRAI_DATA_DIR','HOST','MIRAI_TRUST_GATE','MIRAI_CERT','MIRAI_KEY']
const custom=variables.filter(k=>process.env[k])
if(custom.length)note('Overrides set: '+custom.join(', ')+'. See docs/SETUP.md.')
if(process.env.MIRAI_TRUST_GATE==='1')check(false,'Unset MIRAI_TRUST_GATE before local development.')
const ports=[['PORT',8787],['WEB_PORT',5173]].map(([key,def])=>[key,Number(process.env[key]||def)])
check(ports[0][1]!==ports[1][1],'Frontend and backend ports differ')
for(const [key,port]of ports){
  if(!Number.isInteger(port)||port<1||port>65535){check(false,'Invalid '+key);continue}
  const s=createServer()
  const error=await new Promise(done=>{
    s.once('error',e=>done(e.code))
    s.listen(port,'127.0.0.1',()=>s.close(()=>done(null)))
  })
  if(error)note(key+' '+port+' ('+error+'). If another game is running, use the alternate ports and a separate save folder in docs/SETUP.md.')
  else note(key+' '+port+' is currently available')
}
const data=resolve(root,process.env.MIRAI_DATA_DIR||'server/.mirai')
let dir=data
for(;;){
  try{await access(dir,constants.W_OK);check(true,'Local save directory or its parent is writable');break}
  catch(e){if(e.code!=='ENOENT'||dirname(dir)===dir){check(false,'Check write permissions for '+basename(data));break}dir=dirname(dir)}
}
try{
  const {chromium}=require('playwright')
  await access(chromium.executablePath())
  note('Playwright Chromium installed')
}catch{note('For browser tests run npm run setup:browser. A normal browser is enough to play.')}
try{
  createRequire(resolve(root,'cloudflare/tools/package.json')).resolve('miniflare')
  note('Miniflare installed')
}catch{note('Optional edge tests need npm run setup:cloud. No cloud login needed.')}
if(!process.exitCode)console.log('Ready. Start with npm run dev. Read docs/SETUP.md for environment notes.')
