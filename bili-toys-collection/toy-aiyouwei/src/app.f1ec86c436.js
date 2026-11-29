import { BEAT_DURATION, LEVEL_LIST, getPreview, getAnnouncement } from './chart.f1ec86c436.js';
import { RhythmGame } from './rhythm.f1ec86c436.js';
import { GameAudio } from './audio.f1ec86c436.js';
import { StageRenderer } from './renderer.f1ec86c436.js';
import { JumpMotion, getTitleCharacterMotion } from './motion.f1ec86c436.js';
import { CHARACTER_LIST, getCharacter, getAutoState } from './characters.f1ec86c436.js';
import { CharacterUnlocks, getRelatedVideoBvid } from './platform.f1ec86c436.js';
import { Leaderboard } from './leaderboard.f1ec86c436.js';
import { ANNOUNCEMENT_LENGTH, TITLE_BEAT_DURATION } from './tempo.f1ec86c436.js';
import { getSceneFrame, SCENE_ASSET_KEYS } from './scene-timeline.f1ec86c436.js';
import { DEFAULT_DRUM_VOLUME, AUDIO_SETTINGS_REVISION, getInitialDrumVolume } from './settings.f1ec86c436.js';

const find = id => document.getElementById(id);
const storageKey = 'aiyouwei-v42';
const defaultSettings = { music:65, voice:90, effectsVolume:65, drumVolume:DEFAULT_DRUM_VOLUME, calibration:0,
    levelId:1, difficulty:'simple', characterId:'cow', effects:!matchMedia('(prefers-reduced-motion: reduce)').matches };
let saved = {};
try {
    saved = JSON.parse(localStorage.getItem(storageKey) || '{}');
    // 新谱面启用独立成绩；继承旧版音量、角色与B站资料，保留旧版存储供回退。
    if(!saved.settings){
        const previous=JSON.parse(localStorage.getItem('aiyouwei-v4')||'{}');
        saved={settings:previous.settings,profile:previous.profile};
    }
} catch {}
const settings = { ...defaultSettings, ...saved.settings };
settings.drumVolume=getInitialDrumVolume(saved);
saved.audioRevision=AUDIO_SETTINGS_REVISION;
if (!LEVEL_LIST.some(level => level.id === settings.levelId)) settings.levelId = 1;
if (!['simple','standard'].includes(settings.difficulty)) settings.difficulty = 'simple';
settings.characterId = getCharacter(settings.characterId).id;
const unlocks = new CharacterUnlocks(window.AIYOUWEI_CONFIG || {});
const game = new RhythmGame(settings.levelId, settings.difficulty,settings.characterId);
const audio = new GameAudio(settings);
const motion = new JumpMotion();
const leaderboard = new Leaderboard(saved,persist);
const DEFAULT_JUMP_HEIGHT = 64;
let rankSource = 'local';
let rankRequestId = 0;
let renderer;
let mode = 'menu';
let currentPanel = null;
let isBusy = false;
let isReady = false;
let lastFrameTime = 0;
let toastTimer;
let tapTimer;
let hasAudioGesture=false;

function persist()
{
    saved.settings = { ...settings };
    try { localStorage.setItem(storageKey, JSON.stringify(saved)); } catch {}
}

function toast(message)
{
    clearTimeout(toastTimer);
    find('toast').textContent = message;
    find('toast').hidden = false;
    toastTimer = setTimeout(() => { find('toast').hidden = true; }, 4200);
}

function updateSelection()
{
    if (!unlocks.canSelect(settings.characterId)) settings.characterId = 'cow';
    document.querySelectorAll('[data-character]').forEach(button =>
    {
        const character = getCharacter(button.dataset.character);
        const isUnlocked = unlocks.canSelect(character.id);
        button.setAttribute('aria-pressed',String(character.id === settings.characterId));
        button.setAttribute('aria-disabled',String(!isUnlocked));
        let unlockLabel=character.unlockLabel;
        if(isUnlocked && character.unlock!=='default')unlockLabel+=window.AIYOUWEI_CONFIG?.testUnlockAll===true?' · 测试可用':' · 已解锁';
        button.querySelector('small').textContent=unlockLabel;
    });
    find('character-description').textContent = getCharacter(settings.characterId).description;
    document.querySelectorAll('[data-level]').forEach(button => button.setAttribute('aria-pressed', String(Number(button.dataset.level) === settings.levelId)));
    document.querySelectorAll('[data-difficulty]').forEach(button => button.setAttribute('aria-pressed', String(button.dataset.difficulty === settings.difficulty)));
    find('difficulty-description').textContent = settings.difficulty === 'simple' ? '显示下方节拍提示' : '隐藏下方提示，自行判断时机';
    find('home').dataset.night=String(settings.levelId===2);
    const best = saved.records?.[`${settings.levelId}-${settings.difficulty}`];
    find('best-score').textContent = best ? `本机最佳 ${best.score.toLocaleString()} 分 · 最高 ${best.maxCombo} 连击` : '本关暂无成绩';
    persist();
}

function resize()
{
    const isPortrait = innerHeight > innerWidth;
    const uiScale = Math.min((isPortrait ? innerHeight : innerWidth) / 1440, (isPortrait ? innerWidth : innerHeight) / 810);
    find('game-root').dataset.compact = String(uiScale < .72);
    find('game-root').style.transform = `translate(-50%,-50%) rotate(${isPortrait ? 90 : 0}deg) scale(${uiScale})`;
    renderer?.resize(1440 * uiScale, 810 * uiScale, devicePixelRatio || 1);
}

async function loadCharacters()
{
    const response = await fetch('./assets/characters/sprites.json');
    if (!response.ok) throw new Error('角色素材加载失败，请重试。');
    const manifest = await response.json();
    const images = {};
    const fileSet = new Set(Object.values(manifest).flatMap(character => Object.values(character).map(animation => animation.file)).filter(Boolean));
    await Promise.all([...fileSet].map(file => new Promise((resolve, reject) =>
    {
        const image = new Image();
        image.onload = () => { images[file] = image; resolve(); };
        image.onerror = () => reject(new Error('角色图片加载失败，请重试。'));
        image.src = `./assets/characters/${file}`;
    })));
    const sceneImages={};
    await Promise.all(SCENE_ASSET_KEYS.map(key=>new Promise((resolve,reject)=>{
        const image=new Image();
        image.onload=()=>{sceneImages[key]=image;resolve();};
        image.onerror=()=>reject(new Error('场景图片加载失败，请重试。'));
        image.src=`./assets/scenes/${key}.webp?v=41`;
    })));
    return { manifest, images, sceneImages };
}

async function prepare()
{
    find('start').disabled = true;
    try
    {
        await Promise.all([loadCharacters().then(assets =>
        {
            renderer = new StageRenderer(find('stage'), assets);
            resize();
        }), audio.load(progress => { find('start').textContent = `加载中 ${Math.round(progress * 100)}%`; })]);
        isReady = true;
        if(hasAudioGesture && mode==='menu')audio.startTitle();
        find('start').textContent = '开始';
    }
    catch (error) { toast(error.message); find('start').textContent = '点击重试'; }
    finally { find('start').disabled = false; }
}

function closePanel()
{
    document.querySelectorAll('.panel').forEach(panel => { panel.hidden = true; });
    find('modal-shade').hidden = true;
    currentPanel = null;
}

function showPanel(name)
{
    document.querySelectorAll('.panel').forEach(panel => { panel.hidden = true; });
    find('modal-shade').hidden = false;
    find(`${name}-panel`).hidden = false;
    currentPanel = name;
    requestAnimationFrame(() => find(`${name}-panel`).querySelector('button')?.focus({ preventScroll:true }));
}

async function refreshRanks()
{
    const requestId = ++rankRequestId;
    const levelId = Number(find('rank-level').value);
    const isOnline = rankSource === 'online';
    find('rank-difficulty').disabled = isOnline;
    if (isOnline) find('rank-difficulty').value = 'standard';
    find('rank-local').setAttribute('aria-pressed',String(!isOnline));
    find('rank-online').setAttribute('aria-pressed',String(isOnline));
    find('rank-profile').textContent = saved.profile ? saved.profile.nickname : '同步B站头像和昵称';
    find('rank-message').textContent = isOnline ? '正在读取标准模式排行…' : '';
    find('rank-rows').replaceChildren();
    try
    {
        const rows = isOnline ? await leaderboard.online(levelId) : leaderboard.local(levelId,find('rank-difficulty').value);
        if (requestId !== rankRequestId) return;
        find('rank-message').textContent = rows.length ? (isOnline ? '标准模式 · 全角色共用排行' : '本地最佳成绩 · 全角色共用排行') : '暂无成绩，完成一关后再来看看。';
        for (const item of rows)
        {
            const row = document.createElement('tr');
            const rankCell = document.createElement('td'); rankCell.textContent = item.rank;
            const playerCell = document.createElement('td');
            const identity = document.createElement('div'); identity.className = 'rank-identity';
            const avatar = document.createElement('span'); avatar.className = 'rank-avatar'; avatar.textContent = '人';
            if (item.avatar)
            {
                const image = document.createElement('img'); image.src = item.avatar; image.alt = ''; image.referrerPolicy = 'no-referrer';
                image.addEventListener('error',()=>image.remove(),{once:true}); avatar.append(image);
            }
            const nickname = document.createElement('span'); nickname.textContent = item.nickname;
            identity.append(avatar,nickname); playerCell.append(identity); row.append(rankCell,playerCell);
            for (const value of [item.score.toLocaleString(),`${(item.accuracy*100).toFixed(1)}%`,getCharacter(item.characterId).name])
            { const cell=document.createElement('td');cell.textContent=value;row.append(cell); }
            find('rank-rows').append(row);
        }
    }
    catch (error) { if(requestId === rankRequestId) find('rank-message').textContent = error.message || '读取失败，请稍后再试。'; }
}

async function startGame()
{
    if (isBusy) return;
    if (!unlocks.canSelect(settings.characterId)) { toast('请先验证角色解锁。'); return; }
    if (!isReady) { await prepare(); return; }
    isBusy = true;
    try
    {
        audio.stop();
        await audio.unlock();
        closePanel();
        game.reset(settings.levelId, settings.difficulty,settings.characterId);
        motion.reset();
        audio.start(settings.levelId,settings.characterId);
        mode = 'playing';
        find('home').hidden = true;
        find('play').hidden = false;
        find('start').blur();
    }
    catch { toast('音频尚未唤醒，请再点一次开始。'); }
    finally { isBusy = false; }
}

async function pauseGame(panel = 'pause')
{
    if (mode !== 'playing' || isBusy) return;
    mode = 'paused';
    await audio.pause();
    showPanel(panel);
}

async function resumeGame()
{
    if (mode !== 'paused' || isBusy) return;
    isBusy = true;
    try { await audio.resume(); closePanel(); mode = 'playing'; find('resume').blur(); }
    catch { toast('请点击继续唤醒音乐。'); }
    finally { isBusy = false; }
}

async function goHome()
{
    audio.stop();
    mode = 'menu';
    await audio.unlock();
    audio.startTitle();
    closePanel();
    find('home').hidden = false;
    find('play').hidden = true;
    updateSelection();
}

function finishGame()
{
    mode = 'results';
    audio.finish();
    const result = game.result;
    const key = `${result.levelId}-${result.difficulty}`;
    saved.records ??= {};
    const isNewBest = !saved.records[key] || result.score > saved.records[key].score;
    if (isNewBest) { saved.records[key] = result; persist(); }
    leaderboard.record(result);
    find('submit-score').hidden = result.difficulty !== 'standard';
    find('submit-score').disabled = false;
    find('submit-score').textContent = '提交联网排行';
    find('rank').textContent = result.rank;
    find('final-score').textContent = result.score.toLocaleString();
    find('final-accuracy').textContent = `${(result.accuracy * 100).toFixed(1)}%`;
    find('final-combo').textContent = result.maxCombo;
    find('final-perfect').textContent = result.perfect;
    find('final-good').textContent = `${result.good} / ${result.near}`;
    find('final-miss').textContent = result.miss;
    find('final-stray').textContent = result.stray;
    find('new-best').hidden = !isNewBest;
    find('result-heading').textContent = '本关结束';
    find('result-comment').textContent = `第 ${game.chart.id} 关 · ${game.chart.title} · ${getCharacter(game.characterId).name} · ${game.difficulty === 'simple' ? '简单' : '标准'}`;
    find('result-ability').textContent = result.bonusScore ? `满准确率奖励 +${result.bonusScore} 分` : result.forgiven ? `已保护 ${result.forgiven} 次漏拍` : result.autoCount ? `自动完美 ${result.autoCount} 次` : '';
    find('next-level').hidden = game.chart.id === 3;
    showPanel('results');
}

function processEvents()
{
    for (const event of game.eventQueue.splice(0))
    {
        if (event.type === 'lead') motion.trigger(event.note.actor, event.time, DEFAULT_JUMP_HEIGHT);
        else if (event.type === 'auto') motion.trigger(2,event.time,DEFAULT_JUMP_HEIGHT);
        else if (event.type === 'miss') audio.playError();
        else if (event.type === 'finish') finishGame();
    }
}

function tap()
{
    if (mode !== 'playing' || currentPanel) return;
    const songTime = audio.songTime;
    game.update(songTime, settings.calibration);
    processEvents();
    if (mode !== 'playing') return;
    const result = game.tap(songTime, settings.calibration);
    if (result.kind === 'locked') return;
    motion.trigger(2, songTime, DEFAULT_JUMP_HEIGHT);
    audio.playVoice(result.note?.voiceSample || 'V1');
    if (result.isError) audio.playError();
    find('tap').classList.add('tapped');
    clearTimeout(tapTimer);
    tapTimer = setTimeout(() => find('tap').classList.remove('tapped'), 100);
}

function updateHud(songTime, preview, sectionIndex)
{
    find('play').dataset.night = String(game.chart.id===2 || (game.chart.id===1 && (sectionIndex===3 || sectionIndex===4)));
    find('score').textContent = String(game.score).padStart(6,'0');
    find('accuracy').textContent = `${Math.min(100,Math.max(0,game.accuracy * 100)).toFixed(1)}%`;
    find('combo-number').textContent = game.combo;
    find('progress-fill').style.width = `${Math.max(0,Math.min(100,songTime / game.chart.duration * 100))}%`;
    const elapsed = Math.max(0,Math.floor(songTime));
    const duration = game.chart.duration;
    find('song-time').textContent = `${String(Math.floor(elapsed / 60)).padStart(2,'0')}:${String(elapsed % 60).padStart(2,'0')} / ${String(Math.floor(duration/60)).padStart(2,'0')}:${String(Math.floor(duration%60)).padStart(2,'0')}`;
    find('level-title').textContent = `第 ${game.chart.id} 关 · ${game.chart.title} · ${game.difficulty === 'simple' ? '简单' : '标准'}`;
    const groupIndex = game.chart.groups.findIndex(group => songTime / BEAT_DURATION < group.endBeat);
    find('group-number').textContent = `第 ${groupIndex < 0 ? game.chart.groups.length : groupIndex + 1} / ${game.chart.groups.length} 组`;
    find('countdown').textContent = songTime < -0.05 ? String(Math.max(1,Math.ceil(-songTime / BEAT_DURATION))) : '';
    const announcement = getAnnouncement(game.chart,songTime/BEAT_DURATION);
    find('group-preview').hidden = !announcement || mode === 'results';
    find('preview-counts').textContent = announcement ? announcement.count : '';
    if (announcement)
    {
        const age = (songTime/BEAT_DURATION-announcement.beat)/ANNOUNCEMENT_LENGTH;
        const opacity = Math.min(1,age/.12,(1-age)/.2);
        find('group-preview').style.opacity = Math.max(0,opacity);
        find('group-preview').style.transform = `translate(-50%,${8*(1-Math.min(1,age/.25))}px) scale(${.9+.1*Math.min(1,age/.22)})`;
    }
    const autoState = getAutoState(game.characterId,songTime);
    find('ability-status').textContent = autoState.active ? `自动跟拍 · ${Math.ceil(autoState.remaining)}秒` : game.characterId === 'lightSheep' ? `漏拍保护剩余 ${3-game.forgiven} 次` : game.characterId === 'sheep' ? '判定范围提升' : game.characterId === 'darkSheep' ? '手动跟拍' : '';
    find('tap').disabled = autoState.active;
    find('tap-label').textContent = autoState.active ? '自动' : '喂';
    find('tap-hint').textContent = autoState.active ? '戴眼镜中' : '空格 / 点击';
}

function renderFrame(timeMs)
{
    requestAnimationFrame(renderFrame);
    if (!renderer || (!settings.effects && timeMs - lastFrameTime < 30)) return;
    lastFrameTime = timeMs;
    let songTime = 0;
    let beat = audio.playbackMode==='title'?audio.titleBeat:timeMs/(TITLE_BEAT_DURATION*1000);
    let preview = null;
    let characterList = [0,1,2].map(actor => getTitleCharacterMotion(beat,actor));
    let sectionIndex = 0;
    if (mode !== 'menu')
    {
        songTime = mode === 'results' ? game.chart.duration : audio.songTime;
        if (mode === 'playing') { game.update(songTime,settings.calibration); processEvents(); }
        beat = songTime / BEAT_DURATION;
        preview = getPreview(game.chart,beat);
        sectionIndex = getSceneFrame({levelId:game.chart.id,totalBeats:game.chart.totalBeats,sceneGroups:game.chart.groups},beat).index;
        characterList = game.characterEvents.map((eventTime,actor) =>
        {
            const elapsed = songTime - eventTime;
            return { jumpHeight:motion.sample(actor,songTime), talk:elapsed >= 0 && elapsed < game.talkDurationList[actor] ? 1 : 0,
                talkPhase:Math.min(1,Math.max(0,elapsed/game.talkDurationList[actor])),
                glasses:actor === 2 && getAutoState(game.characterId,songTime).active,
                sideEye:actor < 2 && game.stunUntil > songTime,
                stun:actor === 2 && game.stunUntil > songTime ? 1 : 0, syllable:['哎','呦','喂'][actor] };
        });
        updateHud(songTime,preview,sectionIndex);
    }
    renderer.render({ mode, beat, levelId:mode==='menu'?settings.levelId:game.chart.id,
        totalBeats:mode==='menu'?LEVEL_LIST.find(level=>level.id===settings.levelId).totalBeats:game.chart.totalBeats,
        sceneGroups:mode==='menu'?[]:game.chart.groups,
        songTime:mode === 'menu' ? -1 : songTime, sectionIndex, characterId:mode === 'menu' ? settings.characterId : game.characterId, progress:Math.max(0,Math.min(1,beat / game.chart.totalBeats)),
        combo:game.combo, score:game.score, accuracy:game.accuracy, characters:characterList, notes:game.notes,
        feedback:mode === 'menu' || preview ? null : game.feedback ? { ...game.feedback, age:songTime - game.feedback.time } : null,
        showTimeline:game.difficulty === 'simple' && songTime >= 0,
        isCompact:find('game-root').dataset.compact === 'true',
        effects:settings.effects, reducedMotion:!settings.effects }, mode === 'menu' ? timeMs : songTime * 1000);
}

find('character-options').innerHTML = CHARACTER_LIST.map(character => `<button data-character="${character.id}" aria-pressed="false"><img src="./assets/characters/${character.id}.png" alt=""><span>${character.name}<small></small></span></button>`).join('');
document.querySelectorAll('[data-character]').forEach(button => button.addEventListener('click',() =>
{
    if (!unlocks.canSelect(button.dataset.character)) {
        const action={like:'点赞配置视频',coin:'向配置视频投币',follow:'关注作者'}[getCharacter(button.dataset.character).unlock];
        toast(`请先${action}，再点击验证解锁。`);return;
    }
    settings.characterId = button.dataset.character; updateSelection();
}));
// 标题的两个入口始终可见；测试状态由验证结果明确说明。
const relatedBvid=getRelatedVideoBvid(window.AIYOUWEI_CONFIG);
const videoLink=find('open-related-video');
videoLink.href=relatedBvid?`https://www.bilibili.com/video/${relatedBvid}/`:'#';
let canNavigateVideo=false;
async function detectVideoNavigation(){
    try{canNavigateVideo=await window.toy?.isSupport?.('navigate')===true;}catch{canNavigateVideo=false;}
}
document.querySelector('script[src*="/toy/app/sdk/"]')?.addEventListener('load',detectVideoNavigation,{once:true});
if(window.toy)detectVideoNavigation();
videoLink.addEventListener('click',event=>{
    if(!relatedBvid){event.preventDefault();toast('请先在config.js填写关联视频BV号。');return;}
    if(canNavigateVideo){event.preventDefault();window.toy.navigate({type:'video',id:relatedBvid}).catch(()=>toast('暂时无法打开视频，请稍后重试。'));}
});
find('verify-unlocks').addEventListener('click',async () =>
{
    find('verify-unlocks').disabled = true;
    unlocks.sdk = window.toy;
    try { toast(await unlocks.verify()); updateSelection(); }
    finally { find('verify-unlocks').disabled = false; }
});
find('start').addEventListener('click',startGame);
find('pause').addEventListener('click',() => pauseGame());
find('resume').addEventListener('click',resumeGame);
find('next-level').addEventListener('click',() => { settings.levelId = Math.min(3,game.chart.id + 1); updateSelection(); startGame(); });
find('tap').addEventListener('pointerdown',event => { event.preventDefault(); tap(); });
find('stage').addEventListener('pointerdown',event => { event.preventDefault(); tap(); });
document.querySelectorAll('[data-level]').forEach(button => button.addEventListener('click',() => { settings.levelId = Number(button.dataset.level); updateSelection(); }));
document.querySelectorAll('[data-difficulty]').forEach(button => button.addEventListener('click',() => { settings.difficulty = button.dataset.difficulty; updateSelection(); }));
document.querySelectorAll('[data-action]').forEach(button => button.addEventListener('click',async () =>
{
    const action = button.dataset.action;
    if (action === 'close') { if (mode === 'paused') showPanel('pause'); else closePanel(); }
    else if (action === 'rules') showPanel('rules');
    else if (action === 'ranks') { find('rank-level').value=settings.levelId;find('rank-difficulty').value=settings.difficulty;showPanel('ranks');await refreshRanks(); }
    else if (action === 'settings') { if (mode === 'playing') await pauseGame('settings'); else showPanel('settings'); }
    else if (action === 'restart') await startGame();
    else if (action === 'home') await goHome();
    else if (action === 'fullscreen')
    {
        try
        {
            if (window.toy?.isSupport && await window.toy.isSupport('setContainerMode')) await window.toy.setContainerMode({ orientation:'landscape',immersive:true });
            else if (document.fullscreenElement) await document.exitFullscreen();
            else await document.documentElement.requestFullscreen?.();
        }
        catch { toast('当前容器由系统控制显示尺寸。'); }
    }
}));

find('rank-local').addEventListener('click',()=>{rankSource='local';refreshRanks();});
find('rank-online').addEventListener('click',()=>{rankSource='online';refreshRanks();});
for(const id of ['rank-level','rank-difficulty']) find(id).addEventListener('change',refreshRanks);
find('rank-profile').addEventListener('click',async()=>
{
    find('rank-profile').disabled=true;
    try { await leaderboard.connect(); await refreshRanks(); }
    catch(error) { toast(error.message || '资料读取失败，请重试。'); }
    finally { find('rank-profile').disabled=false; }
});
find('submit-score').addEventListener('click',async()=>
{
    find('submit-score').disabled=true;
    try { await leaderboard.submit(game.result);find('submit-score').textContent='已提交联网排行'; }
    catch(error) { toast(error.message || '提交失败，请重试。');find('submit-score').disabled=false; }
});

for (const name of ['music','voice','drumVolume','effectsVolume','calibration','effects'])
{
    const input = find(name);
    if (name === 'effects') input.checked = settings[name]; else input.value = settings[name];
    function updateSetting()
    {
        settings[name] = name === 'effects' ? input.checked : Number(input.value);
        if (name !== 'effects') find(`${name}-output`).textContent = name === 'calibration' ? `${settings[name] > 0 ? '+' : ''}${settings[name]} 毫秒` : `${settings[name]}%`;
        audio.setVolumes();
        persist();
    }
    input.addEventListener('input',updateSetting);
    updateSetting();
}
window.addEventListener('keydown',event =>
{
    if (event.target instanceof HTMLInputElement || event.repeat) return;
    if (event.code === 'Space' && mode === 'playing') { event.preventDefault(); tap(); }
    else if (event.code === 'Escape')
    {
        event.preventDefault();
        if (mode === 'playing') pauseGame();
        else if (currentPanel === 'pause') resumeGame();
        else if (currentPanel === 'settings' && mode === 'paused') showPanel('pause');
        else if (currentPanel === 'settings' || currentPanel === 'rules' || currentPanel === 'ranks') closePanel();
    }
});
async function wakeTitle()
{
    hasAudioGesture=true;
    if(mode!=='menu')return;
    try{await audio.unlock();if(mode==='menu' && isReady && !document.hidden)audio.startTitle();}catch{}
}
document.addEventListener('pointerdown',wakeTitle,{capture:true});
document.addEventListener('keydown',wakeTitle,{capture:true});
document.addEventListener('visibilitychange',() => {
    if(document.hidden){if(mode==='playing')pauseGame();else if(mode==='menu' && audio.context)audio.pause();}
    else if(mode==='menu' && hasAudioGesture)wakeTitle();
});
window.addEventListener('pagehide',() => { if (mode === 'playing') pauseGame(); });
window.addEventListener('blur',() => { if (mode === 'playing') pauseGame(); });
window.addEventListener('resize',resize);
resize(); updateSelection(); requestAnimationFrame(renderFrame); prepare();
