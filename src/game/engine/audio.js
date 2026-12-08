/**
 * Procedural Web Audio synthesizer for responsive multi-channel sound effects.
 * Respects user master volume and Mute [M] settings.
 */

class SoundEngine {
  constructor() {
    this.ctx = null;
    this.muted = false;
    this.masterVolume = 0.75;
  }

  ensureContext() {
    if (this.muted || this.masterVolume <= 0.01) return null;
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return null;
      try {
        this.ctx = new AudioCtx();
      } catch {
        return null;
      }
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  setMasterVolume(vol) {
    this.masterVolume = Math.max(0, Math.min(1, vol));
  }

  setMuted(muted) {
    this.muted = Boolean(muted);
  }

  isMuted() {
    return this.muted;
  }

  toggleMute() {
    this.muted = !this.muted;
    return this.muted;
  }

  playTone(freq, duration, type, volume, freqEnd) {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const scaledVol = Math.max(0.002, volume * this.masterVolume);
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    const jitter = 0.94 + Math.random() * 0.12;
    osc.type = type;
    osc.frequency.setValueAtTime(freq * jitter, now);
    if (freqEnd !== undefined) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(30, freqEnd * jitter), now + duration);
    }
    gain.gain.setValueAtTime(scaledVol, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration);
  }

  playFootstep(loud) {
    this.playTone(loud ? 160 : 110, 0.055, 'triangle', loud ? 0.07 : 0.03, 60);
  }

  playCreak() {
    this.playTone(340, 0.16, 'sawtooth', 0.06, 210);
  }

  playGlassBreak() {
    this.playNoiseBurst(0.34, 0.18, 3200, 'highpass');
    this.playTone(1850, 0.16, 'square', 0.07, 620);
    setTimeout(() => this.playTone(1180, 0.2, 'triangle', 0.05, 340), 55);
  }

  playPinHit() {
    this.playTone(620, 0.08, 'sine', 0.12, 880);
  }

  playPinClear() {
    this.playTone(540, 0.12, 'triangle', 0.12, 1080);
    setTimeout(() => this.playTone(810, 0.16, 'sine', 0.12, 1240), 75);
  }

  playPinMiss() {
    this.playTone(210, 0.14, 'sawtooth', 0.12, 120);
  }

  playAlarm() {
    this.playTone(720, 0.18, 'square', 0.09, 520);
    setTimeout(() => this.playTone(520, 0.22, 'square', 0.09, 760), 180);
  }

  playGadget(kind) {
    if (kind === 'decoy') {
      this.playTone(980, 0.06, 'square', 0.08, 720);
    } else if (kind === 'emp') {
      this.playTone(580, 0.26, 'sawtooth', 0.11, 90);
    } else if (kind === 'smoke') {
      this.playTone(240, 0.28, 'triangle', 0.08, 120);
    } else if (kind === 'dart') {
      this.playTone(1100, 0.07, 'sine', 0.08, 420);
    } else {
      this.playTone(140, 0.34, 'sawtooth', 0.18, 38);
    }
  }

  playNoiseBurst(duration, volume, filterFreq, filterType = 'bandpass') {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const scaledVol = Math.max(0.002, volume * this.masterVolume);
    const frameCount = Math.max(128, Math.floor(ctx.sampleRate * duration));
    const buffer = ctx.createBuffer(1, frameCount, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < frameCount; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    const src = ctx.createBufferSource();
    src.buffer = buffer;
    const filter = ctx.createBiquadFilter();
    filter.type = filterType;
    filter.frequency.setValueAtTime(filterFreq, ctx.currentTime);
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(scaledVol, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + duration);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    src.start(ctx.currentTime);
    src.stop(ctx.currentTime + duration);
  }

  playDoor(opening) {
    if (opening) {
      this.playTone(195, 0.11, 'triangle', 0.055, 290);
      this.playNoiseBurst(0.04, 0.03, 750, 'bandpass');
    } else {
      this.playTone(175, 0.08, 'triangle', 0.055, 92);
      setTimeout(() => this.playTone(420, 0.035, 'square', 0.035, 240), 35);
    }
  }

  playVanEngine(phase) {
    if (phase === 'arrive') {
      this.playTone(115, 0.7, 'sawtooth', 0.06, 56);
      this.playNoiseBurst(0.5, 0.05, 360, 'lowpass');
      setTimeout(() => this.playTone(540, 0.12, 'sine', 0.03, 380), 850);
    } else {
      this.playTone(62, 0.55, 'sawtooth', 0.08, 175);
      this.playNoiseBurst(0.32, 0.09, 1100, 'bandpass');
      setTimeout(() => this.playTone(140, 0.75, 'sawtooth', 0.06, 220), 420);
    }
  }

  playPunch() {
    this.playTone(155, 0.095, 'triangle', 0.16, 44);
    this.playTone(92, 0.075, 'sine', 0.15, 38);
    this.playNoiseBurst(0.06, 0.09, 320, 'lowpass');
  }

  playKnifeStab() {
    this.playTone(2250, 0.075, 'sawtooth', 0.09, 380);
    this.playTone(3100, 0.05, 'triangle', 0.06, 1250);
    this.playNoiseBurst(0.065, 0.1, 3600, 'highpass');
  }

  playStrike() {
    this.playPunch();
  }

  playHolster(drawn) {
    this.playTone(drawn ? 360 : 280, 0.06, 'triangle', 0.08, drawn ? 540 : 190);
  }

  playSlowTime() {
    this.playTone(520, 0.28, 'sine', 0.12, 180);
  }

  playGunshot(suppressed) {
    if (suppressed) {
      this.playTone(680, 0.055, 'triangle', 0.09, 185);
      this.playNoiseBurst(0.05, 0.07, 1900, 'bandpass');
    } else {
      this.playTone(960, 0.06, 'sawtooth', 0.14, 140);
      this.playTone(165, 0.16, 'square', 0.16, 36);
      this.playNoiseBurst(0.1, 0.17, 1250, 'bandpass');
    }
  }

  playReload() {
    this.playTone(420, 0.05, 'square', 0.07, 560);
    setTimeout(() => this.playTone(640, 0.06, 'triangle', 0.08, 820), 90);
  }

  playDryFire() {
    this.playTone(920, 0.032, 'square', 0.09, 520);
  }

  playHideToggle(entering) {
    this.playTone(entering ? 240 : 300, 0.08, 'triangle', 0.06, entering ? 140 : 380);
  }

  playWhistle() {
    this.playTone(880, 0.11, 'sine', 0.08, 1180);
    setTimeout(() => this.playTone(1160, 0.12, 'sine', 0.07, 940), 95);
  }

  playCoinPickup() {
    this.playTone(920, 0.06, 'sine', 0.09, 1280);
  }

  playHitPlayer() {
    this.playTone(180, 0.16, 'sawtooth', 0.15, 70);
  }

  playLoot() {
    this.playTone(660, 0.09, 'triangle', 0.12, 990);
    setTimeout(() => this.playTone(990, 0.14, 'triangle', 0.11, 1320), 70);
  }

  playVictory() {
    const notes = [523, 659, 784, 1046];
    notes.forEach((n, idx) => {
      setTimeout(() => this.playTone(n, 0.18, 'triangle', 0.12, n * 1.03), idx * 95);
    });
  }

  playDefeat() {
    const notes = [360, 310, 240, 175];
    notes.forEach((n, idx) => {
      setTimeout(() => this.playTone(n, 0.2, 'sawtooth', 0.1, n * 0.9), idx * 110);
    });
  }
}

export const soundEngine = new SoundEngine();
