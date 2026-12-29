// Durable-Object backed checkpoint: same maps/commit contract as server/checkpoint.ts,
// but persistence is delegated to DO storage via the callback.
export class CloudCheckpoint {
  homes = new Map();
  members = new Map();
  constructor(save, persist) {
    this.persist = persist;
    if (!save || save.version !== 1) return;
    for (const p of save.members || []) this.members.set(p.id, p);
    for (const h of save.homes || []) {
      if (h && h.code && Array.isArray(h.members) && h.members.length) this.homes.set(h.code, h);
    }
  }
  commit() {
    const snapshot = { version: 1, homes: [...this.homes.values()], members: [...this.members.values()] };
    this.persist(snapshot);
  }
}
