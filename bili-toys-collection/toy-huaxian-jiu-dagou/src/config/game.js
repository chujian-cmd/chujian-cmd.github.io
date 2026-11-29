import { BUILD } from './build.js';
export const GAME = {
  version: 1, width: 720, height: 1280, hz: 60, maxCatchup: 5, maxSeconds: 60,
  playback: { speeds: [1, 2, 4], defaultSpeed: 1 },
  stars: [5, 10, 15], rankBase: 60001, board: 1, rankLimit: 50,
  physics: { gravity: 1, gravityScale: 0.001, positionIterations: 10, velocityIterations: 8, terrainFriction: 0.95 },
  dog: { radius: 38, drawSize: 112, density: 0.002, friction: 0.8, restitution: 0.04, frictionAir: 0.015 },
  rock: { density: 0.004, friction: 0.65, restitution: 0.05 },
  hive: { protectedRadius: 47, spawnRadius: 26 },
  line: { width: 16, spacing: 8, simplify: 2, minLength: 65, density: 0.006, friction: 0.95, frictionStatic: 1, frictionAir: 0.008, restitution: 0.02, maxPoints: 380, collisionSample: 4, retraceClearanceFactor: 0.7 },
  bee: { radius: 14, drawSize: 49, density: 0.0007, frictionAir: 0.015, friction: 0, restitution: 0.25, spawnEvery: 24, firstSpawn: 18, steering: 0.17, lookAhead: 45, tangentForward: 0.35, tangentSide: 0.94, accelerationAfter: 15, accelerationEvery: 10, accelerationGain: 0.1, maxMultiplier: 1.5 },
  bark: { first: 4, interval: 5, warning: 0.8, urgent: 0.3, radius: 240, impulsePerUnit: 1.8, sampleStep: 8, flashSeconds: 0.48, breathBulge: 0.14, recoil: 0.18, mesh: 8,
    sealed: { radialMultiplier: 3.6, rightwardPressure: 0.22, upwardPressure: 0.28, rollLever: 60, flashMultiplier: 1.5,
      struggleBefore: [0.7, 0.3], reboundAfter: 0.15, bounceSeconds: 1.1,
      dogJump: 7, dogSideKick: 2.2, lineHop: 1.5, lineSideKick: 0.8, lineTwist: 0.012,
      restitution: 0.62, friction: 0.2, frictionStatic: 0.3 } },
  failure: { bottomY: 1280 },
  inputBounds: { left: 22, right: 698, top: 260, bottom: 1100 },
  render: { dprLimit: 2, lowFrameMs: 28, lowFrameCount: 90, hudEvery: 6 },
  palette: { ink: '#293c35', paper: '#faf7ed', green: '#43624b', grass: '#b6c596', soil: '#e9dec6', orange: '#eb914f', pink: '#d77898', gold: '#c39530' },
  storage: { prefix: BUILD.allUnlocked ? 'barking_dog_debug_v1_' : 'barking_dog_v1_', cloudKey: 'barking_dog_progress_v1', retryMs: 30000 },
};
export const ASSETS = {
  bgm: './assets/bgm.mp3',
  dog: './assets/dog.png', cow: './assets/cow.png', bee: './assets/hakimi.png', hive: './assets/hive.png',
  audio: { dogBark: './assets/dog-bark.wav', cowBark: './assets/cow-call.wav', star: null, finish: null, draw: null },
};
export const AUDIO = { volume: 0.8, musicVolume: 0.35, followSpeed: true, settingsVersion: 1 };
export const CHARACTERS = [
  { id: 'dog', name: '大狗叫', image: 'dog', voice: 'dogBark', shout: '汪！', unlock: null },
  { id: 'cow', name: '牛来', image: 'cow', voice: 'cowBark', shout: '妈！', unlock: 'follow' },
];
export const hasUnlock = (save, reward) => !reward || BUILD.allUnlocked || save.rewards.includes(reward);
export const PLATFORM = {
  sdkUrl: '../../toy-sdk.js', timeoutMs: 6500,
  authorUid: '396798266', videoBvid: 'BV164Yx6xEXx', videoAid: 117240326263056, rewardRefreshMs: 8000, coinFields: ['coin', 'coins', 'coined', 'coinCount', 'coin_count', 'coinNum', 'coin_num'],
  tasks: [
    { id: 'follow', label: '关注，解锁牛来', description: '永久解锁牛来皮肤与喊妈妈音效。', action: '前往关注' },
    { id: 'coin', label: '投币，解锁全部画笔', description: '永久解锁所有彩色画笔。', action: '前往投币' },
  ],
};
export const SKINS = [
  { id: 'ink', name: '原味墨黑', color: GAME.palette.ink, unlock: null },
  { id: 'pink', name: '莓莓粉', color: GAME.palette.pink, unlock: 'coin' },
  { id: 'gold', name: '闪闪金', color: GAME.palette.gold, unlock: 'coin' },
];
export function validateConfig(levels) {
  if (levels.length !== 10) throw new Error('关卡配置必须为10关');
  if (GAME.maxSeconds * 100 * levels.length >= GAME.rankBase) throw new Error('时间超出排行榜编码范围');
  levels.forEach((l, i) => {
    if (l.id !== i + 1 || !l.terrain.length || !l.hives.length || l.ink < GAME.line.minLength || !l.reference.length) throw new Error(`关卡 ${i + 1} 配置无效`);
  });
}
