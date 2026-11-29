import { GAME, ASSETS, SKINS, CHARACTERS } from './config/game.js';
import { C } from './config/copy.js';
import { worldPoint } from './geometry.js';

export class Renderer {
  constructor(canvas) { this.canvas = canvas; this.ctx = canvas.getContext('2d'); this.images = {}; this.slow = 0; this.low = false; }
  async load() {
    const results = await Promise.allSettled(Object.entries(ASSETS).filter(([, p]) => typeof p === 'string').map(([key, url]) => new Promise((resolve, reject) => {
      const img = new Image(); img.onload = () => { this.images[key] = img; resolve(); }; img.onerror = reject; img.src = url;
    })));
    return results.every(r => r.status === 'fulfilled');
  }
  resize(scale) {
    const ratio = Math.min(devicePixelRatio || 1, GAME.render.dprLimit) * scale;
    this.canvas.width = Math.round(GAME.width * ratio); this.canvas.height = Math.round(GAME.height * ratio);
    this.ctx.setTransform(this.canvas.width / GAME.width, 0, 0, this.canvas.height / GAME.height, 0, 0);
  }
  text(text, x, y, size = 24, color = GAME.palette.ink, align = 'center') {
    const c = this.ctx; c.fillStyle = color; c.font = `700 ${size}px "Microsoft YaHei",sans-serif`; c.textAlign = align; c.fillText(text, x, y);
  }
  asset(key, x, y, size, rotation = 0) {
    const c = this.ctx, img = this.images[key]; c.save(); c.translate(x, y); c.rotate(rotation);
    if (img) c.drawImage(img, -size / 2, -size / 2, size, size);
    else { c.fillStyle = key === 'bee' ? '#e7b444' : '#c2a77b'; c.beginPath(); c.arc(0, 0, size / 2, 0, Math.PI * 2); c.fill(); this.text(key === 'dog' ? '犬' : key === 'bee' ? '蜂' : '巢', 0, size / 6, size / 3); }
    c.restore();
  }
  background() {
    const c = this.ctx; c.clearRect(0, 0, GAME.width, GAME.height); c.fillStyle = GAME.palette.paper; c.fillRect(0, 0, GAME.width, GAME.height);
    c.fillStyle = '#d4d4bd';
    for (let y = 24; y < GAME.height; y += 32) for (let x = 24; x < GAME.width; x += 32) { c.beginPath(); c.arc(x, y, 0.9, 0, Math.PI * 2); c.fill(); }
  }
  stroke(points, color, width, dashed = false) {
    if (points.length < 2) return;
    const c = this.ctx; c.save(); c.strokeStyle = color; c.lineWidth = width; c.lineCap = 'round'; c.lineJoin = 'round';
    if (dashed) c.setLineDash([10, 12]);
    c.beginPath(); c.moveTo(points[0].x, points[0].y); for (const p of points.slice(1)) c.lineTo(p.x, p.y); c.stroke(); c.restore();
  }
  home(time, settings = {}) {
    this.background(); const c = this.ctx, wave = settings.reduced ? 0 : Math.sin(time / 600) * 4;
    c.save(); c.translate(0, 10);
    c.fillStyle = '#e9ecd9'; c.beginPath(); c.ellipse(355, 730, 245, 187, -0.1, 0, Math.PI * 2); c.fill();
    c.strokeStyle = '#bbc6a1'; c.lineWidth = 2; c.setLineDash([6, 10]);
    c.beginPath(); c.moveTo(544, 529); c.bezierCurveTo(700, 690, 548, 754, 481, 682); c.stroke(); c.setLineDash([]);
    this.asset('hive', 570, 544, 111, -0.12);
    this.asset('bee', 568, 680 + wave, 65, 0.14); this.asset('bee', 150, 605 - wave, 59, -0.25);
    this.stroke([{ x: 191, y: 860 }, { x: 194, y: 759 }, { x: 233, y: 652 }, { x: 311, y: 605 }, { x: 411, y: 616 }, { x: 473, y: 701 }, { x: 507, y: 859 }], '#293c35', 16);
    this.asset(settings.character === 'cow' ? 'cow' : 'dog', 359, 765 + wave * 0.2, 253);
    this.stroke([{ x: 120, y: 899 }, { x: 610, y: 899 }], '#738768', 4);
    c.fillStyle = '#e7dec6'; c.fillRect(120, 902, 490, 21);
    for (let x = 134; x < 610; x += 24) this.stroke([{ x, y: 904 }, { x: x - 12, y: 920 }], '#c4bba1', 1.5);
    c.fillStyle = '#ec955b'; c.beginPath(); c.arc(193, 861, 9, 0, Math.PI * 2); c.fill(); c.beginPath(); c.arc(507, 861, 9, 0, Math.PI * 2); c.fill();
    c.save(); c.translate(524, 801); c.rotate(0.12); c.fillStyle = '#fffdf5'; c.strokeStyle = '#d1cdbd'; c.lineWidth = 2; c.beginPath(); c.roundRect(-42, -27, 89, 54, 18); c.fill(); c.stroke(); this.text(settings.character === 'cow' ? CHARACTERS[1].shout : CHARACTERS[0].shout, 2, 12, 33); c.restore();
    c.restore();
  }
  terrain(world) {
    const c = this.ctx;
    for (const t of world.level.terrain) {
      c.save(); c.translate(t.x, t.y); c.rotate(t.angle); c.fillStyle = GAME.palette.soil; c.strokeStyle = '#8f9e7b'; c.lineWidth = 2;
      c.beginPath(); c.roundRect(-t.w / 2, -t.h / 2, t.w, t.h, 5); c.fill(); c.stroke();
      c.fillStyle = GAME.palette.grass; c.fillRect(-t.w / 2, -t.h / 2, t.w, Math.min(t.h, 9));
      c.strokeStyle = '#cec4aa'; c.lineWidth = 1;
      for (let x = -t.w / 2 + 12; x < t.w / 2 - 4; x += 26) { c.beginPath(); c.moveTo(x, -t.h / 2 + 18); c.lineTo(x - 7, Math.min(t.h / 2 - 2, -t.h / 2 + 29)); c.stroke(); }
      c.restore();
    }
    for (let i = 0; i < world.rocks.length; i++) {
      const b = world.rocks[i], r = world.level.rocks[i].r;
      c.save(); c.translate(b.position.x, b.position.y); c.rotate(b.angle); c.fillStyle = '#a4ada2'; c.strokeStyle = '#6b786e'; c.lineWidth = 3;
      c.beginPath(); c.arc(0, 0, r, 0, Math.PI * 2); c.fill(); c.stroke(); this.stroke([{ x: -r / 2, y: -r / 3 }, { x: 0, y: -r / 2 }, { x: r / 2, y: 0 }], '#c7cec0', 4); c.restore();
    }
  }
  // Affine triangle texture mapping, using only the existing image as a texture.
  triangle(img, src, dst) {
    const c = this.ctx, [s0, s1, s2] = src, [d0, d1, d2] = dst;
    const det = s0.x * (s1.y - s2.y) + s1.x * (s2.y - s0.y) + s2.x * (s0.y - s1.y);
    if (!det) return;
    const coeff = key => [
      (d0[key] * (s1.y - s2.y) + d1[key] * (s2.y - s0.y) + d2[key] * (s0.y - s1.y)) / det,
      (d0[key] * (s2.x - s1.x) + d1[key] * (s0.x - s2.x) + d2[key] * (s1.x - s0.x)) / det,
      (d0[key] * (s1.x * s2.y - s2.x * s1.y) + d1[key] * (s2.x * s0.y - s0.x * s2.y) + d2[key] * (s0.x * s1.y - s1.x * s0.y)) / det,
    ];
    const [a, cc, e] = coeff('x'), [b, d, f] = coeff('y');
    // Slightly overlap clip edges to avoid antialiased white seams between mesh triangles.
    const center = { x: (d0.x + d1.x + d2.x) / 3, y: (d0.y + d1.y + d2.y) / 3 };
    const clip = dst.map(p => { const dx = p.x - center.x, dy = p.y - center.y, len = Math.hypot(dx, dy); return { x: p.x + dx / len * 0.8, y: p.y + dy / len * 0.8 }; });
    c.save(); c.beginPath(); c.moveTo(clip[0].x, clip[0].y); c.lineTo(clip[1].x, clip[1].y); c.lineTo(clip[2].x, clip[2].y); c.closePath(); c.clip(); c.transform(a, b, cc, d, e, f); c.drawImage(img, 0, 0); c.restore();
  }
  dog(world, settings) {
    const c = this.ctx, b = world.dog, size = GAME.dog.drawSize;
    const active = ['running', 'paused'].includes(world.status);
    const breath = active && world.barkRemaining <= GAME.bark.warning ? 1 - world.barkRemaining / GAME.bark.warning : 0;
    const barkAge = (world.tick - world.lastBark) / GAME.hz;
    const recoil = barkAge < GAME.bark.flashSeconds ? (1 - barkAge / GAME.bark.flashSeconds) * GAME.bark.recoil * (world.lastBarkSealed ? GAME.bark.sealed.flashMultiplier : 1) : 0;
    c.save(); c.translate(b.position.x, b.position.y); c.rotate(b.angle);
    const character = CHARACTERS.find(c => c.id === settings.character) || CHARACTERS[0];
    const img = this.images[character.image];
    if (img && breath > 0 && !settings.reduced && !this.low) {
      const n = GAME.bark.mesh;
      const src = (x, y) => ({ x: x * img.width / n, y: y * img.height / n });
      const dst = (x, y) => {
        const u = x / n, v = y / n, bulge = Math.sin(v * Math.PI) * breath * GAME.bark.breathBulge;
        return { x: (u - 0.5) * size * (1 + bulge), y: (v - 0.5) * size * (1 - breath * 0.06) + Math.sin(u * Math.PI) * Math.sin(v * Math.PI) * breath * 4 };
      };
      for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
        this.triangle(img, [src(x, y), src(x + 1, y), src(x, y + 1)], [dst(x, y), dst(x + 1, y), dst(x, y + 1)]);
        this.triangle(img, [src(x + 1, y), src(x + 1, y + 1), src(x, y + 1)], [dst(x + 1, y), dst(x + 1, y + 1), dst(x, y + 1)]);
      }
    } else { c.scale(1 + breath * 0.1 - recoil * 0.35, 1 - breath * 0.05 + recoil); this.asset(character.image, 0, 0, size); }
    c.restore();
    if (breath > 0) {
      const count = settings.reduced ? 4 : 8;
      for (let i = 0; i < count; i++) {
        const angle = i / count * Math.PI * 2, r = 89 - breath * 15;
        this.stroke([{ x: b.position.x + Math.cos(angle) * r, y: b.position.y + Math.sin(angle) * r }, { x: b.position.x + Math.cos(angle) * (r + 12), y: b.position.y + Math.sin(angle) * (r + 12) }], '#c58956', 2.5);
      }
    }
    if (barkAge >= 0 && barkAge < GAME.bark.flashSeconds) {
      const p = barkAge / GAME.bark.flashSeconds;
      c.save(); c.globalAlpha = 1 - p; c.strokeStyle = '#d9a16b'; c.lineWidth = 4 * (1 - p) + 1;
      c.beginPath(); c.arc(b.position.x, b.position.y, settings.reduced ? 100 : 58 + (GAME.bark.radius - 58) * p, 0, Math.PI * 2); c.stroke();
      this.text(character.shout, b.position.x + 78, b.position.y - 52 - p * 24, 40); c.restore();
      if (world.lastBarkSealed) this.text('↗', b.position.x + 120, b.position.y - 85, 40, GAME.palette.orange);
    }
  }
  game(world, settings, time) {
    this.background(); this.terrain(world);
    for (const hive of world.level.hives) this.asset('hive', hive.x, hive.y, 98, -0.07);
    if (world.line) {
      const color = SKINS.find(s => s.id === settings.skin)?.color || GAME.palette.ink;
      const points = [worldPoint(world.segments[0].a, world.line), ...world.segments.map(s => worldPoint(s.b, world.line))];
      this.stroke(points, '#faf7ed', GAME.line.width + 4); this.stroke(points, color, GAME.line.width);
    } else this.stroke(world.path, SKINS.find(s => s.id === settings.skin)?.color || GAME.palette.ink, GAME.line.width);
    this.dog(world, settings);
    for (const bee of world.bees) this.asset('bee', bee.position.x, bee.position.y, GAME.bee.drawSize, settings.reduced ? 0 : Math.sin(world.tick * 0.23 + bee.id) * 0.06);
    if (world.status === 'ready' && world.level.id === 1 && settings.guide) {
      const c = this.ctx; c.save(); c.setLineDash([5, 7]); c.strokeStyle = '#cf975e'; c.lineWidth = 2;
      for (const x of [world.level.x - 94, world.level.x + 94]) { c.beginPath(); c.ellipse(x, world.level.floor - 11, 26, 15, 0, 0, Math.PI * 2); c.stroke(); }
      c.restore();
    }
    if (world.status === 'ended' && settings.skin === 'gold' && !settings.reduced) {
      const c = this.ctx; c.fillStyle = GAME.palette.gold;
      for (let i = 0; i < 20; i++) { const y = ((time / 16 + i * 89) % 1280); c.fillRect((i * 137 + 51) % 720, y, 5, 10); }
    }
  }
}
