// The puzzle: one ring of eight moon wedges that the player turns slowly until
// its painted bands line up into whole circles. Each settle dims the night one
// step; after three settles the session hands over to the breathing cue.
export const WEDGE_COUNT = 8;
export const WEDGE_DEGREES = 360 / WEDGE_COUNT;
export const SETTLES_TO_SLEEP = 3;
export const SNAP_WINDOW_DEGREES = 7;

/** The ring's starting offset for each round: the piece is never already lined up. */
const SCRAMBLE = [16, -22, 10];

const SNAP_SECONDS = 1.4;
const DRIFT_SECONDS = 2.5;
const PAUSE_AFTER_SETTLE_SECONDS = 1.6;

function easeInOut(t) {
  return t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
}

function shortestDelta(from, to) {
  let d = (to - from) % 360;
  if (d > 180) d -= 360;
  if (d < -180) d += 360;
  return d;
}

export class MoonRing {
  constructor(onSettle) {
    this.onSettle = onSettle;
    this.reset();
  }

  reset() {
    this.angle = SCRAMBLE[0];
    this.settles = 0;
    this.progress = 0;
    this.progressTarget = 0;
    this.phase = 'play';
    this.snapping = null;
    this.drifting = null;
    this.pauseLeft = 0;
    this.breathTimer = 0;
  }

  /** Put the ring in a fixed state (used by the screenshot scenes). */
  stage(settles, angle, phase) {
    this.settles = settles;
    this.progress = settles;
    this.progressTarget = settles;
    this.angle = angle;
    this.phase = phase;
    this.snapping = null;
    this.drifting = null;
    this.pauseLeft = 0;
    this.breathTimer = 0;
  }

  /** Turn the ring by `delta` degrees (drag or arrow keys). Slow by design. */
  turn(delta) {
    if (this.phase !== 'play' || this.snapping || this.drifting) return;
    this.angle = (this.angle + delta) % 360;
  }

  /** The player let go: if the ring is near its one upright alignment, ease it home. */
  release() {
    if (this.phase !== 'play' || this.snapping || this.drifting) return;
    if (Math.abs(shortestDelta(this.angle, 0)) <= SNAP_WINDOW_DEGREES) {
      this.snapping = { from: this.angle, to: 0, t: 0 };
    }
  }

  /** The one upright alignment, in degrees, for the guide marker. */
  nearestSnap() {
    return 0;
  }

  update(dt) {
    // The dimming follows the settles slowly, over about four seconds a step.
    if (this.progress !== this.progressTarget) {
      const step = dt / 4;
      this.progress += Math.sign(this.progressTarget - this.progress) * Math.min(step, Math.abs(this.progressTarget - this.progress));
    }
    if (this.snapping) {
      const s = this.snapping;
      s.t += dt / SNAP_SECONDS;
      const e = easeInOut(Math.min(1, s.t));
      this.angle = s.from + shortestDelta(s.from, s.to) * e;
      if (s.t >= 1) {
        this.angle = s.to;
        this.snapping = null;
        this.settle();
      }
      return;
    }
    if (this.drifting) {
      const d = this.drifting;
      d.t += dt / DRIFT_SECONDS;
      const e = easeInOut(Math.min(1, d.t));
      this.angle = d.from + shortestDelta(d.from, d.to) * e;
      if (d.t >= 1) {
        this.angle = d.to;
        this.drifting = null;
      }
      return;
    }
    if (this.pauseLeft > 0) {
      this.pauseLeft -= dt;
      if (this.pauseLeft <= 0 && this.settles >= SETTLES_TO_SLEEP) {
        this.phase = 'breath';
        this.breathTimer = 0;
      }
    }
  }

  settle() {
    this.settles += 1;
    this.progressTarget = this.settles;
    this.onSettle(this.settles);
    if (this.settles < SETTLES_TO_SLEEP) {
      this.drifting = { from: this.angle, to: SCRAMBLE[this.settles], t: 0 };
    } else {
      this.pauseLeft = PAUSE_AFTER_SETTLE_SECONDS;
    }
  }
}
