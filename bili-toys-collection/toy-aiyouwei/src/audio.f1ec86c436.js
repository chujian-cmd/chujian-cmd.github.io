import { BEAT_DURATION, createLevelChart, LEVEL_LIST } from './chart.f1ec86c436.js';
import { getAutoState } from './characters.f1ec86c436.js';
import { TITLE_BEAT_DURATION, TITLE_LOOP_BEATS } from './tempo.f1ec86c436.js';
import { VOICE_SAMPLE_IDS } from './voice-samples.f1ec86c436.js';
import { DEFAULT_DRUM_VOLUME } from './settings.f1ec86c436.js';

/** 用同一个 AudioContext 调度伴奏、口令、输入和暂停，避免计时器累计漂移。 */
export class GameAudio
{
    constructor(settings)
    {
        this.settings = settings;
        this.bufferDic = {};
        this.sourceSet = new Set();
        this.scheduleTimer = null;
        this.isLoaded = false;
        this.chart = createLevelChart(1);
        this.playbackMode = 'stopped';
        this.voiceSourceDic = {};
    }

    async load(onProgress)
    {
        if (this.isLoaded) return;
        const AudioContextClass = window.AudioContext || window.webkitAudioContext;
        if (!AudioContextClass) throw new Error('当前浏览器暂不支持音频，请换用系统浏览器打开。');
        this.context ??= new AudioContextClass({ latencyHint: 'interactive' });
        this.musicGain ??= this.context.createGain();
        this.voiceGain ??= this.context.createGain();
        this.masterGain ??= this.context.createGain();
        this.effectsGain ??= this.context.createGain();
        this.drumGain ??= this.context.createGain();
        this.limiter ??= this.context.createDynamicsCompressor();
        if (!this.isConnected)
        {
            this.musicGain.connect(this.masterGain);
            this.voiceGain.connect(this.masterGain);
            this.effectsGain.connect(this.masterGain);
            this.drumGain.connect(this.masterGain);
            this.masterGain.gain.value = 0.85;
            // 只在大音量叠加时限制峰值，避免重鼓、口令和伴奏相加削波。
            Object.entries({threshold:-2,knee:3,ratio:12,attack:.003,release:.06})
                .forEach(([name,value])=>this.limiter[name].value=value);
            this.masterGain.connect(this.limiter);
            this.limiter.connect(this.context.destination);
            this.isConnected = true;
        }
        const fileDic = { drumDong: 'drum-dong.wav', drumBang:'drum-bang.wav', error: 'error.wav', clear:'clear.wav', musicTitle:'title-loop.wav' };
        for (const level of LEVEL_LIST) fileDic[`music${level.id}`] = level.music;
        for (let number = 1; number <= 5; number++) fileDic[`number${number}`] = `number-${number}.wav`;
        for (const sampleId of VOICE_SAMPLE_IDS) fileDic[sampleId] = `${sampleId}.wav`;
        let loadedCount = 0;
        await Promise.all(Object.entries(fileDic).map(async ([name, file]) =>
        {
            // 新版音频使用修订号，避免发布更新后继续命中旧数字素材缓存。
            const response = await fetch(`./assets/audio/${file}?v=43-user-voice-samples-20261029`);
            if (!response.ok) throw new Error(`音频加载失败：${file}，请点击重试。`);
            this.bufferDic[name] = await this.context.decodeAudioData(await response.arrayBuffer());
            onProgress?.(++loadedCount / Object.keys(fileDic).length);
        }));
        this.setVolumes();
        this.isLoaded = true;
    }

    setVolumes()
    {
        if (!this.context) return;
        this.musicGain.gain.setTargetAtTime(this.settings.music / 100 * 0.58, this.context.currentTime, 0.02);
        this.voiceGain.gain.setTargetAtTime(this.settings.voice / 100 * 0.9, this.context.currentTime, 0.02);
        this.effectsGain.gain.setTargetAtTime((this.settings.effectsVolume ?? 65) / 100 * 0.65, this.context.currentTime, 0.02);
        this.drumGain.gain.setTargetAtTime((this.settings.drumVolume ?? DEFAULT_DRUM_VOLUME) / 100, this.context.currentTime, 0.02);
    }

    async unlock()
    {
        if (this.context?.state === 'suspended') await this.context.resume();
    }

    play(name, when = this.context.currentTime, gain = 1, duration)
    {
        const buffer = this.bufferDic[name];
        if (!buffer) return;
        const source = this.context.createBufferSource();
        const volume = this.context.createGain();
        source.buffer = buffer;
        source.connect(volume);
        volume.gain.value = gain;
        volume.connect(name.startsWith('music') ? this.musicGain : name.startsWith('drum') ? this.drumGain : ['error','clear'].includes(name) ? this.effectsGain : this.voiceGain);
        source.onended = () => { this.sourceSet.delete(source); volume.disconnect(); source.disconnect(); };
        this.sourceSet.add(source);
        source.voiceVolume=volume;
        if(duration===undefined)source.start(Math.max(this.context.currentTime, when));
        else source.start(Math.max(this.context.currentTime, when),0,duration);
        return source;
    }

    playDrum(beat,when,title=false)
    {
        // 正反拍使用咚、磅两种鼓，标题保持较轻的80BPM律动。
        return this.play(beat%2===0?'drumDong':'drumBang',when,title ? .38 : beat%4===0 ? 1 : .9);
    }

    playVoice(sampleId = 'V1', when = this.context.currentTime)
    {
        const start=Math.max(this.context.currentTime,when);
        const actor=sampleId[0];
        const previous=this.voiceSourceDic[actor];
        if(previous && previous.end>start+.005){
            previous.source.voiceVolume.gain.setTargetAtTime(0,start,.004);
            try{previous.source.stop(start+.02);}catch{}
        }
        const source=this.play(sampleId,when);
        if(source)this.voiceSourceDic[actor]={source,start,end:start+source.buffer.duration};
        return source;
    }

    startTitle()
    {
        if(!this.isLoaded || this.context.state!=='running' || this.playbackMode==='title')return;
        this.stop();this.playbackMode='title';
        this.titleStartTime=this.context.currentTime+.06;this.nextDrumBeat=0;
        const source=this.play('musicTitle',this.titleStartTime,.8);
        source.loop=true;source.loopStart=0;source.loopEnd=TITLE_LOOP_BEATS*TITLE_BEAT_DURATION;
        this.schedule();this.scheduleTimer=setInterval(()=>this.schedule(),30);
    }

    get titleBeat() { return Math.max(0,(this.context.currentTime-this.titleStartTime)/TITLE_BEAT_DURATION); }

    finish()
    {
        if(this.playbackMode==='results')return;
        // 组尾V3是完整两拍音：结算停止伴奏，但保留已发出的尾音，再播放通关声。
        const lastVoice=this.voiceSourceDic.V;
        const tail=lastVoice && lastVoice.start<=this.context.currentTime && lastVoice.end>this.context.currentTime?lastVoice:null;
        if(tail)this.sourceSet.delete(tail.source);
        this.stop();this.playbackMode='results';
        if(tail)this.sourceSet.add(tail.source);
        this.play('clear',tail?.end??this.context.currentTime);
    }

    playError()
    {
        if (this.context.currentTime - (this.lastErrorTime ?? -100) < 0.12) return;
        this.lastErrorTime = this.context.currentTime;
        return this.play('error');
    }

    start(levelId = 1, characterId = 'cow')
    {
        this.stop();
        this.playbackMode='game';
        this.chart = createLevelChart(levelId);
        this.characterId = characterId;
        this.startTime = this.context.currentTime + 2;
        this.nextNoteIndex = 0;
        this.nextAnnouncementIndex = 0;
        this.nextDrumBeat = 0;
        this.lastErrorTime = -100;
        // 同一音频时钟限制伴奏终点，编码器填充不会在结算后留下尾音。
        this.play(`music${this.chart.id}`, this.startTime,1,this.chart.duration);
        this.schedule();
        this.scheduleTimer = setInterval(() => this.schedule(), 30);
    }

    schedule()
    {
        const horizon = this.context.currentTime + 0.16;
        if(this.playbackMode==='title'){
            while(this.titleStartTime+this.nextDrumBeat*TITLE_BEAT_DURATION<=horizon){
                const beat=this.nextDrumBeat++;
                const when=this.titleStartTime+beat*TITLE_BEAT_DURATION;
                if(when>=this.context.currentTime-.04)this.playDrum(beat,when,true);
            }
            return;
        }
        if(this.playbackMode!=='game')return;
        while (this.nextDrumBeat < this.chart.totalBeats)
        {
            const beat = this.nextDrumBeat;
            const when = this.startTime + beat * BEAT_DURATION;
            if (when > horizon) break;
            this.nextDrumBeat++;
            if (when >= this.context.currentTime - .04) this.playDrum(beat,when);
        }
        while (this.nextAnnouncementIndex < this.chart.announcements.length)
        {
            const announcement = this.chart.announcements[this.nextAnnouncementIndex];
            const when = this.startTime + announcement.beat * BEAT_DURATION;
            if (when > horizon) break;
            this.nextAnnouncementIndex++;
            if (when >= this.context.currentTime - .04) this.play(`number${announcement.count}`,when,1);
        }
        while (this.nextNoteIndex < this.chart.notes.length)
        {
            const note = this.chart.notes[this.nextNoteIndex];
            const when = this.startTime + note.beat * BEAT_DURATION;
            if (when > horizon) break;
            this.nextNoteIndex++;
            if (when >= this.context.currentTime - 0.04)
            {
                if (note.actor === 2)
                {
                    if (getAutoState(this.characterId,note.beat*BEAT_DURATION).active) this.playVoice(note.voiceSample,when);
                }
                else this.playVoice(note.voiceSample, when);
            }
        }
    }

    get songTime() { return this.context.currentTime - this.startTime; }
    async pause() { await this.context.suspend(); }
    async resume() { await this.context.resume(); }

    stop()
    {
        clearInterval(this.scheduleTimer);
        for (const source of this.sourceSet) { try { source.stop(); } catch {} }
        this.sourceSet.clear();
        this.voiceSourceDic={};
        this.playbackMode='stopped';
    }
}
