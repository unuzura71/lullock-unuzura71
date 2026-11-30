// Gentle sound, made in the page with WebAudio: a low warm pad that hums under
// the session and a soft bell each time the moon settles. No audio files, no
// network. Nothing plays until the player first touches the game, and the pad
// gets quieter with every settle.
export class LullSound {
  constructor() {
    this.ctx = null;
    this.padGain = null;
    this.muted = false;
    this.quiet = 0;
  }

  /** Start the pad. Called on the first pointer or key press, never before. */
  ensure() {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') this.ctx.resume();
      return;
    }
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    this.ctx = new AudioCtx();
    const pad = this.ctx.createGain();
    pad.gain.value = 0;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 620;
    filter.connect(pad);
    pad.connect(this.ctx.destination);
    this.padGain = pad;
    // Two slow sines a fifth apart, detuned a hair so the hum breathes.
    for (const [freq, detune] of [[174, -4], [261, 3]]) {
      const osc = this.ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.value = freq;
      osc.detune.value = detune;
      osc.connect(filter);
      osc.start();
    }
    pad.gain.linearRampToValueAtTime(this.padLevel(), this.ctx.currentTime + 3);
  }

  padLevel() {
    if (this.muted) return 0;
    return 0.055 * (1 - this.quiet * 0.75);
  }

  /** 0 = evening volume, 1 = fully hushed. */
  setQuiet(quiet) {
    this.quiet = Math.max(0, Math.min(1, quiet));
    if (this.padGain && this.ctx) {
      this.padGain.gain.linearRampToValueAtTime(this.padLevel(), this.ctx.currentTime + 2);
    }
  }

  toggleMute() {
    this.muted = !this.muted;
    if (this.padGain && this.ctx) {
      this.padGain.gain.linearRampToValueAtTime(this.padLevel(), this.ctx.currentTime + 0.5);
    }
    return this.muted;
  }

  /** One soft bell, two notes a fifth apart, fading over a few seconds. */
  chime() {
    if (!this.ctx || this.muted) return;
    const now = this.ctx.currentTime;
    const level = 0.16 * (1 - this.quiet * 0.5);
    for (const [freq, delay] of [[523.25, 0], [783.99, 0.18]]) {
      const osc = this.ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.value = freq;
      const gain = this.ctx.createGain();
      gain.gain.setValueAtTime(0, now + delay);
      gain.gain.linearRampToValueAtTime(level, now + delay + 0.03);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + delay + 2.8);
      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(now + delay);
      osc.stop(now + delay + 3);
    }
  }
}
