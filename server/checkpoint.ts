import { existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import type { Home, Member } from './model.ts';

import {restore, type Save} from './restore.ts';

// Persist only game data and token digests. All media, chat and connection
// state live outside these maps. Never silently overwrite a broken save.
export class Checkpoint {
  homes = new Map<string, Home>();
  members = new Map<string, Member>();
  private file: string;

  constructor(dir: string) {
    mkdirSync(dir, {recursive:true,mode:0o700});
    this.file = join(dir,'checkpoint.json');
    if (!existsSync(this.file)) return;
    const save: Save = JSON.parse(readFileSync(this.file,'utf8'));
    restore(save,this.members,this.homes);
  }

  commit() {
    const snapshot: Save = {version:1,homes:[...this.homes.values()],members:[...this.members.values()]};
    const tmp = this.file + '.tmp';
    writeFileSync(tmp,JSON.stringify(snapshot),{mode:0o600,flush:true});
    // A Windows reader can momentarily deny replacement after a flush.
    // Keep atomic rename and bound stalls. Never unlink the previous save.
    const delays=[2,5,10,20]
    for(let n=0;;n++){
      try{renameSync(tmp,this.file);return}
      catch(error){
        const code=(error as NodeJS.ErrnoException).code
        if(process.platform!=='win32'||n>=delays.length||!['EPERM','EACCES','EBUSY'].includes(code??''))throw error
        Atomics.wait(new Int32Array(new SharedArrayBuffer(4)),0,0,delays[n])
      }
    }
  }
}
