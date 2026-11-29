import { GAME, AUDIO, CHARACTERS, SKINS, hasUnlock } from './config/game.js';
export const starsForTicks = ticks => GAME.stars.filter(s => ticks >= s * GAME.hz).length;
export const secondsForTicks = ticks => (Math.floor(ticks * 100 / GAME.hz) / 100).toFixed(2);
export function totals(best) {
  const stars = best.reduce((s, t) => s + starsForTicks(t), 0);
  const centiseconds = best.reduce((s, t) => s + Math.floor(t * 100 / GAME.hz), 0);
  return { stars, centiseconds, score: stars * GAME.rankBase + centiseconds };
}
export function decodeScore(score) {
  if (!Number.isInteger(score) || score < 0 || score > 30 * GAME.rankBase + 60000) return null;
  const stars = Math.floor(score / GAME.rankBase), centiseconds = score % GAME.rankBase;
  return { stars, centiseconds, seconds: (centiseconds / 100).toFixed(2) };
}
export const blankSave = () => ({ version: GAME.version, best: Array(10).fill(0), rewards: [], settings: { reduced: false, sound: true, music: true, audioVersion: AUDIO.settingsVersion, guide: true, skin: 'ink', character: 'dog' } });
export function cleanSave(value) {
  const out = blankSave();
  if (!value || value.version !== GAME.version) return out;
  out.best = out.best.map((_, i) => Number.isInteger(value.best?.[i]) ? Math.max(0, Math.min(GAME.hz * GAME.maxSeconds, value.best[i])) : 0);
  out.rewards = [...new Set((Array.isArray(value.rewards) ? value.rewards : []).filter(r => ['follow', 'coin'].includes(r)))];
  for (const key of ['reduced', 'guide', 'music']) if (typeof value.settings?.[key] === 'boolean') out.settings[key] = value.settings[key];
  if (value.settings?.audioVersion === AUDIO.settingsVersion && typeof value.settings.sound === 'boolean') out.settings.sound = value.settings.sound;
  const skin = value.settings?.skin;
  if (SKINS.some(s => s.id === skin && hasUnlock(out, s.unlock))) out.settings.skin = skin;
  const character = value.settings?.character;
  if (CHARACTERS.some(c => c.id === character && hasUnlock(out, c.unlock))) out.settings.character = character;
  return out;
}
export function mergeSave(local, cloud) {
  const a = cleanSave(local), b = cleanSave(cloud);
  return { ...a, best: a.best.map((n, i) => Math.max(n, b.best[i])), rewards: [...new Set([...a.rewards, ...b.rewards])] };
}
