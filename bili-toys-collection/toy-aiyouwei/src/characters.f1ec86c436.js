import { BEAT_DURATION } from './tempo.f1ec86c436.js';

export const CHARACTER_LIST = [
    { id:'cow', name:'头牛', unlock:'default', unlockLabel:'默认解锁', description:'准确率100%时，最终得分提升10%。', color:'#e5af42', soft:'#ffe59b' },
    { id:'sheep', name:'头羊', unlock:'like', unlockLabel:'点赞解锁', description:'点赞解锁，跟拍判定范围更大。', color:'#bca482', soft:'#efe2c7' },
    { id:'darkSheep', name:'深蓝头羊', unlock:'coin', unlockLabel:'投币解锁', description:'投币解锁，每隔30秒戴眼镜15秒，期间自动完美跟拍，不能手动操作。', color:'#526f9e', soft:'#cad8f0' },
    { id:'lightSheep', name:'淡蓝头羊', unlock:'follow', unlockLabel:'关注解锁', description:'关注解锁，前3次漏拍保留连击和完整分数。', color:'#86b9ca', soft:'#d4edf3' }
];

export function getCharacter(id) { return CHARACTER_LIST.find(character => character.id === id) || CHARACTER_LIST[0]; }

/** 深蓝头羊每轮先手动30秒，再自动15秒；暂停随歌曲时钟冻结。 */
export function getAutoState(characterId, songTime)
{
    if (characterId !== 'darkSheep' || songTime < 0) return { active:false, remaining:0 };
    const phase = songTime % 45;
    return { active:phase >= 30, remaining:phase >= 30 ? 45 - phase : 0 };
}

/** 镜片沿歌曲时钟滑动一拍；暂停、重开都不会遗留上一次的过渡状态。 */
export function getGlassesAmount(characterId, songTime, reducedMotion = false)
{
    if (characterId !== 'darkSheep' || songTime < 0) return 0;
    const phase = songTime % 45;
    if (reducedMotion) return getAutoState(characterId,songTime).active ? 1 : 0;
    const smooth = value => value * value * (3 - 2 * value);
    if (phase >= 30) return smooth(Math.min(1,(phase - 30) / BEAT_DURATION));
    if (songTime >= 45 && phase < BEAT_DURATION) return 1 - smooth(phase / BEAT_DURATION);
    return 0;
}

export function getGlassesTransition(songTime)
{
    if (songTime < 30) return null;
    const phase = songTime % 45;
    const elapsed = phase >= 30 ? phase - 30 : phase;
    return elapsed < BEAT_DURATION ? elapsed / BEAT_DURATION : null;
}
