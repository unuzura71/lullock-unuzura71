// Lullock: one slow rotating puzzle that dims and quiets to a breathing cue.
// Boots the canvas, wires mouse and keyboard, and runs the frame loop.
import { MoonRing } from './puzzle.js';
import { BreathCue } from './breath.js';
import { LullSound } from './sound.js';
import { drawScene, VIEW_W, VIEW_H } from './scene.js';
import { quietAt } from './dim.js';
import { stageShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const statusEl = document.getElementById('status');

const TURN_SPEED_DEGREES_PER_SECOND = 30;
const MOON_X = 640;
const MOON_Y = 305;

const sound = new LullSound();
const breath = new BreathCue();
const ring = new MoonRing((settles) => {
  sound.chime();
  announce(
    settles < 3
      ? `The moon settled. ${3 - settles} ${settles === 2 ? 'turn' : 'turns'} left, and the night grows darker.`
      : 'The moon has settled. Breathe now.',
  );
});
const game = { ring, breath, sound };
// Test hook: lets an automated check (and the maker) read the live state.
window.__lullock = game;

function announce(text) {
  statusEl.textContent = text;
}

function canvasPoint(event) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: ((event.clientX - rect.left) / rect.width) * VIEW_W,
    y: ((event.clientY - rect.top) / rect.height) * VIEW_H,
  };
}

function pointerAngle(event) {
  const p = canvasPoint(event);
  return (Math.atan2(p.y - MOON_Y, p.x - MOON_X) * 180) / Math.PI;
}

let dragging = false;
let lastPointerAngle = 0;
let heldDirection = 0;

function wakeSound() {
  sound.ensure();
}

canvas.addEventListener('pointerdown', (event) => {
  wakeSound();
  if (ring.phase !== 'play') return;
  dragging = true;
  lastPointerAngle = pointerAngle(event);
  canvas.setPointerCapture(event.pointerId);
});

canvas.addEventListener('pointermove', (event) => {
  if (!dragging || ring.phase !== 'play') return;
  const a = pointerAngle(event);
  let delta = a - lastPointerAngle;
  if (delta > 180) delta -= 360;
  if (delta < -180) delta += 360;
  // Ease the ring after the hand: slow, never snappy.
  ring.turn(delta * 0.6);
  lastPointerAngle = a;
});

function endDrag() {
  if (!dragging) return;
  dragging = false;
  ring.release();
}

canvas.addEventListener('pointerup', endDrag);
canvas.addEventListener('pointercancel', endDrag);

window.addEventListener('keydown', (event) => {
  wakeSound();
  if (event.key === 'm' || event.key === 'M') {
    const muted = sound.toggleMute();
    announce(muted ? 'Sound hushed.' : 'Sound back on.');
    return;
  }
  if ((event.key === 'r' || event.key === 'R') && ring.phase !== 'play') {
    ring.reset();
    breath.reset();
    announce('A new night begins. Turn the moon slowly, until it settles.');
    return;
  }
  if (ring.phase !== 'play') return;
  if (event.key === 'ArrowLeft') {
    heldDirection = -1;
    event.preventDefault();
  } else if (event.key === 'ArrowRight') {
    heldDirection = 1;
    event.preventDefault();
  }
});

window.addEventListener('keyup', (event) => {
  if (event.key === 'ArrowLeft' && heldDirection === -1) {
    heldDirection = 0;
    ring.release();
  } else if (event.key === 'ArrowRight' && heldDirection === 1) {
    heldDirection = 0;
    ring.release();
  }
});

// A screenshot scene (?shot=start|play|end) puts the real game in a fixed state.
const shot = new URLSearchParams(window.location.search).get('shot');
if (shot) stageShot(shot, game);

let lastTime = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - lastTime) / 1000);
  lastTime = now;
  if (heldDirection !== 0 && ring.phase === 'play') {
    ring.turn(heldDirection * TURN_SPEED_DEGREES_PER_SECOND * dt);
  }
  ring.update(dt);
  if (ring.phase === 'breath') breath.update(dt);
  sound.setQuiet(quietAt(ring.progress));
  drawScene(ctx, game, now / 1000);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
