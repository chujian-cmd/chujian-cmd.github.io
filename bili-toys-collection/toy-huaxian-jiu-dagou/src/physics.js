import { GAME } from './config/game.js';
import { distance, lengthOf, simplify, circleTouchesBox, segmentSamples, pointSegment, barkImpulse, enclosesPoint } from './geometry.js';

export class World {
  constructor(level, hooks = {}) {
    if (!globalThis.Matter) throw new Error('Matter.js unavailable');
    this.M = globalThis.Matter; this.level = level; this.hooks = hooks;
    this.tick = 0; this.status = 'ready'; this.bees = []; this.line = null; this.segments = []; this.path = [];
    this.lastBark = -10000; this.barkCount = 0; this.seed = level.seed;
    const { Engine, Bodies, Composite, Events } = this.M;
    this.engine = Engine.create({ positionIterations: GAME.physics.positionIterations, velocityIterations: GAME.physics.velocityIterations });
    this.engine.gravity.y = GAME.physics.gravity; this.engine.gravity.scale = GAME.physics.gravityScale;
    this.terrain = level.terrain.map(t => Bodies.rectangle(t.x, t.y, t.w, t.h, { isStatic: true, angle: t.angle, label: 'terrain', friction: GAME.physics.terrainFriction }));
    this.dog = Bodies.circle(level.dog.x, level.dog.y, GAME.dog.radius, { ...GAME.dog, label: 'dog' });
    this.rocks = level.rocks.map(r => Bodies.circle(r.x, r.y, r.r, { ...GAME.rock, label: 'rock' }));
    Composite.add(this.engine.world, [...this.terrain, this.dog, ...this.rocks]);
    Events.on(this.engine, 'collisionStart', event => {
      if (this.status !== 'running') return;
      for (const pair of event.pairs) {
        const a = pair.bodyA.parent, b = pair.bodyB.parent;
        if (a.label === 'dog' && b.label === 'bee' || b.label === 'dog' && a.label === 'bee') { this.finish('hit'); break; }
      }
    });
  }
  random() { this.seed = (Math.imul(this.seed, 1664525) + 1013904223) >>> 0; return this.seed / 4294967296; }
  get seconds() { return this.tick / GAME.hz; }
  get nextBarkTick() { return (GAME.bark.first + this.barkCount * GAME.bark.interval) * GAME.hz; }
  get barkRemaining() { return Math.max(0, (this.nextBarkTick - this.tick) / GAME.hz); }
  get sealed() { return !!this.line && enclosesPoint(this.segments, this.line, this.dog.position, GAME.line.width); }
  pointAllowed(p) {
    const r = GAME.line.width / 2, b = GAME.inputBounds;
    if (p.x < b.left || p.x > b.right || p.y < b.top || p.y > b.bottom) return false;
    if (distance(p, this.level.dog) < GAME.dog.radius + r) return false;
    if (this.level.hives.some(h => distance(p, h) < GAME.hive.protectedRadius + r)) return false;
    if (this.level.rocks.some(rock => distance(p, rock) < rock.r + r)) return false;
    return !this.level.terrain.some(t => circleTouchesBox(p, r, t));
  }
  segmentAllowed(a, b) { return segmentSamples(a, b, GAME.line.collisionSample, p => this.pointAllowed(p)); }
  appendPoint(p) {
    if (this.status !== 'ready') return { accepted: false };
    const previous = this.path.at(-1);
    if (!previous) { if (!this.pointAllowed(p)) return { accepted: false }; this.path.push(p); return { accepted: true }; }
    if (distance(previous, p) < GAME.line.spacing) return { accepted: true };
    const remaining = window.__HX_INK_INF ? Infinity : this.level.ink - lengthOf(this.path), d = distance(previous, p);
    const target = d > remaining ? { x: previous.x + (p.x - previous.x) * remaining / d, y: previous.y + (p.y - previous.y) * remaining / d } : p;
    if (!this.segmentAllowed(previous, target)) return { accepted: false };
    // Reject retracing/crossing old segments; closing the initial endpoint remains legal.
    const tail = this.path.length - 1;
    const closing = distance(target, this.path[0]) < GAME.line.spacing * 2;
    for (let i = 0; i < tail - 2; i++) {
      if (!segmentSamples(previous, target, GAME.line.collisionSample, q => closing && distance(q, this.path[0]) < GAME.line.width || pointSegment(q, this.path[i], this.path[i + 1]) >= GAME.line.width * GAME.line.retraceClearanceFactor)) return { accepted: false };
    }
    this.path.push(target);
    return { accepted: true, full: d >= remaining || this.path.length >= GAME.line.maxPoints };
  }
  cancelLine() { if (this.status === 'ready') this.path = []; }
  start(points = this.path) {
    if (this.status !== 'ready' || lengthOf(points) < GAME.line.minLength || lengthOf(points) > this.level.ink + 0.1 && !window.__HX_INK_INF) return false;
    if (!points.length || !this.pointAllowed(points[0]) || points.slice(1).some((p, i) => !this.segmentAllowed(points[i], p))) return false;
    let path = simplify(points, GAME.line.simplify);
    if (path.slice(1).some((p, i) => !this.segmentAllowed(path[i], p))) path = points;
    const { Bodies, Body, Composite } = this.M, parts = [], r = GAME.line.width / 2;
    for (let i = 1; i < path.length; i++) {
      const a = path[i - 1], b = path[i], len = distance(a, b);
      if (len < 0.1) continue;
      parts.push(Bodies.rectangle((a.x + b.x) / 2, (a.y + b.y) / 2, len, GAME.line.width, { angle: Math.atan2(b.y - a.y, b.x - a.x) }));
    }
    const joints = distance(path[0], path.at(-1)) < 0.1 ? path.slice(0, -1) : path;
    for (const p of joints) parts.push(Bodies.circle(p.x, p.y, r, { sides: 10 }));
    this.line = Body.create({ parts, label: 'line', density: GAME.line.density, friction: GAME.line.friction, frictionStatic: GAME.line.frictionStatic, restitution: GAME.line.restitution, frictionAir: GAME.line.frictionAir });
    Body.setDensity(this.line, GAME.line.density);
    const center = this.line.position;
    this.segments = path.slice(1).map((b, i) => ({ a: { x: path[i].x - center.x, y: path[i].y - center.y }, b: { x: b.x - center.x, y: b.y - center.y } }));
    this.path = path; Composite.add(this.engine.world, this.line); this.status = 'running'; return true;
  }
  spawn() {
    const index = this.bees.length, h = this.level.hives[index % this.level.hives.length];
    const angle = this.random() * Math.PI * 2;
    const bee = this.M.Bodies.circle(h.x + Math.cos(angle) * GAME.hive.spawnRadius, h.y + Math.sin(angle) * GAME.hive.spawnRadius, GAME.bee.radius, {
      label: 'bee', density: GAME.bee.density, frictionAir: GAME.bee.frictionAir, friction: GAME.bee.friction, restitution: GAME.bee.restitution,
      collisionFilter: { group: -1 },
    });
    this.M.Body.setInertia(bee, Infinity);
    bee.plugin.turn = index % 2 ? -1 : 1;
    this.bees.push(bee); this.M.Composite.add(this.engine.world, bee);
  }
  steerBees() {
    const { Body, Query } = this.M, cfg = GAME.bee;
    const factor = Math.min(cfg.maxMultiplier, 1 + Math.max(0, Math.floor((this.seconds - cfg.accelerationAfter) / cfg.accelerationEvery) + 1) * cfg.accelerationGain);
    const speed = this.level.speed * factor / GAME.hz;
    const obstacles = [...this.terrain, ...this.rocks, ...(this.line ? [this.line] : [])];
    for (const bee of this.bees) {
      // Exactly cancel Matter gravity for bees, without changing other bodies.
      bee.force.y -= bee.mass * this.engine.gravity.y * this.engine.gravity.scale;
      const dx = this.dog.position.x - bee.position.x, dy = this.dog.position.y - bee.position.y, len = Math.hypot(dx, dy) || 1;
      let ux = dx / len, uy = dy / len;
      const end = { x: bee.position.x + ux * cfg.lookAhead, y: bee.position.y + uy * cfg.lookAhead };
      if (Query.ray(obstacles, bee.position, end, cfg.radius).length) {
        const turn = bee.plugin.turn;
        const nx = ux * cfg.tangentForward - uy * turn * cfg.tangentSide, ny = uy * cfg.tangentForward + ux * turn * cfg.tangentSide;
        ux = nx; uy = ny;
      }
      Body.setVelocity(bee, { x: bee.velocity.x + (ux * speed - bee.velocity.x) * cfg.steering, y: bee.velocity.y + (uy * speed - bee.velocity.y) * cfg.steering });
    }
  }
  bark() {
    this.lastBark = this.tick; this.barkCount++;
    if (this.line) {
      const impulse = barkImpulse(this.segments, this.line, this.dog.position, GAME.bark), { Body } = this.M;
      this.lastBarkSealed = this.sealed;
      if (this.lastBarkSealed) {
        // A sealed enclosure traps pressure: fixed upper-right kick, never a random shove.
        // Use unsigned integrated pressure so forces on opposite walls cannot cancel the kick.
        const cfg = GAME.bark.sealed, kickX = impulse.pressure * cfg.rightwardPressure, kickY = -impulse.pressure * cfg.upwardPressure;
        impulse.x = impulse.x * cfg.radialMultiplier + kickX;
        impulse.y = impulse.y * cfg.radialMultiplier + kickY;
        impulse.torque = impulse.torque * cfg.radialMultiplier + kickX * cfg.rollLever;
      }
      Body.setVelocity(this.line, { x: this.line.velocity.x + impulse.x / this.line.mass, y: this.line.velocity.y + impulse.y / this.line.mass });
      Body.setAngularVelocity(this.line, this.line.angularVelocity + impulse.torque / this.line.inertia);
      this.lastImpulse = impulse;
    }
    this.hooks.bark?.(this);
  }
  struggle() {
    const cfg = GAME.bark.sealed, { Body } = this.M;
    this.lastStruggle = this.tick;
    // The dog jumps against the enclosure; the line also flexes upwards in a fixed rhythm.
    Body.setVelocity(this.dog, { x: this.dog.velocity.x + cfg.dogSideKick, y: this.dog.velocity.y - cfg.dogJump });
    Body.setVelocity(this.line, { x: this.line.velocity.x + cfg.lineSideKick, y: this.line.velocity.y - cfg.lineHop });
    Body.setAngularVelocity(this.line, this.line.angularVelocity + cfg.lineTwist);
  }
  updateStruggle() {
    if (!this.line) return;
    const cfg = GAME.bark.sealed, sealed = this.sealed;
    const remaining = this.nextBarkTick - this.tick, age = this.tick - this.lastBark;
    const pulse = cfg.struggleBefore.some(s => remaining === Math.round(s * GAME.hz)) || age === Math.round(cfg.reboundAfter * GAME.hz);
    const bouncy = sealed && (remaining <= GAME.bark.warning * GAME.hz || age <= cfg.bounceSeconds * GAME.hz);
    // Matter collision pairs use child parts, so update their contact response as well.
    if (bouncy !== this.bouncy) {
      this.bouncy = bouncy;
      for (const part of this.line.parts) {
        if (!part.plugin.normalContact) part.plugin.normalContact = { restitution: part.restitution, friction: part.friction, frictionStatic: part.frictionStatic };
        Object.assign(part, bouncy ? { restitution: cfg.restitution, friction: cfg.friction, frictionStatic: cfg.frictionStatic } : part.plugin.normalContact);
      }
      this.dog.restitution = bouncy ? cfg.restitution : GAME.dog.restitution;
    }
    if (sealed && pulse) this.struggle();
  }
  step() {
    if (this.status !== 'running') return;
    this.tick++;
    this.updateStruggle();
    if (this.tick === this.nextBarkTick) this.bark();
    if (this.tick >= GAME.bee.firstSpawn && (this.tick - GAME.bee.firstSpawn) % GAME.bee.spawnEvery === 0 && this.bees.length < this.level.count) this.spawn();
    this.steerBees();
    this.M.Engine.update(this.engine, 1000 / GAME.hz);
    if (this.status !== 'running') return;
    if (this.dog.position.y > GAME.failure.bottomY || this.dog.position.x < -GAME.dog.radius || this.dog.position.x > GAME.width + GAME.dog.radius) this.finish('fall');
    else if (this.tick >= GAME.maxSeconds * GAME.hz) this.finish('cap');
    else if (GAME.stars.some(s => s * GAME.hz === this.tick)) this.hooks.star?.(this);
  }
  pause() { if (this.status === 'running') this.status = 'paused'; }
  resume() { if (this.status === 'paused') this.status = 'running'; }
  finish(reason) { if (this.status !== 'running') return; this.status = 'ended'; this.reason = reason; this.hooks.finish?.(this); }
  dispose() { this.M.Events.off(this.engine); this.M.Composite.clear(this.engine.world, false); this.M.Engine.clear(this.engine); }
}
