// The closing breathing cue: three slow breaths, five seconds in and five out,
// a soft circle that grows and shrinks with the breath, then a quiet goodnight.
export const BREATH_IN_SECONDS = 5;
export const BREATH_OUT_SECONDS = 5;
export const BREATH_CYCLES = 3;

const CYCLE_SECONDS = BREATH_IN_SECONDS + BREATH_OUT_SECONDS;

export class BreathCue {
  constructor() {
    this.reset();
  }

  reset() {
    this.elapsed = 0;
    this.done = false;
  }

  update(dt) {
    if (this.done) return;
    this.elapsed += dt;
    if (this.elapsed >= CYCLE_SECONDS * BREATH_CYCLES) {
      this.elapsed = CYCLE_SECONDS * BREATH_CYCLES;
      this.done = true;
    }
  }

  /** 0..1 through the current breath: 0 = empty lungs, 1 = full. */
  fullness() {
    const inCycle = this.elapsed % CYCLE_SECONDS;
    if (inCycle < BREATH_IN_SECONDS) {
      const t = inCycle / BREATH_IN_SECONDS;
      return t * t * (3 - 2 * t);
    }
    const t = (inCycle - BREATH_IN_SECONDS) / BREATH_OUT_SECONDS;
    const e = t * t * (3 - 2 * t);
    return 1 - e;
  }

  breathingIn() {
    return (this.elapsed % CYCLE_SECONDS) < BREATH_IN_SECONDS;
  }

  breathNumber() {
    return Math.min(BREATH_CYCLES, Math.floor(this.elapsed / CYCLE_SECONDS) + 1);
  }
}
