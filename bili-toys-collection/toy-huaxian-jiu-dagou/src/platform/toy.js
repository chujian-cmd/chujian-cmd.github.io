import { PLATFORM, GAME } from '../config/game.js';

export class PlatformError extends Error { constructor(code) { super(code); this.code = code; } }
export const withTimeout = (promise, ms = PLATFORM.timeoutMs) => new Promise((resolve, reject) => {
  const timer = setTimeout(() => reject(new PlatformError('timeout')), ms);
  Promise.resolve(promise).then(v => { clearTimeout(timer); resolve(v); }, e => { clearTimeout(timer); reject(e); });
});
export class ToyAdapter {
  constructor() { this.kind = 'bilibili'; }
  init() {
    if (!this.initializing) this.initializing = this.initialize().catch(error => { this.initializing = null; throw error; });
    return this.initializing;
  }
  async initialize() {
    if (globalThis.toy) return;
    // Local play never contacts the platform. The official host owns Toy identity.
    if (!/(^|\.)(bilibili\.com|bilibilitoy\.com)$/.test(location.hostname)) throw new PlatformError('local');
    await withTimeout(new Promise((resolve, reject) => {
      const script = document.createElement('script'); script.src = PLATFORM.sdkUrl; script.async = true;
      script.onload = resolve; script.onerror = () => reject(new PlatformError('network')); document.head.append(script);
    }));
  }
  async call(method, ...args) {
    const sdk = globalThis.toy;
    if (typeof sdk?.[method] !== 'function') throw new PlatformError('unsupported');
    return withTimeout(sdk[method](...args));
  }
  async identity() {
    const result = await this.call('getUserProfile'), data = result?.data || result;
    const openId = data?.toyOpenId ?? data?.toy_open_id;
    if (typeof openId === 'string' && openId.trim()) return { id: `toy:${openId}`, name: data.nickname || data.uname || data.name || '' };
    const uid = data?.mid ?? data?.uid;
    if (!uid || !/^\d+$/.test(String(uid))) throw new PlatformError('not_logged_in');
    return { id: String(uid), name: data.name || data.uname || data.nickname || '' };
  }
  async readProgress() { const raw = await this.call('getCloudStorage', [GAME.storage.cloudKey]); return JSON.parse(raw?.[GAME.storage.cloudKey] || 'null'); }
  writeProgress(value) { return this.call('setCloudStorage', { [GAME.storage.cloudKey]: JSON.stringify(value) }); }
  submit(score) { return this.call('submitScore', { board: GAME.board, score }); }
  rankList() { return this.call('getRankList', { board: GAME.board, period: 'all', limit: GAME.rankLimit }); }
  myRank() { return this.call('getMyRank', { board: GAME.board, period: 'all' }); }
  configured(task) { return task === 'follow' ? !!PLATFORM.authorUid : !!PLATFORM.videoBvid && Number.isSafeInteger(PLATFORM.videoAid) && PLATFORM.videoAid > 0; }
  async taskState(task) {
    if (!this.configured(task)) return 'unavailable';
    const result = task === 'follow' ? await this.call('getAuthorRelation') : await this.call('getVideoUserActions', { aids: [PLATFORM.videoAid] });
    if (result?.status === 'unsupported') return 'unsupported';
    if (task === 'follow') {
      const relation = result?.data ?? result;
      if (typeof relation?.isFollowing !== 'boolean') throw new PlatformError('unknown_schema');
      return relation.isFollowing ? 'met' : 'unmet';
    }
    const item = result?.items?.find(i => (i.bvid === PLATFORM.videoBvid || String(i.aid) === String(PLATFORM.videoAid)) && i.status === 'ok');
    if (!item) throw new PlatformError('unknown_schema');
    const values = PLATFORM.coinFields.map(key => item[key]).filter(v => typeof v === 'boolean' || (typeof v === 'number' && Number.isFinite(v) && v >= 0));
    if (!values.length) throw new PlatformError('unknown_schema');
    return values.some(v => v === true || (typeof v === 'number' && v > 0)) ? 'met' : 'unmet';
  }
  navigate(task) {
    if (!this.configured(task)) return Promise.reject(new PlatformError('unavailable'));
    // Called synchronously from the click handler: preserve browser user activation.
    return this.call('navigate', task === 'follow' ? { type: 'space', id: PLATFORM.authorUid } : { type: 'video', id: PLATFORM.videoBvid });
  }
}
