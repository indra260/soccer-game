// Synthesized match-day sound: whistle, kicks, post clang and a crowd bed.
// Everything is WebAudio oscillators and filtered noise — no audio files.

export class MatchAudio {
  constructor() {
    this.ctx = null;
    this.muted = false;
    this.crowdGain = null;
  }

  ensure() {
    if (this.ctx || typeof window === 'undefined') return;
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    this.ctx = new AC();
    this.master = this.ctx.createGain();
    this.master.gain.value = 0.5;
    this.master.connect(this.ctx.destination);
    this.startCrowd();
  }

  toggleMute() {
    this.muted = !this.muted;
    if (this.master) this.master.gain.value = this.muted ? 0 : 0.5;
    return this.muted;
  }

  noiseBuffer(seconds) {
    const rate = this.ctx.sampleRate;
    const buffer = this.ctx.createBuffer(1, Math.floor(rate * seconds), rate);
    const data = buffer.getChannelData(0);
    let last = 0;
    for (let i = 0; i < data.length; i++) {
      const white = Math.random() * 2 - 1;
      last = last * 0.72 + white * 0.28; // soften into a crowd-like wash
      data[i] = last * 1.6;
    }
    return buffer;
  }

  startCrowd() {
    const source = this.ctx.createBufferSource();
    source.buffer = this.noiseBuffer(4);
    source.loop = true;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = 520;
    filter.Q.value = 0.55;
    this.crowdGain = this.ctx.createGain();
    this.crowdGain.gain.value = 0.045;
    source.connect(filter).connect(this.crowdGain).connect(this.master);
    source.start();
  }

  crowdSwell(strength = 1) {
    if (!this.ctx || !this.crowdGain) return;
    const now = this.ctx.currentTime;
    const gain = this.crowdGain.gain;
    gain.cancelScheduledValues(now);
    gain.setValueAtTime(gain.value, now);
    gain.linearRampToValueAtTime(0.045 + 0.24 * strength, now + 0.18);
    gain.exponentialRampToValueAtTime(0.05, now + 2.6);
  }

  tone(freq, seconds, type = 'sine', volume = 0.2, slideTo = null) {
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, now + seconds);
    gain.gain.setValueAtTime(volume, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + seconds);
    osc.connect(gain).connect(this.master);
    osc.start(now);
    osc.stop(now + seconds + 0.02);
  }

  thump(volume = 0.3, freq = 110) {
    this.tone(freq, 0.14, 'sine', volume, 42);
  }

  kick(power = 0.5) {
    this.thump(0.16 + power * 0.3, 96 + power * 60);
  }

  pass() {
    this.thump(0.14, 130);
  }

  tackle() {
    this.thump(0.22, 76);
    this.tone(210, 0.08, 'triangle', 0.08, 120);
  }

  post() {
    this.tone(1244, 0.55, 'triangle', 0.16);
    this.tone(1866, 0.34, 'sine', 0.07);
  }

  whistle(blasts = 1) {
    if (!this.ctx) return;
    for (let i = 0; i < blasts; i++) {
      const start = this.ctx.currentTime + i * 0.34;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      const lfo = this.ctx.createOscillator();
      const lfoGain = this.ctx.createGain();
      osc.type = 'square';
      osc.frequency.value = 2350;
      lfo.frequency.value = 38;
      lfoGain.gain.value = 420;
      lfo.connect(lfoGain).connect(osc.frequency);
      const dur = blasts > 1 && i === blasts - 1 ? 0.62 : 0.22;
      gain.gain.setValueAtTime(0.0001, start);
      gain.gain.exponentialRampToValueAtTime(0.055, start + 0.02);
      gain.gain.setValueAtTime(0.055, start + dur - 0.03);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + dur);
      osc.connect(gain).connect(this.master);
      osc.start(start);
      lfo.start(start);
      osc.stop(start + dur + 0.02);
      lfo.stop(start + dur + 0.02);
    }
  }

  goalHorn() {
    this.crowdSwell(1);
    this.tone(392, 0.5, 'sawtooth', 0.05);
    this.tone(523, 0.7, 'sawtooth', 0.05);
    this.tone(659, 0.95, 'sawtooth', 0.045);
  }

  crowdOoh() {
    // A rising-then-falling wash for a near miss.
    this.crowdSwell(0.4);
    this.tone(320, 0.5, 'sine', 0.035, 210);
  }

  uiClick() {
    this.tone(660, 0.07, 'triangle', 0.09, 880);
  }
}
