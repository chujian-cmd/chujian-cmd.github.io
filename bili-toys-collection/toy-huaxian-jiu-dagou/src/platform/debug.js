// No SDK calls or fabricated online rewards in the all-unlocked build.
export class DebugAdapter {
  constructor() { this.kind = 'debug'; }
  async init() { throw new Error('local_debug'); }
  async identity() { throw new Error('local_debug'); }
  async rankList() { throw new Error('local_debug'); }
  async myRank() { throw new Error('local_debug'); }
  configured() { return false; }
  async taskState() { return 'unavailable'; }
  async navigate() { throw new Error('local_debug'); }
}
