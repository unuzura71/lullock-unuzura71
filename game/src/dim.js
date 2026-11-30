// The night, in four stages: warm dusk, deepening dusk, starlit dark, near-sleep.
// `progress` runs 0..3 (one step per settled piece of the moon ring); every colour
// is lerped between the stages so the dimming is smooth, never a jump.
export const STAGES = 4;

const STOPS = [
  {
    skyTop: [232, 180, 138],
    skyBottom: [242, 211, 167],
    hillFar: [154, 127, 142],
    hillNear: [110, 85, 112],
    moonFace: [247, 232, 200],
    moonBand: [214, 186, 138],
    starAlpha: 0.0,
    glowAlpha: 0.5,
    text: [74, 52, 68],
    hint: [96, 72, 86],
  },
  {
    skyTop: [185, 138, 158],
    skyBottom: [217, 168, 160],
    hillFar: [125, 104, 132],
    hillNear: [92, 72, 102],
    moonFace: [242, 223, 174],
    moonBand: [206, 172, 120],
    starAlpha: 0.35,
    glowAlpha: 0.42,
    text: [88, 62, 78],
    hint: [110, 86, 100],
  },
  {
    skyTop: [109, 90, 138],
    skyBottom: [138, 111, 150],
    hillFar: [84, 71, 110],
    hillNear: [65, 54, 90],
    moonFace: [232, 209, 147],
    moonBand: [196, 158, 104],
    starAlpha: 0.7,
    glowAlpha: 0.34,
    text: [226, 214, 232],
    hint: [196, 182, 208],
  },
  {
    skyTop: [36, 29, 61],
    skyBottom: [58, 47, 92],
    hillFar: [44, 35, 71],
    hillNear: [31, 24, 54],
    moonFace: [217, 193, 132],
    moonBand: [180, 146, 96],
    starAlpha: 1.0,
    glowAlpha: 0.26,
    text: [232, 220, 242],
    hint: [188, 176, 208],
  },
];

function lerp(a, b, t) {
  return a + (b - a) * t;
}

function lerpColor(a, b, t) {
  return `rgb(${Math.round(lerp(a[0], b[0], t))}, ${Math.round(lerp(a[1], b[1], t))}, ${Math.round(lerp(a[2], b[2], t))})`;
}

/** The full palette at a fractional `progress` (0 = bright dusk, 3 = near sleep). */
export function paletteAt(progress) {
  const clamped = Math.max(0, Math.min(STAGES - 1, progress));
  const i = Math.min(STAGES - 2, Math.floor(clamped));
  const t = clamped - i;
  const a = STOPS[i];
  const b = STOPS[i + 1];
  return {
    skyTop: lerpColor(a.skyTop, b.skyTop, t),
    skyBottom: lerpColor(a.skyBottom, b.skyBottom, t),
    hillFar: lerpColor(a.hillFar, b.hillFar, t),
    hillNear: lerpColor(a.hillNear, b.hillNear, t),
    moonFace: lerpColor(a.moonFace, b.moonFace, t),
    moonBand: lerpColor(a.moonBand, b.moonBand, t),
    starAlpha: lerp(a.starAlpha, b.starAlpha, t),
    glowAlpha: lerp(a.glowAlpha, b.glowAlpha, t),
    text: lerpColor(a.text, b.text, t),
    hint: lerpColor(a.hint, b.hint, t),
  };
}

/** How quiet the sound is at a fractional `progress`: 1 = full hush, 0 = evening volume. */
export function quietAt(progress) {
  return Math.max(0, Math.min(1, progress / (STAGES - 1)));
}
