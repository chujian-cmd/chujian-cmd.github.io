import { BEAT_DURATION, createLevelChart, getPreview } from './chart.f1ec86c436.js';
import { getAutoState, getCharacter } from './characters.f1ec86c436.js';

export const HIT_WINDOW = 0.185;

/** 只处理谱面判定；音频时钟和画面由宿主提供，暂停时不会推进行为。 */
export class RhythmGame
{
    constructor(levelId = 1, difficulty = 'simple', characterId = 'cow')
    {
        this.reset(levelId, difficulty, characterId);
    }

    reset(levelId = this.chart?.id || 1, difficulty = this.difficulty || 'simple', characterId = this.characterId || 'cow')
    {
        this.chart = createLevelChart(levelId);
        this.difficulty = difficulty === 'standard' ? 'standard' : 'simple';
        this.characterId = getCharacter(characterId).id;
        this.hitWindow = this.difficulty === 'simple' ? HIT_WINDOW : 0.15;
        if (this.characterId === 'sheep') this.hitWindow = Math.min(.24,this.hitWindow * 1.4);
        this.notes = this.chart.notes.map(note => ({ ...note, hit: false, missed: false, triggered: false }));
        this.playerNotes = this.notes.filter(note => note.actor === 2);
        this.score = 0;
        this.combo = 0;
        this.maxCombo = 0;
        this.perfect = 0;
        this.good = 0;
        this.near = 0;
        this.miss = 0;
        this.stray = 0;
        this.forgiven = 0;
        this.autoCount = 0;
        this.time = -2;
        this.finished = false;
        this.feedback = null;
        this.characterEvents = [-100, -100, -100];
        this.talkDurationList = [BEAT_DURATION-.02, BEAT_DURATION-.02, BEAT_DURATION-.02];
        this.stunUntil = -100;
        this.lastTapTime = -100;
        this.eventQueue = [];
    }

    update(songTime, calibration = 0)
    {
        if (this.finished) return;
        this.time = songTime;
        if (getAutoState(this.characterId,songTime).active) {
            this.stunUntil = -100;
            if (['miss','stray'].includes(this.feedback?.kind)) this.feedback = null;
        }
        for (const note of this.notes)
        {
            const noteTime = note.beat * BEAT_DURATION;
            if (note.actor === 2 && !note.hit && !note.missed && songTime >= noteTime && getAutoState(this.characterId,noteTime).active)
            {
                this.registerHit(note,'perfect',noteTime,true);
            }
            if (note.actor !== 2 && !note.triggered && songTime >= noteTime)
            {
                note.triggered = true;
                this.characterEvents[note.actor] = noteTime;
                this.talkDurationList[note.actor] = note.voiceDurationBeats * BEAT_DURATION;
                this.eventQueue.push({ type: 'lead', note, time: noteTime });
            }
            if (note.actor === 2 && !note.hit && !note.missed && songTime - calibration / 1000 > noteTime + this.hitWindow * (window.__AYW_WIDE ? 2.2 : 1))
            {
                note.missed = true;
                if (this.characterId === 'lightSheep' && this.forgiven < 3)
                {
                    note.forgiven = true;
                    this.forgiven++;
                    this.score += 1000;
                    this.combo++;
                    this.maxCombo = Math.max(this.maxCombo,this.combo);
                    this.feedback = {text:'漏拍保护',kind:'protected',time:songTime};
                    this.eventQueue.push({type:'protected',note});
                    continue;
                }
                this.miss++;
                this.combo = 0;
                this.stunUntil = songTime + 0.52;
                this.feedback = { text: '漏拍', kind: 'miss', time: songTime };
                this.eventQueue.push({ type: 'miss', note });
            }
        }
        // 音乐仍在谱面终点停止；结算须等所有音符的补偿判定窗口关闭。
        // 否则正补偿会让末拍尚未命中/漏拍就退出，并被准确率分母遗漏。
        if (songTime >= this.chart.duration && this.playerNotes.every(note => note.hit || note.missed))
        {
            this.finished = true;
            this.eventQueue.push({ type: 'finish' });
        }
    }

    tap(songTime, calibration = 0)
    {
        if (getAutoState(this.characterId,songTime).active) return {kind:'locked'};
        this.characterEvents[2] = songTime;
        this.talkDurationList[2] = BEAT_DURATION-.02;
        this.lastTapTime = songTime;
        if (songTime < 0 || this.finished) return { kind: 'free' };
        const judgementTime = songTime - calibration / 1000;
        let targetNote = null;
        let bestDistance = Infinity;
        for (const note of this.playerNotes)
        {
            if (note.hit || note.missed) continue;
            const distance = Math.abs(judgementTime - note.beat * BEAT_DURATION);
            if (distance < bestDistance) { bestDistance = distance; targetNote = note; }
        }
        if (targetNote && bestDistance <= this.hitWindow * (window.__AYW_WIDE ? 2.2 : 1))
        {
            const kind = bestDistance <= (window.__AYW_WIDE ? 0.15 : 0.065) ? 'perfect' : bestDistance <= (window.__AYW_WIDE ? 0.3 : 0.125) ? 'good' : 'near';
            this.registerHit(targetNote,kind,songTime);
            const timingText = judgementTime < targetNote.beat * BEAT_DURATION ? '稍早' : '稍晚';
            this.feedback = { text: { perfect: '完美', good: '准确', near: timingText }[kind], kind, time: songTime };
            return { kind, note: targetNote, distance: bestDistance };
        }
        if (getPreview(this.chart,songTime / BEAT_DURATION)) return {kind:'free'};
        // 每个非预告期的无效输入均判错；错误音的限频由音频层负责，
        // 不能用“距上次点击的时间”免罚，否则连续输入能一直刷新免罚窗口。
        this.stray++;
        this.combo = 0;
        this.score = Math.max(0, this.score - 200);
        this.stunUntil = songTime + 0.35;
        this.feedback = { text: '错拍', kind: 'stray', time: songTime };
        return { kind: 'stray', isError: true };
    }

    registerHit(note,kind,time,isAuto = false)
    {
        note.hit = true;
        note.automatic = isAuto;
        this[kind]++;
        this.score += {perfect:1000,good:750,near:400}[kind];
        this.combo++;
        this.maxCombo = Math.max(this.maxCombo,this.combo);
        this.stunUntil = -100;
        this.characterEvents[2] = time;
        this.talkDurationList[2] = note.voiceDurationBeats * BEAT_DURATION;
        if (isAuto)
        {
            this.autoCount++;
            this.feedback = {text:'自动完美',kind:'perfect',time};
            this.eventQueue.push({type:'auto',note,time});
        }
    }

    get accuracy()
    {
        const judgedCount = this.perfect + this.forgiven + this.good + this.near + this.miss;
        return judgedCount ? (this.perfect + this.forgiven + this.good * 0.75 + this.near * 0.4) / (judgedCount + this.stray * 0.2) : 1;
    }

    get result()
    {
        const accuracy = Math.max(0, Math.min(1, this.accuracy));
        const rank = accuracy >= 0.98 ? 'S+' : accuracy >= 0.9 ? 'S' : accuracy >= 0.8 ? 'A' : accuracy >= 0.65 ? 'B' : 'C';
        const bonusScore = this.finished && this.characterId === 'cow' && accuracy === 1 ? Math.round(this.score * .1) : 0;
        return { levelId: this.chart.id, difficulty: this.difficulty, characterId:this.characterId, rank, accuracy,
            rawScore:this.score,bonusScore,score:this.score+bonusScore,forgiven:this.forgiven,autoCount:this.autoCount,maxCombo: this.maxCombo, perfect: this.perfect,
            good: this.good, near: this.near, miss: this.miss, stray: this.stray, total: this.playerNotes.length };
    }
}
