import { GAME, PLATFORM, SKINS, ASSETS, CHARACTERS, hasUnlock, validateConfig } from './config/game.js';
import { LEVELS } from './config/levels.js';
import { C } from './config/copy.js';
import { World } from './physics.js';
import { Renderer } from './render.js';
import { DrawingInput } from './input.js';
import { Store } from './store.js';
import { ToyAdapter } from './platform/toy.js';
import { totals, starsForTicks, secondsForTicks, decodeScore, cleanSave } from './records.js';
import { lengthOf } from './geometry.js';
import { BUILD } from './config/build.js';
import { DebugAdapter } from './platform/debug.js';
import { VoicePlayer, MusicPlayer } from './audio.js';
import { advanceSimulation } from './simulation-clock.js';

validateConfig(LEVELS);
const $ = selector => document.querySelector(selector), ui = $('#ui'), canvas = $('#game'), stage = $('#stage');
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const icons = {
  arrow: '<path d="M5 12h14m-6-6 6 6-6 6"/>', back: '<path d="m14 5-7 7 7 7"/>',
  pen: '<path d="m4 20 4-1L20 7l-3-3L5 16l-1 4Z M14 7l3 3"/>',
  cup: '<path d="M8 4h8v5c0 5-8 5-8 0V4Zm0 2H4v2c0 3 2 4 5 4m7-6h4v2c0 3-2 4-5 4m-3 1v6m-5 1h10"/>',
  grid: '<rect x="4" y="4" width="6" height="6" rx="1"/><rect x="14" y="4" width="6" height="6" rx="1"/><rect x="4" y="14" width="6" height="6" rx="1"/><rect x="14" y="14" width="6" height="6" rx="1"/>',
  tune: '<path d="M4 7h16M4 17h16M8 4v6m8 4v6"/>', pause: '<path d="M8 5v14M16 5v14"/>',
  heart: '<path d="M12 20S3 14 3 8a5 5 0 0 1 9-3 5 5 0 0 1 9 3c0 6-9 12-9 12Z"/>',
};
const icon = name => `<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">${icons[name] || icons.pen}</svg>`;
const stars = (n, extra = '') => `<span class="stars ${extra}" aria-label="${n}/3">${[1, 2, 3].map(i => `<span class="${i <= n ? 'lit' : ''}">★</span>`).join('')}</span>`;
const button = (action, label, cls = '', symbol = '') => `<button type="button" data-action="${action}" aria-label="${esc(label)}" class="${cls}">${symbol ? icon(symbol) : ''}<span>${esc(label)}</span></button>`;
const renderer = new Renderer(canvas);
let world = null, page = 'home', modal = null, selected = 0, result = null, rankRequest = 0, taskStates = {}, booted = false, runUser = 'guest';
let lastTime = 0, accumulator = 0, toastUntil = 0, lastInvalid = 0;
let playbackSpeed = GAME.playback.defaultSpeed;
const localhost = ['localhost', '127.0.0.1', '[::1]'].includes(location.hostname);
const params = new URLSearchParams(location.search), dev = false;
let adapter = BUILD.allUnlocked ? new DebugAdapter() : new ToyAdapter();

const store = new Store(adapter, () => { if (booted) { syncMusic(); updateStatus(); if (page === 'home' || page === 'levels' || page === 'shop') renderUI(); } });
const voice = new VoicePlayer(), music = new MusicPlayer();
function syncMusic() { music.sync(store.value.settings.music, document.hidden || modal === 'pause'); }
for (const type of ['pointerdown', 'keydown']) document.addEventListener(type, () => { voice.unlock(); music.unlock(); syncMusic(); }, { capture: true });
function sound(name) {
  if (!store.value.settings.sound) return;
  if (name === 'bark') voice.bark(store.value.settings.character, playbackSpeed);
  else voice.play(name, playbackSpeed);
}
function toast(message) { $('#toast').textContent = message; $('#toast').classList.add('visible'); toastUntil = performance.now() + 2600; }
function clearToast() { $('#toast').classList.remove('visible'); toastUntil = 0; }
function statusCopy() { if (BUILD.allUnlocked) return C.debugUnlocked; return store.memoryOnly ? C.memory : C[store.mode] || C.local; }
function updateStatus() { document.querySelectorAll('[data-status]').forEach(el => { el.textContent = adapter.kind === 'mock' ? C.demo : statusCopy(); }); }
function navHeader(title, sub = '') { return `<header class="page-head">${button('home', C.back, 'icon-button', 'back')}<div><h1>${esc(title)}</h1>${sub ? `<p>${esc(sub)}</p>` : ''}</div></header>`; }
function homeUI() {
  const t = totals(store.value.best);
  return `<section class="home-screen">
    <header class="brand-row"><span class="brand"><i>${C.brandMark}</i> ${C.brand}</span>${button('settings', C.settings, 'icon-button', 'tune')}</header>
    <div class="home-heading"><span class="eyebrow"><b></b>${C.eyebrow}</span><h1>${C.logoTop}<br><em>${C.logoBottom}</em><span class="scribble">!</span></h1><p>${C.tagline}</p></div>
    <div class="home-stats"><div><span>${C.totalStars}</span><strong>${t.stars}<small> / 30 <i>★</i></small></strong></div><span class="stat-separator"></span><div><span>${C.totalTime}</span><strong>${(t.centiseconds / 100).toFixed(2)}<small> ${C.seconds}</small></strong></div></div>
    <div class="hero-note"><span>↖</span>${C.coverNote}</div>
    <div class="home-bottom"><span class="mini-note">${C.fallRule}</span>${button('play', C.start, 'primary big', 'pen')}<div class="home-links">${button('levels', C.levels, '', 'grid')}${button('rank', C.rank, '', 'cup')}${button('shop', C.rewards, '', 'heart')}</div><p class="save-note" data-status>${statusCopy()}</p></div>
  </section>`;
}
function levelsUI() {
  const t = totals(store.value.best);
  return `<section class="page-screen">${navHeader(C.levels, C.unlocked)}<div class="collection"><span>${C.totalStars}</span><strong>★ ${t.stars}<small> / 30</small></strong><span>${(t.centiseconds / 100).toFixed(2)} ${C.seconds}</span></div><div class="level-grid">${LEVELS.map((l, i) => `<button class="level-card" data-level="${i}"><span class="level-index">${String(l.id).padStart(2, '0')}<i>${i < 4 ? '⌒' : i < 7 ? '⌁' : '⋈'}</i></span><strong>${l.name}</strong><small>${l.subtitle}</small><footer>${stars(starsForTicks(store.value.best[i]))}<span>${secondsForTicks(store.value.best[i])}s</span></footer></button>`).join('')}</div><p class="page-foot">${C.rankSub}</p></section>`;
}
function gameUI() {
  const l = LEVELS[selected];
  return `<section class="game-screen"><header class="game-head">${button('levels', C.back, 'icon-button', 'back')}<div><span class="eyebrow">${String(l.id).padStart(2, '0')} / 10</span><h1>${l.name}</h1></div><div class="playback-controls"><button type="button" id="speed-button" class="speed-button" data-action="speed" title="${C.speedHint}" aria-label="${C.speed} ${playbackSpeed}×"><small>${C.speed}</small><strong>${playbackSpeed}×</strong></button>${button('pause', C.pause, 'icon-button', 'pause')}</div></header>
    <div class="hud-card"><div class="timer"><span>${C.survive}</span><strong id="timer">0.00<small>s</small></strong></div><div class="star-area"><div id="live-stars">${stars(0)}</div><div class="star-track"><i id="star-progress"></i><b style="left:33.33%"></b><b style="left:66.66%"></b></div><small id="star-next">5 / 10 / 15 ${C.seconds}</small></div></div>
    <div id="bark-status" class="bark-status"><i></i><span>${C.ready}</span></div>
    <div class="game-bottom"><div class="ink-row"><span>${icon('pen')}${C.ink}</span><strong id="ink-value">100%</strong></div><div class="ink-track"><i id="ink-progress"></i></div><h2 id="draw-title">${C.instruction}</h2><p id="draw-sub">${C.sealedRule}</p><div class="game-foot">${button('retry', C.retry, 'text-button')}<span class="fall-rule">${C.fallRule}</span>${dev ? button('reference', C.reference, 'text-button') : ''}</div></div></section>`;
}
function settingsUI() {
  return `<section class="page-screen">${navHeader(C.settingsTitle)}<div class="settings-intro">${icon('tune')}</div><div class="settings-list">${[['reduced', C.reduce, C.reduceCopy], ['sound', C.sound, C.soundCopy], ['music', C.music, C.musicCopy], ['guide', C.guide, C.guideCopy]].map(([key, name, desc]) => `<label class="setting-row"><div><strong>${name}</strong><p>${desc}</p></div><input type="checkbox" data-setting="${key}" ${store.value.settings[key] ? 'checked' : ''}><span class="toggle"></span></label>`).join('')}</div><p class="page-foot" data-status>${statusCopy()}</p></section>`;
}
function shopUI() {
  return `<section class="page-screen">${navHeader(C.shopTitle, C.shopSub)}<h2 class="shop-section-title">${C.characterHeading}</h2><div class="character-list">${CHARACTERS.map(c => { const unlocked = hasUnlock(store.value, c.unlock); return `<article class="character-card"><img src="${ASSETS[c.image]}" alt="${c.name}"><div><h2>${c.name}</h2><button data-character="${c.id}" ${!unlocked ? 'disabled' : ''} class="${c.id === store.value.settings.character ? 'selected' : ''}">${c.id === store.value.settings.character ? C.equipped : unlocked ? C.equip : C.locked}</button></div></article>`; }).join('')}</div><h2 class="shop-section-title">${C.penHeading}</h2><div class="skin-list">${SKINS.map(s => { const unlocked = hasUnlock(store.value, s.unlock); return `<article class="skin-card"><div class="pen-sample" style="--pen:${s.color}">${icon('pen')}<span></span></div><h2>${s.name}</h2><button data-skin="${s.id}" ${!unlocked ? 'disabled' : ''} class="${s.id === store.value.settings.skin ? 'selected' : ''}">${s.id === store.value.settings.skin ? C.equipped : unlocked ? C.equip : C.locked}</button></article>`; }).join('')}</div><div class="task-list">${PLATFORM.tasks.map(t => { const owned = hasUnlock(store.value, t.id), state = taskStates[t.id]; const label = owned ? C.taskDone : !adapter.configured(t.id) ? C.taskUnavailable : state === 'unmet' ? C.taskUnmet : state === 'unsupported' ? C.taskUnsupported : state === 'error' ? C.taskUnknown : C.loading; return `<article class="task-card"><span class="task-mark">${icon(t.id === 'follow' ? 'heart' : 'cup')}</span><div><h2>${t.label}</h2><p>${t.description}</p><small>${label}</small>${!owned && adapter.configured(t.id) ? `<div class="task-actions">${button(`task-${t.id}`, t.action, 'small-button')}${button(`verify-${t.id}`, C.verify, 'text-button')}</div>` : ''}</div></article>`; }).join('')}</div><p class="page-foot">${C.shopSub}</p></section>`;
}
function rankUI() {
  const t = totals(store.value.best);
  return `<section class="page-screen rank-screen">${navHeader(C.rankTitle, C.rankSub)}<div class="rank-summary"><span>${C.myRank}</span><strong>${t.stars}<small> ★</small><i> / </i>${(t.centiseconds / 100).toFixed(2)}<small>s</small></strong><p id="my-rank">${C.loading}</p></div><div class="rank-table"><div class="rank-row rank-label">${C.rankColumns.map(s => `<span>${s}</span>`).join('')}</div><div id="rank-list"><p class="empty">${C.loading}</p></div></div>${button('refresh-rank', C.refresh, 'secondary rank-refresh')}<p class="page-foot">TOP 50 · ${C.totalStars} / 30</p></section>`;
}
function modalUI() {
  if (!modal) return '';
  if (modal === 'pause') return `<div class="overlay"><section class="modal" role="dialog" aria-modal="true" aria-label="${C.paused}"><span class="modal-kicker">${C.pauseKicker}</span><h2>${C.paused}</h2><p>${C.pauseCopy}</p>${button('resume', C.resume, 'primary', 'arrow')}${button('retry', C.retry, 'secondary')}${button('home', C.home, 'text-button')}</section></div>`;
  const n = starsForTicks(result.tick);
  return `<div class="overlay"><section class="modal result-modal" role="dialog" aria-modal="true" aria-label="${C.result}"><span class="modal-kicker">${result.reason === 'cap' ? C.resultKickerSuccess : C.failedKicker}</span><h2>${result.reason === 'cap' ? C.success : C.fail}</h2><p>${C[result.reason]}</p>${stars(n, 'result-stars')}<div class="result-time"><span>${C.result}</span><strong>${secondsForTicks(result.tick)}<small>s</small></strong>${result.isRecord ? `<b>${C.record}</b>` : ''}</div><div class="result-best"><span>${C.best}</span><strong>${secondsForTicks(result.best)}s</strong></div><p class="kept">${C.starsKept}</p>${button('retry', C.retry, 'primary', 'pen')}${button(selected < 9 ? 'next' : 'levels', selected < 9 ? C.next : C.selectLevel, 'secondary', 'arrow')}<p class="save-note" data-status>${statusCopy()}</p></section></div>`;
}
function renderUI() {
  syncMusic();
  const views = { home: homeUI, levels: levelsUI, game: gameUI, settings: settingsUI, shop: shopUI, rank: rankUI };
  ui.innerHTML = views[page]() + modalUI(); ui.className = page === 'game' ? 'playing' : '';
  updateStatus(); if (page === 'game') updateHUD();
  if (modal) requestAnimationFrame(() => ui.querySelector('.modal button')?.focus({ preventScroll: true }));
}
function navigate(target) {
  voice.stop(); input.cancel(); clearToast(); rankRequest++; modal = null;
  if (world) { world.dispose(); world = null; }
  page = target; renderUI(); if (target === 'rank') void loadRank(); if (target === 'shop') void verifyTasks();
}
function select(index) {
  if (!globalThis.Matter) { toast(C.noPhysics); return; }
  input.cancel(); clearToast(); rankRequest++; if (world) world.dispose();
  voice.stop(); voice.resume(); selected = index; page = 'game'; modal = null; result = null; runUser = store.user; accumulator = 0;
  world = new World(LEVELS[index], { bark: () => sound('bark'), star: () => sound('star'), finish: w => finish(w) });
  renderUI();
}
function finish(w) {
  voice.stop(); clearToast();
  const previous = store.value.best[selected];
  // An account switch during play must not attribute the old user's run to the new user.
  if (runUser === store.user) store.update(s => { s.best[selected] = Math.max(s.best[selected], w.tick); });
  else {
    try { const key = GAME.storage.prefix + runUser, saved = cleanSave(JSON.parse(localStorage.getItem(key))); saved.best[selected] = Math.max(saved.best[selected], w.tick); localStorage.setItem(key, JSON.stringify(saved)); } catch { /* Keep visible result even if storage is unavailable. */ }
  }
  result = { tick: w.tick, reason: w.reason, isRecord: w.tick > previous, best: Math.max(previous, w.tick) };
  modal = 'result'; sound('finish'); renderUI();
}
function pause() {
  if (world?.status === 'ready') { input.cancel(); world.status = 'ready-paused'; }
  else if (world?.status === 'running') world.pause(); else return;
  voice.pause(); modal = 'pause'; accumulator = 0; renderUI();
}
function updateHUD() {
  if (!world || page !== 'game') return;
  const speedButton = $('#speed-button');
  if (speedButton) { speedButton.querySelector('strong').textContent = `${playbackSpeed}×`; speedButton.setAttribute('aria-label', `${C.speed} ${playbackSpeed}×`); speedButton.classList.toggle('fast', playbackSpeed > 1); }
  const time = $('#timer'); if (!time) return;
  time.innerHTML = `${secondsForTicks(world.tick)}<small>s</small>`;
  $('#live-stars').innerHTML = stars(starsForTicks(world.tick));
  $('#star-progress').style.width = `${Math.min(100, world.seconds / GAME.stars.at(-1) * 100)}%`;
  const next = GAME.stars.find(s => s > world.seconds);
  $('#star-next').textContent = next ? `${C.nextStar} · ${Math.max(0, next - world.seconds).toFixed(1)}s` : C.fullStars;
  const remaining = window.__HX_INK_INF ? 1 : Math.max(0, 1 - lengthOf(world.path) / world.level.ink);
  $('#ink-value').textContent = `${Math.round(remaining * 100)}%`; $('#ink-progress').style.width = `${remaining * 100}%`;
  const bark = $('#bark-status'), running = ['running', 'paused', 'ended'].includes(world.status), warning = running && world.barkRemaining <= GAME.bark.warning;
  bark.classList.toggle('warning', warning);
  const sealed = world.sealed;
  const readyTip = world.level.id === 1 && store.value.settings.guide ? C.firstGuide : world.level.tip;
  bark.innerHTML = `<i></i><span>${!running ? esc(readyTip) : warning ? world.barkRemaining <= GAME.bark.urgent ? sealed ? C.sealedUrgent : C.urgent : sealed ? C.sealedBreathe : C.breathe : `${C.barkIn} · ${world.barkRemaining.toFixed(1)}s${sealed ? ' ↗' : ''}`}</span>`;
  $('#draw-title').textContent = running ? world.seconds >= GAME.stars.at(-1) ? C.fullStars : C.instructionSmall : C.instruction;
}
const input = new DrawingInput(canvas, () => page === 'game' && !modal ? world : null, type => {
  if (type !== 'draw' && (type !== 'invalid' || performance.now() - lastInvalid > 1800)) { toast(C[type]); if (type === 'invalid') lastInvalid = performance.now(); }
  updateHUD();
}, () => { clearToast(); runUser = store.user; accumulator = 0; sound('draw'); updateHUD(); });

async function loadRank() {
  const request = ++rankRequest;
  try { await adapter.init(); } catch {}
  const results = await Promise.allSettled([adapter.rankList(), adapter.myRank()]);
  if (page !== 'rank' || request !== rankRequest) return;
  const [list, mine] = results;
  if (list.status === 'fulfilled' && Array.isArray(list.value)) {
    const entries = list.value.slice(0, GAME.rankLimit).map(e => ({ ...e, decoded: decodeScore(e.score) })).filter(e => e.decoded);
    $('#rank-list').innerHTML = entries.length ? entries.map(e => `<div class="rank-row"><strong>${esc(e.rank)}</strong><span>${esc(e.nickname || C.user)}</span><b>${e.decoded.stars} ★</b><span>${e.decoded.seconds}s</span></div>`).join('') : `<p class="empty">${C.rankEmpty}</p>`;
  } else $('#rank-list').innerHTML = `<div class="empty">${icon('cup')}<p>${C.rankOffline}</p></div>`;
  $('#my-rank').textContent = mine.status === 'fulfilled' && mine.value.ranked ? `#${mine.value.rank}` : C.unranked;
}
async function verifyTasks(only) {
  if (store.connecting) await store.connecting;
  const generation = store.generation, user = store.user;
  const tasks = PLATFORM.tasks.filter(t => !only || t.id === only);
  await Promise.allSettled(tasks.map(async task => {
    try {
      const state = await adapter.taskState(task.id);
      if (generation !== store.generation || user !== store.user) return;
      taskStates[task.id] = state;
      if (state === 'met' && user !== 'guest' && !store.value.rewards.includes(task.id)) { store.update(s => s.rewards.push(task.id)); toast(C.claimed); }
    } catch { if (generation === store.generation) taskStates[task.id] = 'error'; }
  }));
  if (page === 'shop') renderUI();
}
let touchButton = null, ignoreSyntheticClickUntil = 0;
ui.addEventListener('pointerdown', event => {
  if (event.pointerType !== 'touch' || !event.isPrimary) return;
  const el = event.target.closest('button');
  touchButton = el && !el.disabled ? { el, id: event.pointerId, x: event.clientX, y: event.clientY } : null;
});
ui.addEventListener('pointercancel', () => { touchButton = null; });
ui.addEventListener('pointerup', event => {
  const pressed = touchButton; touchButton = null;
  if (!pressed || event.pointerId !== pressed.id || event.target.closest('button') !== pressed.el || Math.hypot(event.clientX - pressed.x, event.clientY - pressed.y) > 12) return;
  event.preventDefault(); ignoreSyntheticClickUntil = performance.now() + 700;
  // A real pointer gesture still owns user activation for SDK navigation. Keyboard click remains native.
  pressed.el.click();
});
ui.addEventListener('click', event => {
  if (event.detail > 0 && performance.now() < ignoreSyntheticClickUntil) { event.preventDefault(); return; }
  const el = event.target.closest('button'); if (!el || el.disabled) return;
  if (el.dataset.level !== undefined) { select(Number(el.dataset.level)); return; }
  if (el.dataset.character) { const character = CHARACTERS.find(c => c.id === el.dataset.character); if (character && hasUnlock(store.value, character.unlock)) { voice.stop(); store.update(s => { s.settings.character = character.id; }); } return; }
  if (el.dataset.skin) { const skin = SKINS.find(s => s.id === el.dataset.skin); if (skin && (hasUnlock(store.value, skin.unlock))) store.update(s => { s.settings.skin = skin.id; }); return; }
  const action = el.dataset.action;
  if (['home', 'levels', 'rank', 'settings', 'shop'].includes(action)) navigate(action);
  else if (action === 'play') select(store.value.best.findIndex(t => starsForTicks(t) < 3) === -1 ? 0 : store.value.best.findIndex(t => starsForTicks(t) < 3));
  else if (action === 'retry') select(selected);
  else if (action === 'next') select(Math.min(9, selected + 1));
  else if (action === 'pause') pause();
  else if (action === 'speed') {
    playbackSpeed = GAME.playback.speeds[(GAME.playback.speeds.indexOf(playbackSpeed) + 1) % GAME.playback.speeds.length];
    voice.setSpeed(playbackSpeed); updateHUD(); toast(C.speedChanged.replace('{n}', playbackSpeed));
  }
  else if (action === 'resume') { if (world.status === 'ready-paused') world.status = 'ready'; else world.resume(); voice.resume(); modal = null; accumulator = 0; renderUI(); }
  else if (action === 'refresh-rank') { renderUI(); void loadRank(); }
  else if (action === 'reference' && dev && world?.status === 'ready') { if (world.start(world.level.reference)) { runUser = store.user; updateHUD(); } }
  else if (action?.startsWith('verify-')) void verifyTasks(action.slice(7));
  else if (action?.startsWith('task-')) void adapter.navigate(action.slice(5)).catch(() => toast(C.taskUnsupported));
});
ui.addEventListener('change', event => { const key = event.target.dataset.setting; if (key) { store.update(s => { s.settings[key] = event.target.checked; }); if (key === 'sound' && !store.value.settings.sound) voice.stop(); } });
document.addEventListener('keydown', e => {
  if (e.key === 'Escape' && page === 'game') pause();
  if (e.key === 'Tab' && modal) {
    const focusable = [...ui.querySelectorAll('.modal button')], first = focusable[0], last = focusable.at(-1);
    if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
    else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
  }
});
document.addEventListener('visibilitychange', () => {
  if (document.hidden) { input.cancel(); pause(); }
  else { lastTime = performance.now(); accumulator = 0; void refreshPlatform(); }
  syncMusic();
});
window.addEventListener('online', () => void refreshPlatform());
window.addEventListener('focus', () => { if (!document.hidden) void refreshPlatform(); });
window.addEventListener('pagehide', () => { input.cancel(); store.persist(); music.pause(); });
let refreshPending = null;
function refreshPlatform() {
  if (refreshPending) return refreshPending;
  refreshPending = store.connect().then(() => verifyTasks()).then(() => { if (page === 'rank') return loadRank(); }).finally(() => { refreshPending = null; });
  return refreshPending;
}
setInterval(() => { if (!document.hidden) void refreshPlatform(); }, GAME.storage.retryMs);
setInterval(() => { if (!document.hidden && page === 'shop') void refreshPlatform(); }, PLATFORM.rewardRefreshMs);
function resize() {
  input.cancel(); const shell = $('#shell'), width = shell.clientWidth, height = shell.clientHeight;
  const scale = Math.min(width / GAME.width, height / GAME.height);
  stage.style.transform = `scale(${scale})`; stage.style.left = `${(width - GAME.width * scale) / 2}px`; stage.style.top = `${(height - GAME.height * scale) / 2}px`;
  renderer.resize(scale);
}
new ResizeObserver(resize).observe($('#shell'));
function frame(time) {
  const elapsed = lastTime ? time - lastTime : 0; lastTime = time;
  if (elapsed > GAME.render.lowFrameMs && elapsed < 150) renderer.slow++; else renderer.slow = Math.max(0, renderer.slow - 0.2);
  renderer.low = renderer.slow > GAME.render.lowFrameCount;
  if (world?.status === 'running' && !document.hidden) {
    const previousHudStep = Math.floor(world.tick / GAME.render.hudEvery);
    accumulator = advanceSimulation(world, elapsed, playbackSpeed, accumulator);
    if (Math.floor(world.tick / GAME.render.hudEvery) !== previousHudStep) updateHUD();
  } else accumulator = 0;
  if (world && page === 'game') renderer.game(world, store.value.settings, time); else if (page === 'home') renderer.home(time, store.value.settings); else renderer.background();
  if (toastUntil && time > toastUntil) { $('#toast').classList.remove('visible'); toastUntil = 0; }
  requestAnimationFrame(frame);
}
booted = true; renderUI(); resize();
void renderer.load().then(ok => { if (!ok) toast(C.loadFail); });
void refreshPlatform(); requestAnimationFrame(frame);
if (dev) globalThis.__dogDev = { select, get world() { return world; }, get store() { return store; }, adapter, voice, music, levels: LEVELS, settings: GAME, step(n) { for (let i = 0; i < n; i++) world.step(); updateHUD(); }, reference() { return world.start(world.level.reference); } };
