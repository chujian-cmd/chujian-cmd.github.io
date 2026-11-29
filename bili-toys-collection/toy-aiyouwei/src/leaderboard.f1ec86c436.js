import { CHARACTER_LIST } from './characters.f1ec86c436.js';

// Toy 榜单只保存整数：成绩均为50的倍数，把准确率千分位和角色附在低位。
// 角色共用每关同一榜；优先按分数、再按准确率排序，显示时完整还原。
const SCORE_FACTOR = 4004;
export function encodeRankScore(result)
{
    const characterIndex = CHARACTER_LIST.findIndex(character => character.id === result.characterId);
    if (!Number.isInteger(result.score) || result.score < 0 || result.score % 50 || characterIndex < 0 ||
        !Number.isFinite(result.accuracy) || result.accuracy < 0 || result.accuracy > 1) throw new Error('成绩数据不完整。');
    const encoded = result.score / 50 * SCORE_FACTOR + Math.round(result.accuracy * 1000) * 4 + characterIndex;
    if (encoded > 16777215) throw new Error('成绩超出榜单范围。');
    return encoded;
}

export function decodeRankScore(encoded)
{
    const metadata = encoded % SCORE_FACTOR;
    return {score:Math.floor(encoded / SCORE_FACTOR)*50,accuracy:Math.floor(metadata/4)/1000,
        characterId:CHARACTER_LIST[metadata%4]?.id || 'cow'};
}

export function normalizeAvatar(value)
{
    const address = typeof value === 'string' ? value.replace(/^\/\//,'https://') : '';
    return /^https:\/\//.test(address) ? address : '';
}

/** 本地保留每个玩家在六类关卡的最佳成绩；联网只使用标准模式的三个总榜。 */
export class Leaderboard
{
    constructor(saved, persist, sdkProvider = () => globalThis.window?.toy, now = () => Date.now())
    {
        this.saved = saved;
        this.persist = persist;
        this.sdkProvider = sdkProvider;
        this.now = now;
        this.cache = new Map();
        this.pending = new Map();
        this.saved.rankRecords ??= [];
    }

    record(result)
    {
        const profile = this.saved.profile;
        const playerId = profile?.toyOpenId || 'local-player';
        const record = {...result,playerId,nickname:profile?.nickname || '本地玩家',avatar:normalizeAvatar(profile?.avatar),time:this.now()};
        const index = this.saved.rankRecords.findIndex(item => item.playerId === playerId && item.levelId === result.levelId && item.difficulty === result.difficulty);
        const previous = this.saved.rankRecords[index];
        if (previous && (previous.score > record.score || previous.score === record.score && previous.accuracy >= record.accuracy)) return false;
        if (index >= 0) this.saved.rankRecords[index] = record; else this.saved.rankRecords.push(record);
        this.persist();
        return true;
    }

    local(levelId,difficulty)
    {
        return this.saved.rankRecords.filter(item => item.levelId === levelId && item.difficulty === difficulty)
            .sort((first,second) => second.score-first.score || second.accuracy-first.accuracy || first.time-second.time)
            .slice(0,50).map((record,index) => ({...record,rank:index+1}));
    }

    async call(name,argument)
    {
        const sdk = this.sdkProvider();
        let timer;
        try {
            return await Promise.race([(async()=>{
                if (!sdk?.[name] || !await sdk.isSupport?.(name)) throw new Error('请在B站Toy内使用联网排行。');
                return sdk[name](argument);
            })(),new Promise((_,reject)=>{timer=setTimeout(()=>reject(new Error('联网超时，请稍后重试。')),8000);})]);
        } finally { clearTimeout(timer); }
    }

    async connect()
    {
        const profile = await this.call('getUserProfile');
        if (!profile?.nickname) throw new Error('未获取到B站资料，请重试。');
        this.saved.profile = {nickname:String(profile.nickname).slice(0,80),avatar:normalizeAvatar(profile.avatar),toyOpenId:profile.toyOpenId || ''};
        this.persist();
        return this.saved.profile;
    }

    async online(levelId)
    {
        const cached = this.cache.get(levelId);
        if (cached && this.now()-cached.time < 60000) return cached.rows;
        if (this.pending.has(levelId)) return this.pending.get(levelId);
        const request = this.call('getRankList',{board:levelId,period:'all',limit:50}).then(list =>
        {
            const rows = list.map(item => ({rank:item.rank,nickname:String(item.nickname || 'B站玩家'),avatar:normalizeAvatar(item.avatar),...decodeRankScore(item.score)}));
            this.cache.set(levelId,{rows,time:this.now()});
            return rows;
        }).finally(() => this.pending.delete(levelId));
        this.pending.set(levelId,request);
        return request;
    }

    async submit(result)
    {
        if (result.difficulty !== 'standard') throw new Error('简单模式只记录本地成绩。');
        const encoded = encodeRankScore(result);
        await this.connect();
        await this.call('submitScore',{board:result.levelId,score:encoded});
        this.record(result);
        this.cache.delete(result.levelId);
    }
}
