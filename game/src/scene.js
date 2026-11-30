// Everything the eye sees: dusk sky, stars, hills, the moon ring with its painted
// face, fireflies, and the quiet words on screen. All art is drawn in code —
// soft shapes and a low-contrast palette that stays readable as it darkens.
import { paletteAt } from './dim.js';
import { WEDGE_COUNT, WEDGE_DEGREES, SETTLES_TO_SLEEP } from './puzzle.js';

export const VIEW_W = 1280;
export const VIEW_H = 800;
const MOON_X = 640;
const MOON_Y = 305;
const MOON_INNER_R = 112;
const MOON_OUTER_R = 165;
const MOON_RIM_R = 186;

const STAGE_WORDS = [
  'turn the moon slowly, until it settles',
  'the sky deepens…',
  'the stars come out…',
  'almost asleep…',
];

function mulberry32(seed) {
  let a = seed;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Fixed starfield and fireflies, so every run and every screenshot matches.
const rng = mulberry32(11);
const STARS = Array.from({ length: 90 }, () => ({
  x: rng() * VIEW_W,
  y: rng() * 520,
  r: 0.6 + rng() * 1.3,
  twinkle: rng() * Math.PI * 2,
}));
const FIREFLIES = Array.from({ length: 14 }, () => ({
  x: 80 + rng() * (VIEW_W - 160),
  y: 580 + rng() * 170,
  r: 1.6 + rng() * 1.6,
  phase: rng() * Math.PI * 2,
  speed: 0.25 + rng() * 0.35,
}));

function drawSky(ctx, palette) {
  const g = ctx.createLinearGradient(0, 0, 0, VIEW_H);
  g.addColorStop(0, palette.skyTop);
  g.addColorStop(1, palette.skyBottom);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
}

function drawStars(ctx, palette, time) {
  if (palette.starAlpha <= 0.01) return;
  ctx.save();
  for (const s of STARS) {
    const tw = 0.75 + 0.25 * Math.sin(time * 0.7 + s.twinkle);
    ctx.globalAlpha = palette.starAlpha * tw;
    ctx.fillStyle = '#f5ecd2';
    ctx.beginPath();
    ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawHills(ctx, palette) {
  ctx.fillStyle = palette.hillFar;
  ctx.beginPath();
  ctx.moveTo(0, 640);
  ctx.bezierCurveTo(220, 585, 420, 615, 640, 600);
  ctx.bezierCurveTo(860, 585, 1060, 620, 1280, 590);
  ctx.lineTo(1280, 800);
  ctx.lineTo(0, 800);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = palette.hillNear;
  ctx.beginPath();
  ctx.moveTo(0, 710);
  ctx.bezierCurveTo(260, 660, 480, 700, 700, 685);
  ctx.bezierCurveTo(920, 670, 1100, 705, 1280, 680);
  ctx.lineTo(1280, 800);
  ctx.lineTo(0, 800);
  ctx.closePath();
  ctx.fill();
}

function drawFireflies(ctx, progress, time) {
  const alpha = Math.max(0, (progress - 1) / 2) * 0.7;
  if (alpha <= 0.01) return;
  ctx.save();
  for (const f of FIREFLIES) {
    const x = f.x + Math.sin(time * f.speed + f.phase) * 26;
    const y = f.y + Math.cos(time * f.speed * 0.8 + f.phase) * 12;
    const glow = 0.5 + 0.5 * Math.sin(time * 1.4 + f.phase * 3);
    ctx.globalAlpha = alpha * glow;
    ctx.fillStyle = '#e8d98a';
    ctx.beginPath();
    ctx.arc(x, y, f.r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function fourPointStar(ctx, x, y, r, color) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(x, y - r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.quadraticCurveTo(x, y, x, y + r);
  ctx.quadraticCurveTo(x, y, x - r, y);
  ctx.quadraticCurveTo(x, y, x, y - r);
  ctx.fill();
}

/** The moon: a soft disc with a painted face, ringed by eight turning wedges. */
function drawMoon(ctx, palette, angleDeg, time) {
  const angle = (angleDeg * Math.PI) / 180;
  ctx.save();
  // Warm glow behind the moon, fading as the night deepens.
  const glow = ctx.createRadialGradient(MOON_X, MOON_Y, 60, MOON_X, MOON_Y, 300);
  glow.addColorStop(0, `rgba(247, 232, 200, ${palette.glowAlpha * 0.55})`);
  glow.addColorStop(1, 'rgba(247, 232, 200, 0)');
  ctx.fillStyle = glow;
  ctx.fillRect(MOON_X - 300, MOON_Y - 300, 600, 600);

  // The guide diamond, fixed at the top of the rim: line the star up with it.
  ctx.strokeStyle = palette.text;
  ctx.globalAlpha = 0.55;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.arc(MOON_X, MOON_Y, MOON_RIM_R, 0, Math.PI * 2);
  ctx.stroke();
  ctx.globalAlpha = 0.8;
  fourPointStar(ctx, MOON_X, MOON_Y - MOON_RIM_R, 7, palette.text);
  ctx.globalAlpha = 1;

  ctx.translate(MOON_X, MOON_Y);
  ctx.rotate(angle);
  // Inner disc with its painted face.
  ctx.fillStyle = palette.moonFace;
  ctx.beginPath();
  ctx.arc(0, 0, MOON_INNER_R, 0, Math.PI * 2);
  ctx.fill();
  // A soft shadow-bite, like a crescent leaning across the face.
  ctx.fillStyle = 'rgba(96, 74, 112, 0.16)';
  ctx.beginPath();
  ctx.arc(42, -30, 88, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = palette.moonFace;
  ctx.beginPath();
  ctx.arc(18, -8, 82, 0, Math.PI * 2);
  ctx.fill();
  // Craters, soft and low contrast.
  ctx.fillStyle = palette.moonBand;
  ctx.globalAlpha = 0.5;
  for (const [cx, cy, cr] of [[-42, 28, 14], [12, 56, 9], [56, 12, 11], [-8, -52, 7]]) {
    ctx.beginPath();
    ctx.arc(cx, cy, cr, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  // The little star at the top of the face: the mark to line up with the diamond.
  fourPointStar(ctx, 0, -92, 9, '#c9a86a');
  // The ring of eight wedges, turning with the face.
  for (let i = 0; i < WEDGE_COUNT; i += 1) {
    const a0 = ((i * WEDGE_DEGREES + 1.2) * Math.PI) / 180 - Math.PI / 2;
    const a1 = (((i + 1) * WEDGE_DEGREES - 1.2) * Math.PI) / 180 - Math.PI / 2;
    ctx.fillStyle = i % 2 === 0 ? palette.moonFace : palette.moonBand;
    ctx.globalAlpha = i % 2 === 0 ? 0.92 : 0.38;
    ctx.beginPath();
    ctx.arc(0, 0, MOON_OUTER_R, a0, a1);
    ctx.arc(0, 0, MOON_INNER_R, a1, a0, true);
    ctx.closePath();
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  ctx.strokeStyle = palette.moonBand;
  ctx.globalAlpha = 0.6;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.arc(0, 0, MOON_INNER_R, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(0, 0, MOON_OUTER_R, 0, Math.PI * 2);
  ctx.stroke();
  ctx.globalAlpha = 1;
  ctx.restore();
}

function drawWords(ctx, palette, lines) {
  ctx.save();
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  ctx.fillStyle = palette.text;
  ctx.font = '44px Georgia, "Times New Roman", serif';
  try {
    ctx.letterSpacing = '8px';
  } catch {
    /* older canvas: no letter spacing, the words still read */
  }
  ctx.fillText('Lullock', 64, 82);
  try {
    ctx.letterSpacing = '0px';
  } catch {
    /* ignore */
  }
  ctx.font = 'italic 21px Georgia, "Times New Roman", serif';
  ctx.fillStyle = palette.hint;
  ctx.fillText(lines.subtitle, 66, 116);
  ctx.restore();
}

function drawSettleDots(ctx, settles) {
  // The dots sit on the dark hills at every stage, so they are always a soft cream.
  ctx.save();
  const y = 748;
  for (let i = 0; i < SETTLES_TO_SLEEP; i += 1) {
    const x = VIEW_W / 2 + (i - 1) * 34;
    ctx.beginPath();
    ctx.arc(x, y, 6, 0, Math.PI * 2);
    if (i < settles) {
      ctx.fillStyle = 'rgba(245, 234, 210, 0.9)';
      ctx.fill();
    } else {
      ctx.strokeStyle = 'rgba(245, 234, 210, 0.55)';
      ctx.lineWidth = 1.5;
      ctx.stroke();
    }
  }
  ctx.restore();
}

function drawHint(ctx, text) {
  // Same: the hint sits on the dark hills, so it is always a soft cream.
  ctx.save();
  ctx.textAlign = 'center';
  ctx.font = '17px Georgia, "Times New Roman", serif';
  ctx.fillStyle = 'rgba(245, 234, 210, 0.8)';
  ctx.fillText(text, VIEW_W / 2, 700);
  ctx.restore();
}

/** The breathing circle and its words, drawn over a moon faded almost to sleep. */
function drawBreath(ctx, palette, breath, time) {
  const full = breath.fullness();
  const r = 74 + full * 82;
  const cx = VIEW_W / 2;
  const cy = 380;
  ctx.save();
  ctx.globalAlpha = 0.16 + full * 0.1;
  ctx.fillStyle = palette.moonFace;
  ctx.beginPath();
  ctx.arc(cx, cy, r + 26, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalAlpha = 0.9;
  ctx.strokeStyle = palette.text;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = palette.text;
  ctx.textAlign = 'center';
  if (breath.done) {
    ctx.font = '52px Georgia, "Times New Roman", serif';
    ctx.fillText('goodnight.', cx, cy + 18);
    ctx.font = 'italic 20px Georgia, "Times New Roman", serif';
    ctx.fillStyle = palette.hint;
    ctx.fillText('press R to begin again', cx, cy + 62);
  } else {
    ctx.font = '40px Georgia, "Times New Roman", serif';
    ctx.shadowColor = 'rgba(20, 12, 40, 0.55)';
    ctx.shadowBlur = 12;
    ctx.fillText(breath.breathingIn() ? 'breathe in' : 'breathe out', cx, cy + 14);
    ctx.shadowBlur = 0;
    ctx.font = 'italic 19px Georgia, "Times New Roman", serif';
    ctx.fillStyle = palette.hint;
    // Below the circle's widest reach, on the dark sky, never over the moon.
    ctx.fillText(`breath ${breath.breathNumber()} of ${SETTLES_TO_SLEEP}`, cx, cy + 205);
  }
  ctx.restore();
}

export function drawScene(ctx, game, time) {
  const { ring, breath } = game;
  const palette = paletteAt(ring.progress);
  ctx.clearRect(0, 0, VIEW_W, VIEW_H);
  drawSky(ctx, palette);
  drawStars(ctx, palette, time);
  const moonFade = ring.phase === 'breath' || ring.phase === 'done' ? Math.max(0.12, 1 - breath.elapsed / 3) : 1;
  ctx.save();
  ctx.globalAlpha = moonFade;
  drawMoon(ctx, palette, ring.angle, time);
  ctx.restore();
  drawHills(ctx, palette);
  drawFireflies(ctx, ring.progress, time);
  if (ring.phase === 'play') {
    drawWords(ctx, palette, { subtitle: STAGE_WORDS[Math.min(3, ring.settles)] });
    drawSettleDots(ctx, ring.settles);
    drawHint(ctx, 'drag the ring slowly · or ← → to turn · no rush');
    ctx.save();
    ctx.textAlign = 'right';
    ctx.font = 'italic 16px Georgia, "Times New Roman", serif';
    ctx.fillStyle = palette.hint;
    ctx.fillText(game.sound.muted ? 'sound hushed · M to wake it' : 'M to hush the sound', VIEW_W - 64, 82);
    ctx.restore();
  } else {
    drawWords(ctx, palette, { subtitle: 'the moon has settled. now, breathe.' });
    drawSettleDots(ctx, ring.settles);
    drawBreath(ctx, palette, breath, time);
  }
}
