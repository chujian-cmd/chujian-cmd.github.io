import { GAME } from './config/game.js';
export class DrawingInput {
  constructor(canvas, getWorld, notify, committed) {
    this.canvas = canvas; this.getWorld = getWorld; this.notify = notify; this.committed = committed; this.pointer = null;
    canvas.addEventListener('pointerdown', e => {
      const world = getWorld();
      if (!world || world.status !== 'ready' || this.pointer !== null || !e.isPrimary || e.pointerType === 'mouse' && e.button !== 0) return;
      const p = this.map(e); if (!world.pointAllowed(p)) return;
      e.preventDefault(); this.pointer = e.pointerId; canvas.setPointerCapture(e.pointerId); world.cancelLine(); world.appendPoint(p); this.notify('draw');
    });
    canvas.addEventListener('pointermove', e => {
      if (e.pointerId !== this.pointer) return; e.preventDefault();
      const events = e.getCoalescedEvents?.() || [];
      for (const event of events.length ? events : [e]) { if (this.pointer === null) break; this.append(event); }
    });
    canvas.addEventListener('pointerup', e => {
      if (e.pointerId !== this.pointer) return; this.append(e); if (this.pointer !== null) this.commit();
    });
    canvas.addEventListener('pointercancel', () => this.cancel());
    canvas.addEventListener('lostpointercapture', () => { if (this.pointer !== null) this.cancel(); });
    canvas.addEventListener('contextmenu', e => e.preventDefault());
  }
  map(e) { const r = this.canvas.getBoundingClientRect(); return { x: (e.clientX - r.left) * GAME.width / r.width, y: (e.clientY - r.top) * GAME.height / r.height }; }
  append(e) { const result = this.getWorld().appendPoint(this.map(e)); if (!result.accepted) this.notify('invalid'); if (result.full) this.commit(); else this.notify('draw'); }
  release() { const p = this.pointer; this.pointer = null; if (p !== null && this.canvas.hasPointerCapture(p)) this.canvas.releasePointerCapture(p); }
  commit() { const world = this.getWorld(); this.release(); if (world.start()) this.committed(); else { world.cancelLine(); this.notify('short'); } }
  cancel() { if (this.pointer === null) return; this.release(); this.getWorld()?.cancelLine(); this.notify('canceled'); }
}
