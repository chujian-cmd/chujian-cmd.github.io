import { GAME } from './config/game.js';
import { blankSave, cleanSave, mergeSave, totals } from './records.js';
export class Store {
  constructor(adapter, changed = () => {}) {
    this.adapter = adapter; this.changed = changed; this.user = 'guest'; this.generation = 0; this.mode = 'local'; this.memoryOnly = false;
    this.value = this.readLocal(); this.dirty = false; this.syncing = false;
  }
  get key() { return GAME.storage.prefix + this.user; }
  readLocal() { try { return cleanSave(JSON.parse(localStorage.getItem(this.key))); } catch { return blankSave(); } }
  persist() {
    try { localStorage.setItem(this.key, JSON.stringify(this.value)); this.memoryOnly = false; } catch { this.memoryOnly = true; }
    this.changed();
  }
  connect() {
    if (this.connecting) return this.connecting;
    this.connecting = this.connectOnce().finally(() => { this.connecting = null; });
    return this.connecting;
  }
  async connectOnce() {
    const generation = ++this.generation;
    this.cloudReady = false;
    try {
      await this.adapter.init(); const user = await this.adapter.identity();
      if (generation !== this.generation) return;
      if (user.id !== this.user) { this.user = user.id; this.value = this.readLocal(); this.changed(); }
      this.name = user.name; this.mode = 'pending';
      // Read before writing; a failed cloud read must never overwrite unseen cloud progress.
      const cloud = await this.adapter.readProgress();
      if (generation !== this.generation) return;
      this.value = mergeSave(this.value, cloud); this.cloudReady = true; this.dirty = true; this.persist(); await this.sync();
    } catch { if (generation === this.generation) { this.mode = this.user === 'guest' ? 'local' : 'pending'; this.changed(); await this.sync(); } }
  }
  update(mutator) { mutator(this.value); this.value = cleanSave(this.value); this.dirty = true; this.mode = this.user === 'guest' ? 'local' : 'pending'; this.persist(); void this.sync(); }
  async sync() {
    if (!this.dirty || this.syncing || this.user === 'guest') return;
    this.syncing = true;
    const generation = this.generation, user = this.user, snapshot = structuredClone(this.value);
    try {
      const identity = await this.adapter.identity();
      if (identity.id !== user) { this.cloudReady = false; void this.connect(); return; }
      if (generation !== this.generation) return;
      const results = await Promise.allSettled([
        this.cloudReady ? this.adapter.writeProgress(snapshot) : Promise.reject(new Error('cloud_not_ready')),
        this.adapter.submit(totals(snapshot.best).score),
      ]);
      if (results.some(r => r.status === 'rejected')) throw new Error('sync_pending');
      if (generation !== this.generation) return;
      this.dirty = JSON.stringify(snapshot) !== JSON.stringify(this.value); this.mode = this.dirty ? 'pending' : 'sync';
    } catch { if (generation === this.generation) this.mode = 'pending'; }
    finally { this.syncing = false; this.changed(); }
  }
}
