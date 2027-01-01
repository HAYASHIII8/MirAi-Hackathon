// Use the same flags on Windows, macOS and Linux. Leave the caller's shell alone.
import {spawnSync} from 'node:child_process'
const child=spawnSync(process.execPath,['--test','tests/ui.mjs'],{
  stdio:'inherit',
  env:{...process.env,QA_STORY:'1',QA_DUPLICATE:'1'}
})
if(child.error)throw child.error
process.exitCode=child.status??1
