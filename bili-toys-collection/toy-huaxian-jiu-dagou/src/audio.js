import { ASSETS, AUDIO, CHARACTERS } from './config/game.js';
export class VoicePlayer {
  constructor() { this.context = null; this.buffers = new Map(); this.active = null; this.paused = false; this.lastVoice = null; }
  unlock() {
    try {
      if (!this.context) {
        const AudioContext = globalThis.AudioContext || globalThis.webkitAudioContext;
        if (!AudioContext) return;
        this.context = new AudioContext();
        this.gain = this.context.createGain(); this.gain.gain.value = AUDIO.volume; this.gain.connect(this.context.destination);
        this.ready = Promise.allSettled(Object.entries(ASSETS.audio).filter(([, path]) => path).map(async ([key, path]) => {
          const response = await fetch(path); if (!response.ok) throw new Error('audio_load');
          const buffer = await this.context.decodeAudioData(await response.arrayBuffer()); this.buffers.set(key, buffer);
        }));
      }
      if (!this.paused) this.context.resume().catch(() => {});
    } catch { /* Audio failure never stops the game. */ }
  }
  play(name, speed = 1) {
    const buffer = this.buffers.get(name);
    if (!buffer || !this.context || this.context.state !== 'running' || this.paused) return false;
    this.stop();
    const source = this.context.createBufferSource(); source.buffer = buffer; source.playbackRate.value = AUDIO.followSpeed ? speed : 1;
    source.connect(this.gain); source.onended = () => { if (this.active === source) this.active = null; source.disconnect(); };
    source.start(); this.active = source; this.lastVoice = name; return true;
  }
  bark(character, speed) { return this.play((CHARACTERS.find(c => c.id === character) || CHARACTERS[0]).voice, speed); }
  setSpeed(speed) { if (this.active && AUDIO.followSpeed) this.active.playbackRate.setValueAtTime(speed, this.context.currentTime); }
  pause() { this.paused = true; this.context?.suspend().catch(() => {}); }
  resume() { this.paused = false; this.unlock(); }
  stop() { if (this.active) { try { this.active.stop(); } catch {} this.active = null; } }
}

// Background music is independent of voice playback and simulation speed.
export class MusicPlayer {
  constructor() {
    this.unlocked = false;
    this.element = new Audio(ASSETS.bgm);
    this.element.loop = true;
    this.element.preload = 'none';
    this.element.volume = AUDIO.musicVolume;
  }
  unlock() { this.unlocked = true; }
  sync(enabled, paused) {
    if (!this.unlocked || !enabled || paused) { this.element.pause(); return; }
    if (this.element.paused) this.element.play().catch(() => {});
  }
  pause() { this.element.pause(); }
}
