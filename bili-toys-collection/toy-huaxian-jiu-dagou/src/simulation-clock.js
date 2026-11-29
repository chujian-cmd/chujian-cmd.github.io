import { GAME } from './config/game.js';

// Speed changes the number of fixed steps, never Matter's timestep or the score clock.
export function advanceSimulation(world, elapsedMs, speed, remainder = 0) {
  if (!world || world.status !== 'running') return 0;
  const rate = GAME.playback.speeds.includes(speed) ? speed : GAME.playback.defaultSpeed;
  const stepMs = 1000 / GAME.hz;
  const elapsed = Number.isFinite(elapsedMs) ? Math.max(0, elapsedMs) : 0;
  let accumulator = Math.min(Math.max(0, remainder) + elapsed * rate, GAME.maxCatchup * rate * stepMs);
  while (accumulator + 1e-7 >= stepMs && world.status === 'running') {
    world.step(); accumulator -= stepMs;
  }
  return world.status === 'running' ? Math.max(0, accumulator) : 0;
}
